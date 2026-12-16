import { CHECKPOINTS, type Checkpoint } from '../data/checkpoints';
import type { Collectible, EditionId, Level, Objective } from '../domain/types';
import { atExitRisk } from './lost';

interface WithCollectibles { collectibles: readonly Collectible[] }

export const checkpointsFor = (levelId: string): Checkpoint[] => CHECKPOINTS.filter((cp) => cp.levelId === levelId);
interface GateCatalog extends WithCollectibles { levels: readonly Level[]; objectives: readonly Objective[] }
interface WithObjectives { objectives: readonly Objective[] }
export interface PassMark { kind: 'checkpoint' | 'objective'; id: string }

/** Este punto y los posteriores del mismo nivel: superar cualquiera de ellos implica que este quedó atrás. */
export const fromCheckpoint = (cp: Checkpoint): Checkpoint[] => checkpointsFor(cp.levelId).slice(checkpointsFor(cp.levelId).findIndex((x) => x.id === cp.id));
/** Las escenas y radios de la guía no son avance por el mapa. */
const isProgress = (o: Objective) => /^(obj|milestone)-/.test(o.id);

/** Lo marcado que da por superado el punto: el propio punto o cualquier objetivo del otro lado. */
export function passedBy(cat: WithObjectives, cp: Checkpoint, done: ReadonlySet<string>): PassMark[] {
  const gate = cat.objectives.find((o) => o.id === cp.beforeObjective)?.order ?? Infinity;
  return [
    ...fromCheckpoint(cp).map((x) => ({ kind: 'checkpoint' as const, id: x.id })),
    ...cat.objectives.filter((o) => o.levelId === cp.levelId && o.order >= gate && isProgress(o)).map((o) => ({ kind: 'objective' as const, id: o.id })),
  ].filter((m) => done.has(`${m.kind}:${m.id}`));
}
export const isPassed = (cat: WithObjectives, cp: Checkpoint, done: ReadonlySet<string>): boolean => passedBy(cat, cp, done).length > 0;

export function checkpointItems(cat: WithCollectibles, cp: Checkpoint, edition: EditionId): Collectible[] {
  return cp.itemIds.flatMap((id) => cat.collectibles.filter((c) => c.id === id && c.editions.includes(edition)));
}

/** Lo que quedó atrás en los puntos superados. */
export function missedAtCheckpoints(cat: WithCollectibles & WithObjectives, done: ReadonlySet<string>, picked: (c: Collectible) => boolean, edition: EditionId): Collectible[] {
  return CHECKPOINTS.filter((cp) => isPassed(cat, cp, done)).flatMap((cp) => checkpointItems(cat, cp, edition).filter((c) => !picked(c)));
}

/** Qué se perdería si el jugador da por hecho este objetivo ahora. */
export function brakeFor(cat: GateCatalog, objectiveId: string, done: ReadonlySet<string>, picked: (c: Collectible) => boolean, edition: EditionId): Collectible[] {
  const target = cat.objectives.find((o) => o.id === objectiveId);
  if (!target || !isProgress(target)) return [];
  const orderOf = (id: string) => cat.objectives.find((o) => o.id === id)?.order ?? Infinity;
  const here = checkpointsFor(target.levelId);
  const gated = here.filter((cp) => !isPassed(cat, cp, done) && target.order >= orderOf(cp.beforeObjective))
    .flatMap((cp) => checkpointItems(cat, cp, edition).filter((c) => !picked(c)));
  const level = cat.levels.find((l) => l.id === target.levelId);
  const completing = target.id.startsWith('milestone-') && target.phase >= 1 && level?.returnable === 'no';
  const alreadyMissed = new Set(here.filter((cp) => isPassed(cat, cp, done)).flatMap((cp) => cp.itemIds));
  const leaving = completing
    ? atExitRisk(cat, target.levelId, picked, edition).filter((c) => !alreadyMissed.has(c.id) && !(c.category === 'plasmid' && !c.missable))
    : [];
  return [...new Set([...gated, ...leaving])];
}
