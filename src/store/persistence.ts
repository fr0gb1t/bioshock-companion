import { del, get, keys, set } from 'idb-keyval';
import { z } from 'zod';
import type { Save } from '../domain/types';

export const SCHEMA_VERSION = 1;
const PREFIX = 'save:';
const BACKUP_PREFIX = 'backup:';
const MAX_BACKUPS = 5;

const logEntry = z.object({
  seq: z.number().int(), at: z.number(),
  kind: z.enum(['objective', 'collectible', 'diary-heard', 'photo', 'achievement-confirmed', 'phase', 'violation']),
  targetId: z.string().min(1), op: z.enum(['set', 'unset']),
});

const config = z.object({
  edition: z.enum(['original', 'remastered', 'legacy']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  goal: z.enum(['max-efficiency', 'completionist', 'story', 'custom']),
  disableVitaChambers: z.boolean(), wrenchOnly: z.boolean(), noPlasmids: z.boolean(),
  littleSisters: z.enum(['rescue', 'harvest', 'mixed']),
  spoilers: z.enum(['discovery', 'completionist', 'unrestricted']),
  startedFresh: z.boolean(),
});

export const saveSchema = z.object({
  id: z.string().min(1), name: z.string(), schemaVersion: z.number().int(),
  createdAt: z.number(), updatedAt: z.number(), config, log: z.array(logEntry),
  cursor: z.number().int().nonnegative(), currentLevelId: z.string().nullable(),
  achievementDates: z.record(z.string(), z.number()),
});

/** Migraciones: cada una lleva de la versión N a N+1. Nunca se descartan partidas. */
const migrations: Record<number, (s: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 → 2: (reservado) ejemplo: s => ({ ...s, schemaVersion: 2 })
};

export function migrate(raw: unknown): Save {
  let cur = raw as Record<string, unknown>;
  let v = typeof cur?.schemaVersion === 'number' ? cur.schemaVersion : 1;
  if (v > SCHEMA_VERSION) throw new Error(`La partida es de una versión más nueva (${v}). Actualiza la app.`);
  while (v < SCHEMA_VERSION) {
    const step = migrations[v];
    if (!step) throw new Error(`Falta migración ${v} → ${v + 1}`);
    cur = { ...step(cur), schemaVersion: v + 1 };
    v += 1;
  }
  const parsed = saveSchema.parse({ ...cur, schemaVersion: SCHEMA_VERSION });
  return { ...parsed, cursor: Math.min(parsed.cursor, parsed.log.length) } as Save;
}

export const saveStore = {
  async list(): Promise<Save[]> {
    const all = await keys();
    const saves: Save[] = [];
    for (const k of all) {
      if (typeof k !== 'string' || !k.startsWith(PREFIX)) continue;
      try { saves.push(migrate(await get(k))); } catch (e) { console.error('Partida ilegible', k, e); }
    }
    return saves.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async load(id: string): Promise<Save | undefined> {
    const raw = await get(PREFIX + id);
    return raw ? migrate(raw) : undefined;
  },
  async put(save: Save): Promise<void> { await set(PREFIX + save.id, save); },
  async remove(id: string): Promise<void> { await del(PREFIX + id); },

  /** Copia de seguridad rotativa por partida. */
  async backup(save: Save): Promise<void> {
    const all = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(`${BACKUP_PREFIX}${save.id}:`)).sort();
    await set(`${BACKUP_PREFIX}${save.id}:${Date.now()}`, save);
    for (const old of all.slice(0, Math.max(0, all.length + 1 - MAX_BACKUPS))) await del(old);
  },
  async listBackups(id: string): Promise<{ key: string; save: Save }[]> {
    const ks = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(`${BACKUP_PREFIX}${id}:`)).sort().reverse();
    const out: { key: string; save: Save }[] = [];
    for (const k of ks) out.push({ key: k, save: migrate(await get(k)) });
    return out;
  },
};

export function exportSave(save: Save): string {
  return JSON.stringify({ app: 'bioshock-companion', exportVersion: 1, save }, null, 2);
}

export function importSave(json: string, existingIds: ReadonlySet<string>): Save {
  const data = JSON.parse(json) as { app?: string; save?: unknown };
  if (data.app !== 'bioshock-companion' || !data.save) throw new Error('Archivo no válido');
  const s = migrate(data.save);
  // Nunca pisar una partida existente: se duplica con id nuevo.
  const id = existingIds.has(s.id) ? crypto.randomUUID() : s.id;
  return { ...s, id, name: existingIds.has(s.id) ? `${s.name} (importada)` : s.name };
}
