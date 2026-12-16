import type { Achievement, Collectible, EditionId } from '../domain/types';
import { counterTick, stepTick, type Habit } from '../data/habits';

export interface HabitProgress { done: number; total: number; complete: boolean }

const tickKey = (id: string) => `habit:${id}`;

/** Valor de un contador: ticks 1..n consecutivos (deshacer retira siempre el último). */
export function counterValue(done: ReadonlySet<string>, habitId: string, target: number): number {
  let n = 0;
  while (n < target && done.has(tickKey(counterTick(habitId, n + 1)))) n++;
  return n;
}

export const stepDone = (done: ReadonlySet<string>, habitId: string, stepId: string): boolean => done.has(tickKey(stepTick(habitId, stepId)));

/** Colecciónables de una categoría que aplican a la edición (sin recompensas de investigación). */
export const categoryItems = (all: readonly Collectible[], category: string, edition: EditionId): Collectible[] =>
  all.filter((c) => c.category === category && c.editions.includes(edition) && !c.researchReward);

/** Una rutina aplica si alguno de sus logros existe en la edición de la partida. */
export const habitApplies = (h: Habit, achievements: readonly Achievement[], edition: EditionId): boolean =>
  h.achievementIds.some((id) => achievements.find((a) => a.id === id)?.editions.includes(edition));

export function habitProgress(
  h: Habit, done: ReadonlySet<string>, collectibles: readonly Collectible[], edition: EditionId, isPicked: (c: Collectible) => boolean,
): HabitProgress {
  const t = h.tracker;
  let total: number; let n: number;
  if (t.type === 'counter') { total = t.target; n = counterValue(done, h.id, t.target); }
  else if (t.type === 'steps') { total = t.steps.length; n = t.steps.filter((s) => stepDone(done, h.id, s.id)).length; }
  else {
    const items = categoryItems(collectibles, t.category, edition); total = items.length;
    n = t.type === 'per-collectible' ? items.filter((c) => stepDone(done, h.id, c.id)).length : items.filter(isPicked).length;
  }
  return { done: n, total, complete: total > 0 && n >= total };
}
