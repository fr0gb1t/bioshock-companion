import { del, get, keys, set } from 'idb-keyval';
import { z } from 'zod';
import type { Save } from '../domain/types';
import { tr } from '../i18n';

export const SCHEMA_VERSION = 1;
const PREFIX = 'save:';
const BACKUP_PREFIX = 'backup:';
const CORRUPT_PREFIX = 'corrupt:';
const MAX_BACKUPS = 5;
const MAX_IMPORT_BYTES = 5_000_000;
const MAX_LOG = 100_000;

const logEntry = z.object({
  seq: z.number().int().positive(), at: z.number().finite(),
  kind: z.enum(['objective', 'collectible', 'diary-heard', 'photo', 'achievement-confirmed', 'phase', 'violation', 'habit', 'checkpoint']),
  targetId: z.string().min(1).max(200), op: z.enum(['set', 'unset']),
});

const config = z.object({
  edition: z.enum(['original', 'remastered', 'legacy']),
  difficulty: z.enum(['easy', 'medium', 'hard', 'survivor']),
  goal: z.enum(['max-efficiency', 'completionist', 'story', 'custom']),
  disableVitaChambers: z.boolean(), wrenchOnly: z.boolean(), noPlasmids: z.boolean(),
  littleSisters: z.enum(['rescue', 'harvest', 'mixed']),
  spoilers: z.enum(['discovery', 'completionist', 'unrestricted']),
  startedFresh: z.boolean(), alerts: z.boolean().optional(),
});

export const saveSchema = z.object({
  id: z.string().min(1).max(100), name: z.string().max(200), schemaVersion: z.number().int(),
  createdAt: z.number().finite(), updatedAt: z.number().finite(), config, log: z.array(logEntry).max(MAX_LOG),
  cursor: z.number().int().nonnegative(), currentLevelId: z.string().nullable(),
  achievementDates: z.record(z.string().max(200), z.number().finite()),
  hints: z.record(z.string().max(200), z.number().int().min(0).max(4)).optional(),
  collapsed: z.record(z.string().max(200), z.boolean()).optional(),
});

/** Migraciones: cada una lleva de la versión N a N+1. Nunca se descartan partidas. */
const migrations: Record<number, (s: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 → 2: (reservado) ejemplo: s => ({ ...s, schemaVersion: 2 })
};

export function migrate(raw: unknown): Save {
  let cur = raw as Record<string, unknown>;
  let v = typeof cur?.schemaVersion === 'number' ? cur.schemaVersion : 1;
  if (v > SCHEMA_VERSION) throw new Error(tr(`La partida es de una versión más nueva (${v}). Actualiza la app.`, `This save comes from a newer version (${v}). Update the app.`));
  while (v < SCHEMA_VERSION) {
    const step = migrations[v];
    if (!step) throw new Error(tr(`Falta migración ${v} → ${v + 1}`, `Missing migration ${v} → ${v + 1}`));
    cur = { ...step(cur), schemaVersion: v + 1 };
    v += 1;
  }
  const parsed = saveSchema.parse({ ...cur, schemaVersion: SCHEMA_VERSION });
  // seq único y creciente (normaliza importaciones manipuladas); el orden del array manda.
  const log = parsed.log.map((e, i) => ({ ...e, seq: i + 1 }));
  return { ...parsed, log, cursor: Math.min(parsed.cursor, log.length) } as Save;
}

export const saveStore = {
  async list(): Promise<Save[]> {
    const all = await keys();
    const saves: Save[] = [];
    for (const k of all) {
      if (typeof k !== 'string' || !k.startsWith(PREFIX)) continue;
      const raw = await get(k);
      try { saves.push(migrate(raw)); } catch (e) {
        // Cuarentena: nunca se pierde una partida ilegible; queda recuperable en `corrupt:`.
        console.error('Partida ilegible', k, e);
        await set(CORRUPT_PREFIX + k.slice(PREFIX.length), raw);
        await del(k);
      }
    }
    return saves.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async load(id: string): Promise<Save | undefined> {
    const raw = await get(PREFIX + id);
    return raw ? migrate(raw) : undefined;
  },
  async put(save: Save): Promise<void> { await set(PREFIX + save.id, save); },
  async listCorrupt(): Promise<string[]> {
    return (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(CORRUPT_PREFIX));
  },
  async remove(id: string): Promise<void> { await del(PREFIX + id); },

  /** Copia de seguridad rotativa por partida. */
  async backup(save: Save): Promise<void> {
    const all = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(`${BACKUP_PREFIX}${save.id}:`)).sort();
    await set(`${BACKUP_PREFIX}${save.id}:${Date.now()}-${crypto.randomUUID().slice(0, 6)}`, save);
    for (const old of all.slice(0, Math.max(0, all.length + 1 - MAX_BACKUPS))) await del(old);
  },
  async removeBackups(id: string): Promise<void> {
    for (const k of await keys()) if (typeof k === 'string' && k.startsWith(`${BACKUP_PREFIX}${id}:`)) await del(k);
  },
  async listBackups(id: string): Promise<{ key: string; save: Save }[]> {
    const ks = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(`${BACKUP_PREFIX}${id}:`)).sort().reverse();
    const out: { key: string; save: Save }[] = [];
    for (const k of ks) {
      try { out.push({ key: k, save: migrate(await get(k)) }); } catch (e) { console.error('Backup ilegible', k, e); }
    }
    return out;
  },
};

export function exportSave(save: Save): string {
  return JSON.stringify({ app: 'bioshock-companion', exportVersion: 1, save }, null, 2);
}

export function importSave(json: string, existingIds: ReadonlySet<string>): Save {
  if (json.length > MAX_IMPORT_BYTES) throw new Error(tr('Archivo demasiado grande', 'File is too large'));
  let data: { app?: string; exportVersion?: number; save?: unknown };
  try { data = JSON.parse(json); } catch { throw new Error(tr('Archivo no válido: no es JSON', 'Invalid file: it is not JSON')); }
  if (data.app !== 'bioshock-companion' || data.exportVersion !== 1 || !data.save) throw new Error(tr('Archivo no válido', 'Invalid file'));
  const s = migrate(data.save);
  // Nunca pisar una partida existente: se duplica con id nuevo.
  const id = existingIds.has(s.id) ? crypto.randomUUID() : s.id;
  return { ...s, id, name: existingIds.has(s.id) ? tr(`${s.name} (importada)`, `${s.name} (imported)`) : s.name };
}
