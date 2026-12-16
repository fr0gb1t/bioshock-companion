import type {
  EditionId, Achievement, AchievementState, Collectible, GameConfig, HistoricalEvent,
  KnowledgeLevel, LogEntry, Objective, RevealLink, Save,
} from '../domain/types';
import { KNOWLEDGE_ORDER } from '../domain/types';

export interface Catalog {
  objectives: readonly Objective[];
  collectibles: readonly Collectible[];
  events: readonly HistoricalEvent[];
  achievements: readonly Achievement[];
}

/** Clave canónica de una fuente de progreso: `${kind}:${targetId}`. */
export const key = (kind: LogEntry['kind'], id: string): string => `${kind}:${id}`;

/** Clave de fuente de un coleccionable: los diarios cuentan al ESCUCHARSE; el resto al obtenerse. */
export const sourceKeyOf = (c: Pick<Collectible, 'id' | 'category'>): string =>
  c.category === 'audio-diary' ? key('diary-heard', c.id) : key('collectible', c.id);

export const activeLog = (save: Pick<Save, 'log' | 'cursor'>): readonly LogEntry[] =>
  save.log.slice(0, save.cursor);

/** El estado se deriva SIEMPRE de reproducir el log vigente. */
export function deriveDone(save: Pick<Save, 'log' | 'cursor'>): ReadonlySet<string> {
  const done = new Set<string>();
  for (const e of activeLog(save)) {
    const k = key(e.kind, e.targetId);
    if (e.op === 'set') done.add(k);
    else done.delete(k);
  }
  return done;
}

/** Fuentes (claves) → revelaciones que aportan. */
export function buildRevealIndex(cat: Catalog, edition?: EditionId): ReadonlyMap<string, readonly RevealLink[]> {
  const idx = new Map<string, readonly RevealLink[]>();
  for (const o of cat.objectives) if (o.reveals.length) idx.set(key('objective', o.id), o.reveals);
  for (const c of cat.collectibles) {
    if (!c.reveals.length) continue;
    if (edition && !c.editions.includes(edition)) continue;
    idx.set(sourceKeyOf(c), c.reveals);
  }
  return idx;
}

export interface EventKnowledge {
  eventId: string;
  level: KnowledgeLevel;
  /** Fuentes activas que contribuyen, en orden de log. */
  sources: string[];
  activeInterpretationId: string | null;
  /** Interpretación previa (si hubo reinterpretación). */
  previousInterpretationId: string | null;
  complete: boolean;
}

const rank = (l: KnowledgeLevel): number => KNOWLEDGE_ORDER.indexOf(l);

export function deriveKnowledge(
  cat: Catalog, done: ReadonlySet<string>, edition?: EditionId,
): ReadonlyMap<string, EventKnowledge> {
  const index = buildRevealIndex(cat, edition);
  const out = new Map<string, EventKnowledge>();
  const contributing = new Map<string, { level: KnowledgeLevel; sources: string[] }>();

  for (const [srcKey, reveals] of index) {
    if (!done.has(srcKey)) continue;
    for (const r of reveals) {
      const cur = contributing.get(r.eventId) ?? { level: 'unknown' as KnowledgeLevel, sources: [] };
      contributing.set(r.eventId, {
        level: rank(r.level) > rank(cur.level) ? r.level : cur.level,
        sources: [...cur.sources, srcKey],
      });
    }
  }

  for (const ev of cat.events) {
    const c = contributing.get(ev.id);
    if (!c) continue;
    const active = ev.interpretations.filter((i) => i.requiresAny.some((s) => done.has(s)));
    // La vigente es la última activa que no ha sido superada por otra activa.
    const superseded = new Set(active.flatMap((i) => (i.supersedes ? [i.supersedes] : [])));
    const current = [...active].reverse().find((i) => !superseded.has(i.id)) ?? null;
    const previous = current?.supersedes && active.some((i) => i.id === current.supersedes) ? current.supersedes : null;
    const complete = ev.requiredSources.length > 0 && ev.requiredSources.every((s) => done.has(s));
    out.set(ev.id, {
      eventId: ev.id,
      level: complete ? 'understood' : c.level,
      sources: c.sources,
      activeInterpretationId: current?.id ?? null,
      previousInterpretationId: previous,
      complete,
    });
  }
  return out;
}

/** Eventos descubiertos ordenados por cronología histórica (chronoOrder). */
export function historicalTimeline(cat: Catalog, k: ReadonlyMap<string, EventKnowledge>): HistoricalEvent[] {
  return cat.events.filter((e) => k.has(e.id)).sort((a, b) => a.chronoOrder - b.chronoOrder);
}

/**
 * Orden en el que el jugador descubrió los eventos: para cada evento, el `seq` más
 * antiguo entre sus fuentes que SIGUEN activas (último `set` vigente de cada fuente).
 */
export function discoveryOrder(
  save: Pick<Save, 'log' | 'cursor'>, cat: Catalog, edition?: EditionId,
): { eventId: string; sourceKey: string; seq: number }[] {
  const done = deriveDone(save);
  const lastSet = new Map<string, number>();
  for (const e of activeLog(save)) {
    const k = key(e.kind, e.targetId);
    if (e.op === 'set') lastSet.set(k, e.seq); else lastSet.delete(k);
  }
  const out: { eventId: string; sourceKey: string; seq: number }[] = [];
  for (const [eventId, k] of deriveKnowledge(cat, done, edition)) {
    let best: { sourceKey: string; seq: number } | null = null;
    for (const src of k.sources) {
      const seq = lastSet.get(src);
      if (seq !== undefined && (!best || seq < best.seq)) best = { sourceKey: src, seq };
    }
    if (best) out.push({ eventId, ...best });
  }
  return out.sort((a, b) => a.seq - b.seq);
}

