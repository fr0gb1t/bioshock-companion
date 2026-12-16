import { describe, expect, it } from 'vitest';
import type { Save } from '../../domain/types';
import { appendAction, canRedo, redo, undo } from '../actions';
import { deriveDone, difficultyAtLeast, discoveryOrder, deriveAll, type Catalog } from '../derive';
import { validateCatalog } from '../validate';

const empty: Save = {
  id: 's', name: 's', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: null, achievementDates: {},
  config: { edition: 'legacy', difficulty: 'hard', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: false, noPlasmids: false, littleSisters: 'mixed', spoilers: 'discovery', startedFresh: true },
};
const none: Catalog = { objectives: [], collectibles: [], events: [], achievements: [] };

describe('actions (undo/redo)', () => {
  it('a new action after undo discards the redo future', () => {
    let s = appendAction(empty, 'objective', 'a', 'set');
    s = appendAction(s, 'objective', 'b', 'set');
    s = undo(s);
    expect(canRedo(s)).toBe(true);
    s = appendAction(s, 'objective', 'c', 'set');
    expect(canRedo(s)).toBe(false);
    expect([...deriveDone(s)].sort()).toEqual(['objective:a', 'objective:c']);
    expect(s.log.map((e) => e.seq)).toEqual([1, 2]);
    expect(deriveDone(redo(s)).size).toBe(2);
  });

  it('unset of something never set is harmless; violation can be cleared', () => {
    let s = appendAction(empty, 'objective', 'x', 'unset');
    expect(deriveDone(s).size).toBe(0);
    s = appendAction(s, 'violation', 'v', 'set');
    s = appendAction(s, 'violation', 'v', 'unset');
    expect(deriveDone(s).has('violation:v')).toBe(false);
  });

  it('difficulty comparison fails closed for unknown values', () => {
    expect(difficultyAtLeast('hard', 'medium')).toBe(true);
    expect(difficultyAtLeast('easy', 'hard')).toBe(false);
    expect(difficultyAtLeast('hard', 'survivor')).toBe(false);
    expect(difficultyAtLeast('survivor', 'survivor')).toBe(true);
    expect(difficultyAtLeast('survivor', 'medium')).toBe(true);
  });

  it('empty catalog derives cleanly', () => {
    expect(deriveAll(empty, none).timeline).toEqual([]);
    expect(discoveryOrder(empty, none)).toEqual([]);
  });
});

describe('validateCatalog', () => {
  it('flags diaries without info, dangling events and achievements without requirements', () => {
    const bad: Catalog = {
      ...none,
      collectibles: [{
        id: 'd', category: 'audio-diary', nameEs: '', nameEn: '', levelId: 'L', phase: 0, method: '', prerequisites: [],
        missable: false, recoverable: true, editions: ['legacy'], hints: { zone: '', hint: '', exact: '' }, achievements: [],
        reveals: [{ eventId: 'nope', level: 'partial', text: '' }], sources: [], verification: 'verified',
      }],
      achievements: [{
        id: 'a', nameEs: '', nameEn: '', descriptionEs: '', descriptionEn: '', category: 'story', editions: ['legacy'], howTo: '',
        requirements: [], restrictions: [], incompatibleWith: [], missable: false, bestMoment: '', spoilerLevel: 0, sources: [], verification: 'verified',
      }],
    };
    const errs = validateCatalog(bad);
    expect(errs.some((e) => e.includes('diario sin ficha'))).toBe(true);
    expect(errs.some((e) => e.includes('evento inexistente'))).toBe(true);
    expect(errs.some((e) => e.includes('sin requisitos'))).toBe(true);
  });
});
