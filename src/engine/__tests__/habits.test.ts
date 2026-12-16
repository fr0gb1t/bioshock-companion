import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import { HABITS } from '../../data/habits';
import { counterValue, habitApplies, habitProgress } from '../habits';

const done = (...k: string[]) => new Set(k.map((x) => `habit:${x}`));
const prog = (id: string, d: Set<string>, edition: 'original' | 'remastered' | 'legacy' = 'legacy') =>
  habitProgress(HABITS.find((h) => h.id === id)!, d, catalog.collectibles, edition, () => false);

describe('habits data', () => {
  it('every linked achievement exists in the catalog', () => {
    for (const h of HABITS) for (const id of h.achievementIds) expect(catalog.achievements.some((a) => a.id === id), `${h.id} → ${id}`).toBe(true);
  });
  it('habit ids are unique', () => expect(new Set(HABITS.map((h) => h.id)).size).toBe(HABITS.length));
  it('the hack counter target matches the achievement text (50 hacks)', () => {
    const a = catalog.achievements.find((x) => x.id === 'ACHIEVEMENT_124')!;
    expect(a.descriptionEn).toMatch(/50 hacks/);
    expect((HABITS.find((h) => h.id === 'hacks-total')!.tracker as { target: number }).target).toBe(50);
  });
  it('per-collectible and derived trackers point to a non-empty category', () => {
    for (const h of HABITS) if (h.tracker.type === 'per-collectible' || h.tracker.type === 'derived') expect(prog(h.id, new Set()).total, h.id).toBeGreaterThan(0);
  });
});

describe('habit progress', () => {
  it('counter counts consecutive ticks and ignores gaps', () => {
    expect(counterValue(done('hacks-total#1', 'hacks-total#2', 'hacks-total#3'), 'hacks-total', 50)).toBe(3);
    expect(counterValue(done('hacks-total#1', 'hacks-total#3'), 'hacks-total', 50)).toBe(1);
  });
  it('counter never exceeds its target', () => expect(counterValue(done('x#1', 'x#2', 'x#3'), 'x', 2)).toBe(2));
  it('steps count ticked steps and complete at the total', () => {
    expect(prog('hack-types', done('hack-types:bot')).done).toBe(1);
    const all = done(...['bot', 'camera', 'turret', 'vending', 'safe'].map((s) => `hack-types:${s}`));
    expect(prog('hack-types', all).complete).toBe(true);
  });
  it('derived progress follows the collectibles picked', () => {
    const h = HABITS.find((x) => x.id === 'little-sisters')!;
    const p = habitProgress(h, new Set(), catalog.collectibles, 'legacy', (c) => c.id === catalog.collectibles.find((x) => x.category === 'little-sister')!.id);
    expect(p.done).toBe(1);
  });
  it('habits only apply when a linked achievement exists in the edition', () => {
    const h = HABITS.find((x) => x.id === 'photo-top')!;
    expect(habitApplies(h, catalog.achievements, 'legacy')).toBe(true);
    expect(habitApplies({ ...h, achievementIds: ['ACHIEVEMENT_1116'] }, catalog.achievements, 'original')).toBe(false);
  });
});