export interface AchievementProgress {
  id: string;
  state: AchievementState;
  current: number;
  target: number;
  missingIds: string[];
}

const hasKey = (done: ReadonlySet<string>, id: string, cat: Catalog): boolean => {
  const c = cat.collectibles.find((x) => x.id === id);
  if (c) return done.has(sourceKeyOf(c));
  return done.has(key('objective', id)) || done.has(key('photo', id));
};

/** `confirmed` (marcado a mano por el usuario) prevalece sobre `compromised`: el usuario ya lo tiene en Steam. */
export function deriveAchievement(
  a: Achievement, cat: Catalog, done: ReadonlySet<string>, cfg: GameConfig,
  violations: ReadonlySet<string>,
): AchievementProgress {
  if (!a.editions.includes(cfg.edition)) {
    return { id: a.id, state: 'not-applicable', current: 0, target: 0, missingIds: [] };
  }
  if (done.has(key('achievement-confirmed', a.id))) {
    return { id: a.id, state: 'confirmed', current: 1, target: 1, missingIds: [] };
  }
  let current = 0;
  let target = 0;
  const missing: string[] = [];
  for (const r of a.requirements) {
    if (r.type === 'count') {
      const cats = Array.isArray(r.collectibleCategory) ? r.collectibleCategory : [r.collectibleCategory];
      const pool = cat.collectibles.filter((c) => cats.includes(c.category) && c.editions.includes(cfg.edition));
      const need = Math.min(r.target, pool.length); // un pool menor que el objetivo no bloquea el logro
      const have = pool.filter((c) => done.has(sourceKeyOf(c)));
      target += need;
      current += Math.min(have.length, need);
      const haveIds = new Set(have.map((c) => c.id));
      for (const c of pool) if (!haveIds.has(c.id)) missing.push(c.id);
    } else if (r.type === 'all') {
      target += r.ids.length;
      for (const id of r.ids) { if (hasKey(done, id, cat)) current += 1; else missing.push(id); }
    } else if (r.type === 'action') {
      target += 1;
      if (hasKey(done, r.id, cat)) current += 1; else missing.push(r.id);
    } else {
      target += 1; // manual: requiere confirmación humana
      missing.push(`manual:${a.id}`);
    }
  }
  const status = restrictionStatus(a, cfg, violations);
  let state: AchievementState;
  if (status === 'compromised') state = 'compromised';
  else if (target > 0 && current >= target && a.requirements.every((r) => r.type !== 'manual')) state = status === 'at-risk' ? 'at-risk' : 'requirements-met';
  else if (status === 'at-risk') state = 'at-risk';
  else if (current > 0) state = 'in-progress';
  else state = 'locked';
  return { id: a.id, state, current, target, missingIds: missing };
}

const DIFF_ORDER = ['easy', 'medium', 'hard', 'survivor'] as const;
export const difficultyAtLeast = (have: string, need: string): boolean => {
  const h = DIFF_ORDER.indexOf(have as (typeof DIFF_ORDER)[number]);
  const n = DIFF_ORDER.indexOf(need as (typeof DIFF_ORDER)[number]);
  // Valores desconocidos no se pueden comparar: falla cerrado.
  return h >= 0 && n >= 0 && h >= n;
};

/**
 * - compromised: violación registrada, o dificultad de la partida insuficiente (no cambia a mitad de partida).
 * - at-risk: la configuración no se compromete a la restricción (se puede corregir: Vita, armas…).
 */
function restrictionStatus(a: Achievement, cfg: GameConfig, violations: ReadonlySet<string>): 'ok' | 'at-risk' | 'compromised' {
  let result: 'ok' | 'at-risk' | 'compromised' = 'ok';
  for (const r of a.restrictions) {
    if (violations.has(r.id)) return 'compromised';
    if (r.kind === 'difficulty' && r.value && !difficultyAtLeast(cfg.difficulty, r.value)) return 'compromised';
    // NO VERIFICADO: si completar en Survivor también otorga un logro que pide Hard (Brass Balls).
    if (r.kind === 'difficulty' && r.value === 'hard' && cfg.difficulty === 'survivor') result = 'at-risk';
    if (r.kind === 'vita' && !cfg.disableVitaChambers) result = 'at-risk';
    if (r.kind === 'loadout' && r.value === 'wrench-only' && !cfg.wrenchOnly) result = 'at-risk';
    if (r.kind === 'loadout' && r.value === 'no-plasmids' && !cfg.noPlasmids) result = 'at-risk';
    if (r.kind === 'little-sister' && r.value && cfg.littleSisters !== 'mixed' && r.value !== cfg.littleSisters) result = 'compromised';
  }
  return result;
}

export function violationIds(done: ReadonlySet<string>): ReadonlySet<string> {
  const out = new Set<string>();
  for (const k of done) if (k.startsWith('violation:')) out.add(k.slice('violation:'.length));
  return out;
}

export function deriveAll(save: Save, cat: Catalog) {
  const done = deriveDone(save);
  const knowledge = deriveKnowledge(cat, done, save.config.edition);
  const violations = violationIds(done);
  const achievements = new Map(cat.achievements.map((a) => [a.id, deriveAchievement(a, cat, done, save.config, violations)]));
  return { done, knowledge, achievements, timeline: historicalTimeline(cat, knowledge), reachedPhase: reachedPhase(done, cat) };
}

/** Fase narrativa alcanzada = mayor `phase` entre los objetivos completados. */
export function reachedPhase(done: ReadonlySet<string>, cat: Catalog): number {
  let max = 0;
  for (const o of cat.objectives) if (o.phase > max && done.has(key('objective', o.id))) max = o.phase;
  return max;
}
