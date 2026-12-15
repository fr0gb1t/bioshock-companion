import { describe, expect, it } from 'vitest';
import type { Collectible, GameConfig, HistoricalEvent, LogEntry, Save } from '../../domain/types';
import { deriveAll, deriveDone, discoveryOrder, type Catalog } from '../derive';
import { canShow } from '../spoilers';

const base = { sources: [], verification: 'verified' as const };
const ev = (id: string, chronoOrder: number, extra: Partial<HistoricalEvent> = {}): HistoricalEvent => ({
  ...base, id, title: id, chronoOrder, characters: [], safePhase: 0, baseSummary: '',
  date: { certainty: 'unknown', display: '?' }, requiredSources: [], interpretations: [], ...extra,
});
const diary = (id: string, reveals: Collectible['reveals']): Collectible => ({
  ...base, id, category: 'audio-diary', nameEs: id, nameEn: id, levelId: 'L1', phase: 0, method: '',
  prerequisites: [], missable: false, recoverable: true, editions: ['legacy'],
  hints: { zone: '', hint: '', exact: '' }, achievements: [], reveals,
  diary: { authorId: 'a', contextNote: '', summary: '', relatedDiaries: [], characters: [], interpretationAtDiscovery: '' },
});

const cat: Catalog = {
  objectives: [],
  collectibles: [
    diary('d1958', [{ eventId: 'e1958', level: 'partial', text: '' }]),
    diary('d1952', [{ eventId: 'e1952', level: 'partial', text: '' }]),
    diary('d1955', [{ eventId: 'e1955', level: 'partial', text: '' }]),
  ],
  events: [
    ev('e1958', 3), ev('e1952', 1), ev('e1955', 2, {
      interpretations: [
        { id: 'i1', requiresAny: ['diary-heard:d1955'], title: 'a', text: 'a' },
        { id: 'i2', requiresAny: ['diary-heard:d1952'], supersedes: 'i1', title: 'b', text: 'b', whatChanged: 'x' },
      ],
    }),
  ],
  achievements: [{
    ...base, id: 'ach', nameEs: '', nameEn: '', descriptionEs: '', descriptionEn: '', category: 'collection',
    editions: ['legacy'], howTo: '', requirements: [{ type: 'count', collectibleCategory: 'audio-diary', target: 3, label: '' }],
    restrictions: [], incompatibleWith: [], missable: false, bestMoment: '', spoilerLevel: 0,
  }],
};
const config: GameConfig = {
  edition: 'legacy', difficulty: 'medium', goal: 'completionist', disableVitaChambers: false,
  wrenchOnly: false, noPlasmids: false, littleSisters: 'mixed', spoilers: 'discovery', startedFresh: true,
};
const mk = (log: LogEntry[], cursor = log.length): Save => ({
  id: 's', name: 's', schemaVersion: 1, createdAt: 0, updatedAt: 0, config, log, cursor, currentLevelId: null, achievementDates: {},
});
const set = (seq: number, targetId: string, kind: LogEntry['kind'] = 'diary-heard'): LogEntry =>
  ({ seq, at: seq, kind, targetId, op: 'set' });

describe('engine', () => {
  it('inserts events in historical order regardless of discovery order', () => {
    const s = mk([set(1, 'd1958'), set(2, 'd1952'), set(3, 'd1955')]);
    expect(deriveAll(s, cat).timeline.map((e) => e.id)).toEqual(['e1952', 'e1955', 'e1958']);
    expect(discoveryOrder(s, cat).map((d) => d.eventId)).toEqual(['e1958', 'e1952', 'e1955']);
  });

  it('removes events when their only source is undone, keeps others', () => {
    const s = mk([set(1, 'd1958'), { ...set(2, 'd1958'), op: 'unset' }]);
    expect(deriveAll(s, cat).timeline).toHaveLength(0);
  });

  it('undo cursor ignores later entries', () => {
    const s = mk([set(1, 'd1958'), set(2, 'd1952')], 1);
    expect([...deriveDone(s)]).toEqual(['diary-heard:d1958']);
  });

  it('reinterprets and restores previous interpretation on undo', () => {
    const both = mk([set(1, 'd1955'), set(2, 'd1952')]);
    const k = deriveAll(both, cat).knowledge.get('e1955');
    expect(k?.activeInterpretationId).toBe('i2');
    expect(k?.previousInterpretationId).toBe('i1');
    const undone = mk(both.log, 1);
    expect(deriveAll(undone, cat).knowledge.get('e1955')?.activeInterpretationId).toBe('i1');
  });

  it('tracks achievement progress from collectibles heard, not just picked up', () => {
    const picked = mk([set(1, 'd1958', 'collectible')]);
    expect(deriveAll(picked, cat).achievements.get('ach')?.current).toBe(0);
    const heard = mk([set(1, 'd1958'), set(2, 'd1952'), set(3, 'd1955')]);
    expect(deriveAll(heard, cat).achievements.get('ach')?.state).toBe('requirements-met');
  });

  it('never marks requirements-met as confirmed', () => {
    const heard = mk([set(1, 'd1958'), set(2, 'd1952'), set(3, 'd1955')]);
    expect(deriveAll(heard, cat).achievements.get('ach')?.state).not.toBe('confirmed');
  });

  it('spoiler guard', () => {
    expect(canShow('discovery', 5, 2)).toBe(false);
    expect(canShow('discovery', 2, 2)).toBe(true);
    expect(canShow('completionist', 5, 2, { mechanical: true })).toBe(true);
    expect(canShow('unrestricted', 99, 0)).toBe(true);
  });
});

describe('engine (reviewer regressions)', () => {
  it('a picked-up diary reveals nothing until heard', () => {
    const s = mk([set(1, 'd1958', 'collectible')]);
    expect(deriveAll(s, cat).timeline).toHaveLength(0);
  });

  it('discoveryOrder uses surviving sources: re-marked source moves to its new position', () => {
    const s = mk([set(1, 'd1958'), set(2, 'd1952'), { ...set(3, 'd1958'), op: 'unset' }, set(4, 'd1958')]);
    expect(discoveryOrder(s, cat).map((d) => d.eventId)).toEqual(['e1952', 'e1958']);
  });

  it('wrench-only achievement is at-risk when config does not commit, compromised on violation', () => {
    const wrench = { ...cat.achievements[0]!, id: 'w', restrictions: [{ id: 'fired-gun', label: '', kind: 'loadout' as const, value: 'wrench-only' }] };
    const c2: Catalog = { ...cat, achievements: [wrench] };
    expect(deriveAll(mk([]), c2).achievements.get('w')?.state).toBe('at-risk');
    const committed = { ...mk([]), config: { ...config, wrenchOnly: true } };
    expect(deriveAll(committed, c2).achievements.get('w')?.state).toBe('locked');
    const broke = { ...mk([set(1, 'fired-gun', 'violation')]), config: { ...config, wrenchOnly: true } };
    expect(deriveAll(broke, c2).achievements.get('w')?.state).toBe('compromised');
  });

  it('count requirement with smaller pool than target is still reachable', () => {
    const a = { ...cat.achievements[0]!, requirements: [{ type: 'count' as const, collectibleCategory: 'audio-diary' as const, target: 99, label: '' }] };
    const s = mk([set(1, 'd1958'), set(2, 'd1952'), set(3, 'd1955')]);
    expect(deriveAll(s, { ...cat, achievements: [a] }).achievements.get('ach')?.state).toBe('requirements-met');
  });
});
