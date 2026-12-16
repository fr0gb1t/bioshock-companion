import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import { CHECKPOINTS } from '../../data/checkpoints';
import { checkpointItems, checkpointsFor, isPassed, missedAtCheckpoints } from '../checkpoints';

const byId = new Map(catalog.collectibles.map((c) => [c.id, c]));
const none = () => false;

describe('checkpoint data', () => {
  it('references only collectibles of its own level and known sources', () => {
    const sources = new Set(catalog.sources.map((s) => s.id));
    for (const cp of CHECKPOINTS) {
      expect(cp.itemIds.length).toBeGreaterThan(0);
      for (const id of cp.itemIds) expect(byId.get(id)?.levelId, `${cp.id} -> ${id}`).toBe(cp.levelId);
      for (const s of cp.sources) expect(sources.has(s), s).toBe(true);
    }
  });
  it('covers the Kashmir hostess-stand newspaper', () => {
    expect(CHECKPOINTS[0]!.itemIds).toContain('newspaper-rapture-seeks-residents');
  });
});

describe('checkpoint logic', () => {
  const kashmir = checkpointsFor('welcome-to-rapture')[0]!;
  it('filters items by edition', () => {
    const legacy = checkpointItems(catalog, kashmir, 'legacy').map((c) => c.id);
    const original = checkpointItems(catalog, kashmir, 'original').map((c) => c.id);
    expect(legacy).toContain('newspaper-rapture-seeks-residents');
    expect(original).not.toContain('newspaper-rapture-seeks-residents');
    expect(original).toContain('diary-new-year-s-eve-alone');
  });
  it('reports nothing missed until the checkpoint is passed', () => {
    expect(missedAtCheckpoints(catalog, new Set(), none, 'legacy')).toEqual([]);
  });
  it('treats a later checkpoint as proof that the earlier one was passed', () => {
    const [vent, office] = checkpointsFor('rapture-central-control');
    expect(isPassed(catalog, vent!, new Set([`checkpoint:${office!.id}`]))).toBe(true);
    expect(isPassed(catalog, office!, new Set([`checkpoint:${vent!.id}`]))).toBe(false);
  });
  it('counts an objective from the other side as having passed', () => {
    expect(isPassed(catalog, kashmir, new Set(['objective:obj-P01-welcome-4']))).toBe(true);
    expect(isPassed(catalog, kashmir, new Set(['objective:obj-P01-welcome-3']))).toBe(false);
    const office = checkpointsFor('rapture-central-control')[1]!;
    expect(isPassed(catalog, office, new Set(['objective:obj-P09-rcc-2']))).toBe(false);
  });
  it('reports the unpicked items once passed', () => {
    const done = new Set([`checkpoint:${kashmir.id}`]);
    expect(isPassed(catalog, kashmir, done)).toBe(true);
    const picked = (c: { id: string }) => c.id === 'newspaper-rapture-seeks-residents';
    const missed = missedAtCheckpoints(catalog, done, picked, 'legacy').map((c) => c.id);
    expect(missed).toContain('diary-hole-in-bathroom-wall');
    expect(missed).not.toContain('newspaper-rapture-seeks-residents');
  });
});
