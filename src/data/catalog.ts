import type { Achievement, Act, Character, Collectible, HistoricalEvent, Level, Objective, Relation, Source } from '../domain/types';
import type { Catalog } from '../engine/derive';
import acts from './acts.json';
import levels from './levels.json';
import collectibles from './collectibles.json';
import objectives from './objectives.json';
import events from './events.json';
import characters from './characters.json';
import relations from './relations.json';
import achievements from './achievements.json';
import sources from './sources.json';
import conflicts from './conflicts.json';

export interface FullCatalog extends Catalog {
  acts: Act[];
  levels: Level[];
  characters: Character[];
  relations: Relation[];
  sources: Source[];
  conflicts: { id: string; tema: string; detalle: string; certeza?: string }[];
}

export const catalog: FullCatalog = {
  acts: acts as Act[],
  levels: levels as Level[],
  collectibles: collectibles as unknown as Collectible[],
  objectives: objectives as unknown as Objective[],
  events: events as unknown as HistoricalEvent[],
  characters: characters as unknown as Character[],
  relations: relations as unknown as Relation[],
  achievements: achievements as unknown as Achievement[],
  sources: sources as Source[],
  conflicts,
};
