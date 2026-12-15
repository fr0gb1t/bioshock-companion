import type {
  Achievement, AchievementState, Collectible, GameConfig, HistoricalEvent,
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
export function buildRevealIndex(cat: Catalog): ReadonlyMap<string, readonly RevealLink[]> {
  const idx = new Map<string, readonly RevealLink[]>();
  for (const o of cat.objectives) if (o.reveals.length) idx.set(key('objective', o.id), o.reveals);
  for (const c of cat.collectibles) {
    if (!c.reveals.length) continue;
    // Los diarios revelan al ESCUCHARSE; el resto al obtenerse.
    idx.set(c.diary ? key('diary-heard', c.id) : key('collectible', c.id), c.reveals);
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
  cat: Catalog, done: ReadonlySet<string>,
): ReadonlyMap<string, EventKnowledge> {
  const index = buildRevealIndex(cat);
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
    // La última activa (en orden de definición) es la vigente; la anterior es la que superó.
    const current = active.at(-1) ?? null;
    const previous = current?.supersedes ?? (active.length > 1 ? active.at(-2)?.id ?? null : null);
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

/** Orden en el que el jugador fue descubriendo los eventos (primera aparición en el log). */
export function discoveryOrder(
  save: Pick<Save, 'log' | 'cursor'>, cat: Catalog,
): { eventId: string; sourceKey: string; seq: number }[] {
  const index = buildRevealIndex(cat);
  const seen = new Set<string>();
  const done = new Set<string>();
  const out: { eventId: string; sourceKey: string; seq: number }[] = [];
  for (const e of activeLog(save)) {
    const k = key(e.kind, e.targetId);
    if (e.op === 'unset') { done.delete(k); continue; }
    done.add(k);
    for (const r of index.get(k) ?? []) {
      if (seen.has(r.eventId)) continue;
      seen.add(r.eventId);
      out.push({ eventId: r.eventId, sourceKey: k, seq: e.seq });
    }
  }
  // Un evento cuya fuente se deshizo ya no cuenta como descubierto.
  return out.filter((d) => cat.events.some((ev) => ev.id === d.eventId) && deriveKnowledge(cat, done).has(d.eventId));
}

export interface AchievementProgress {
  id: string;
  state: AchievementState;
  current: number;
  target: number;
  missingIds: string[];
}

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
      const pool = cat.collectibles.filter((c) => c.category === r.collectibleCategory && c.editions.includes(cfg.edition));
      const have = pool.filter((c) => done.has(c.diary ? key('diary-heard', c.id) : key('collectible', c.id)));
      target += r.target;
      current += Math.min(have.length, r.target);
      for (const c of pool) if (!have.includes(c)) missing.push(c.id);
    } else if (r.type === 'all') {
      target += r.ids.length;
      for (const id of r.ids) {
        const ok = done.has(key('collectible', id)) || done.has(key('objective', id)) || done.has(key('photo', id));
        if (ok) current += 1; else missing.push(id);
      }
    } else if (r.type === 'action') {
      target += 1;
      const ok = done.has(key('objective', r.id)) || done.has(key('photo', r.id));
      if (ok) current += 1; else missing.push(r.id);
    } else {
      target += 1; // manual: requiere confirmación humana
      missing.push(`manual:${a.id}`);
    }
  }
  const broken = a.restrictions.some((rs) => violations.has(rs.id) || restrictionBrokenByConfig(rs.kind, rs.value, cfg));
  let state: AchievementState;
  if (broken) state = 'compromised';
  else if (target > 0 && current >= target && a.requirements.every((r) => r.type !== 'manual')) state = 'requirements-met';
  else if (current > 0) state = 'in-progress';
  else state = 'locked';
  return { id: a.id, state, current, target, missingIds: missing };
}

function restrictionBrokenByConfig(kind: string, value: string | undefined, cfg: GameConfig): boolean {
  if (kind === 'difficulty' && value) return !difficultyAtLeast(cfg.difficulty, value);
  if (kind === 'vita') return !cfg.disableVitaChambers;
  return false;
}

const DIFF_ORDER = ['easy', 'medium', 'hard'] as const;
export const difficultyAtLeast = (have: string, need: string): boolean =>
  DIFF_ORDER.indexOf(have as (typeof DIFF_ORDER)[number]) >= DIFF_ORDER.indexOf(need as (typeof DIFF_ORDER)[number]);

export function violationIds(done: ReadonlySet<string>): ReadonlySet<string> {
  const out = new Set<string>();
  for (const k of done) if (k.startsWith('violation:')) out.add(k.slice('violation:'.length));
  return out;
}

export function deriveAll(save: Save, cat: Catalog) {
  const done = deriveDone(save);
  const knowledge = deriveKnowledge(cat, done);
  const violations = violationIds(done);
  const achievements = new Map(cat.achievements.map((a) => [a.id, deriveAchievement(a, cat, done, save.config, violations)]));
  return { done, knowledge, achievements, timeline: historicalTimeline(cat, knowledge) };
}
