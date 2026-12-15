import type { Collectible, EditionId, Level, Objective } from '../domain/types';

/** Lo mínimo del catálogo que necesita este módulo (estructural, para no depender del catálogo completo). */
interface WithLevels { levels: readonly Level[] }
interface WithObjectives extends WithLevels { objectives: readonly Objective[] }
interface WithCollectibles extends WithLevels { collectibles: readonly Collectible[] }

/** Dónde está el jugador, derivado solo del nivel actual y de los hitos de nivel completados. */
export interface Progress {
  /** Orden (1-based) del nivel marcado como actual. */
  currentOrder: number;
  /** Mayor orden de nivel cuyo hito `milestone-Pxx` está completado (0 si ninguno). */
  completedOrder: number;
}

const isMilestone = (id: string) => id.startsWith('milestone-');

/**
 * Orden del último nivel COMPLETADO. Solo cuentan los hitos: `reachedPhase` sube con cualquier objetivo hecho
 * y daría falsos «ya saliste del nivel» mientras el jugador sigue dentro.
 */
export function completedOrder(cat: WithObjectives, done: ReadonlySet<string>): number {
  let max = 0;
  for (const o of cat.objectives) {
    if (!isMilestone(o.id) || !done.has(`objective:${o.id}`)) continue;
    const order = cat.levels.find((l) => l.id === o.levelId)?.order ?? 0;
    // P00 es el punto de no retorno del tutorial, no su finalización.
    if (o.phase >= 1 && order > max) max = order;
  }
  return max;
}

export function progressOf(cat: WithObjectives, done: ReadonlySet<string>, currentLevelId: string | null): Progress {
  const current = cat.levels.find((l) => l.id === currentLevelId)?.order ?? 1;
  return { currentOrder: current, completedOrder: completedOrder(cat, done) };
}

/** ¿Ya no se puede volver a este nivel (o el jugador lo dio por completado)? */
export const hasExited = (level: Level, p: Progress): boolean => level.order < p.currentOrder || level.order <= p.completedOrder;

/** Lo que no se recogió antes de salir queda fuera de alcance: nivel sin retorno o elemento marcado como no recuperable. */
export const isPermanentIfLeft = (c: Collectible, level: Level): boolean => level.returnable === 'no' || !c.recoverable;

const relevant = (c: Collectible, edition: EditionId) => c.editions.includes(edition) && !c.researchReward;

/** Pendientes de un nivel que se perderían al salir de él ahora mismo. */
export function atExitRisk(cat: WithCollectibles, levelId: string, picked: (c: Collectible) => boolean, edition: EditionId): Collectible[] {
  const level = cat.levels.find((l) => l.id === levelId); if (!level) return [];
  return cat.collectibles.filter((c) => c.levelId === levelId && relevant(c, edition) && !picked(c) && isPermanentIfLeft(c, level));
}

/** Pendientes de niveles que el jugador ya dejó atrás y a los que no se puede volver. */
export function lostItems(cat: WithCollectibles, picked: (c: Collectible) => boolean, p: Progress, edition: EditionId): Collectible[] {
  const byId = new Map(cat.levels.map((l) => [l.id, l]));
  return cat.collectibles.filter((c) => {
    const level = byId.get(c.levelId);
    return !!level && relevant(c, edition) && !picked(c) && hasExited(level, p) && isPermanentIfLeft(c, level);
  });
}

const CATEGORY_RANK: Record<string, number> = {
  'audio-diary': 0, plasmid: 1, 'tonic-combat': 2, 'tonic-engineering': 3, 'tonic-physical': 4, 'weapon-upgrade': 5,
  'little-sister': 6, 'research-photo': 7, secret: 8, other: 9,
};

/**
 * Orden de aparición: nivel en orden de recorrido y, dentro del nivel, por categoría y por el número de recogida de la guía.
 * El número (`order`) solo existe para diarios, tónicos y mejoras, y es una secuencia por categoría: no hay datos para
 * intercalar con exactitud un diario y un tónico. Lo que no tiene número (plásmidos, Little Sisters, fotos, secretos…)
 * va al final de su categoría en el orden del catálogo.
 */
export function byAppearance(cat: WithCollectibles): (a: Collectible, b: Collectible) => number {
  const levelOrder = new Map(cat.levels.map((l) => [l.id, l.order]));
  const index = new Map(cat.collectibles.map((c, i) => [c.id, i]));
  return (a, b) =>
    (levelOrder.get(a.levelId) ?? 99) - (levelOrder.get(b.levelId) ?? 99)
    || (CATEGORY_RANK[a.category] ?? 99) - (CATEGORY_RANK[b.category] ?? 99)
    || (a.order ?? Infinity) - (b.order ?? Infinity)
    || (index.get(a.id) ?? 0) - (index.get(b.id) ?? 0);
}
