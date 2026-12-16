import type { Collectible, Objective } from '../domain/types';
import { sourceKeyOf, discoveryOrder } from '../engine/derive';
import { collectibleVisibility } from '../engine/select';
import { missedAtCheckpoints } from '../engine/checkpoints';
import { atExitRisk, byAppearance, lostItems, progressOf } from '../engine/lost';
import type { View } from './useView';

export const isPicked = (v: View, c: Collectible) => v.ctx.done.has(`collectible:${c.id}`) || v.ctx.done.has(sourceKeyOf(c));
export const isHeard = (v: View, c: Collectible) => v.ctx.done.has(`diary-heard:${c.id}`);

/** Coleccionables aplicables a la edición de la partida. */
export const applicable = (v: View) => v.cat.collectibles.filter((c) => c.editions.includes(v.save.config.edition));

export function levelItems(v: View, levelId: string) {
  return applicable(v).filter((c) => c.levelId === levelId && !c.researchReward).sort(byAppearance(v.cat));
}
export function levelProgress(v: View, levelId: string) {
  const items = levelItems(v, levelId);
  return { total: items.length, picked: items.filter((c) => isPicked(v, c)).length, pending: items.filter((c) => !isPicked(v, c)) };
}
export function currentLevel(v: View) {
  return v.cat.levels.find((l) => l.id === v.save.currentLevelId) ?? v.cat.levels[0]!;
}
export function levelObjectives(v: View, levelId: string): Objective[] {
  const all = v.ctx.mode === 'unrestricted';
  return v.cat.objectives.filter((o) => o.levelId === levelId && (all || o.phase <= Math.max(v.ctx.phase, 1))).sort((a, b) => a.order - b.order);
}
export function nextObjectives(v: View, n = 3): Objective[] {
  const lvl = currentLevel(v);
  return levelObjectives(v, lvl.id).filter((o) => o.kind === 'main' && !o.id.startsWith('milestone-') && !v.ctx.done.has(`objective:${o.id}`)).slice(0, n);
}
export function atRiskItems(v: View) {
  const lvl = currentLevel(v);
  const lost = lostIds(v);
  return levelProgress(v, lvl.id).pending.filter((c) => c.missable && !lost.has(c.id) && visible(v, c));
}
const visible = (v: View, c: Collectible) => collectibleVisibility(c, v.ctx, false) !== 'hidden';

/** Pendientes que ya no se pueden recoger: niveles que quedaron atrás o puntos sin retorno superados. */
export function lostNow(v: View): Collectible[] {
  const p = progressOf(v.cat, v.ctx.done, v.save.currentLevelId);
  const picked = (c: Collectible) => isPicked(v, c);
  const behind = lostItems(v.cat, picked, p, v.save.config.edition).filter((c) => visible(v, c));
  const missed = missedAtCheckpoints(v.cat, v.ctx.done, picked, v.save.config.edition).filter((c) => visible(v, c));
  return [...new Set([...behind, ...missed])].sort(byAppearance(v.cat));
}
export const lostIds = (v: View): ReadonlySet<string> => new Set(lostNow(v).map((c) => c.id));

/** Lo que se perdería saliendo ahora del nivel actual (sin retorno o no recuperable). */
export function exitRisk(v: View): Collectible[] {
  const lost = lostIds(v);
  return atExitRisk(v.cat, currentLevel(v).id, (c) => isPicked(v, c), v.save.config.edition).filter((c) => !lost.has(c.id) && visible(v, c)).sort(byAppearance(v.cat));
}

export function overall(v: View) {
  const all = applicable(v); const picked = all.filter((c) => isPicked(v, c)).length;
  const ach = [...v.derived.achievements.values()].filter((a) => a.state !== 'not-applicable');
  return { items: { done: picked, total: all.length }, ach: { done: ach.filter((a) => a.state === 'confirmed').length, total: ach.length, met: ach.filter((a) => a.state === 'requirements-met').length } };
}
export function recent(v: View, n = 5) {
  return discoveryOrder(v.save, v.cat, v.save.config.edition).slice(-n).reverse();
}
