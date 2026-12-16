import { CHECKPOINTS, type Checkpoint } from '../data/checkpoints';
import type { Collectible, EditionId } from '../domain/types';

interface WithCollectibles { collectibles: readonly Collectible[] }

export const checkpointsFor = (levelId: string): Checkpoint[] => CHECKPOINTS.filter((cp) => cp.levelId === levelId);
/** Este punto y los posteriores del mismo nivel: cualquiera de ellos marcado implica que este quedó atrás. */
export const fromCheckpoint = (cp: Checkpoint): Checkpoint[] => checkpointsFor(cp.levelId).slice(checkpointsFor(cp.levelId).findIndex((x) => x.id === cp.id));
export const isPassed = (cp: Checkpoint, done: ReadonlySet<string>): boolean => fromCheckpoint(cp).some((x) => done.has(`checkpoint:${x.id}`));

export function checkpointItems(cat: WithCollectibles, cp: Checkpoint, edition: EditionId): Collectible[] {
  return cp.itemIds.flatMap((id) => cat.collectibles.filter((c) => c.id === id && c.editions.includes(edition)));
}

/** Lo que quedó atrás en los puntos que el jugador declaró superados. */
export function missedAtCheckpoints(cat: WithCollectibles, done: ReadonlySet<string>, picked: (c: Collectible) => boolean, edition: EditionId): Collectible[] {
  return CHECKPOINTS.filter((cp) => isPassed(cp, done)).flatMap((cp) => checkpointItems(cat, cp, edition).filter((c) => !picked(c)));
}
