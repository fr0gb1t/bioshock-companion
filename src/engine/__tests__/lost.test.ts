import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import { atExitRisk, byAppearance, completedOrder, hasExited, isPermanentIfLeft, lostItems, progressOf } from '../lost';

const at = (levelId: string, done: string[] = []) => progressOf(catalog, new Set(done), levelId);
const never = () => false;
const lvl = (id: string) => catalog.levels.find((l) => l.id === id)!;

describe('exit detection', () => {
  it('nothing is lost while the player is still inside the first level', () => {
    expect(lostItems(catalog, never, at('welcome-to-rapture'), 'legacy')).toEqual([]);
  });

  it('an objective with a phase number does NOT count as having left the level (only milestones do)', () => {
    const phased = catalog.objectives.find((o) => o.levelId === 'welcome-to-rapture' && o.phase >= 1 && !o.id.startsWith('milestone-'))!;
    expect(completedOrder(catalog, new Set([`objective:${phased.id}`]))).toBe(0);
    expect(lostItems(catalog, never, at('welcome-to-rapture', [`objective:${phased.id}`]), 'legacy')).toEqual([]);
  });

  it('completing the level milestone counts as leaving it, even if the current level was not changed', () => {
    const p = at('welcome-to-rapture', ['objective:milestone-P01-welcome']);
    expect(p.completedOrder).toBe(1);
    expect(hasExited(lvl('welcome-to-rapture'), p)).toBe(true);
    expect(lostItems(catalog, never, p, 'legacy').map((c) => c.id)).toContain('diary-new-year-s-eve-alone');
  });

  it('moving the current level past a non-returnable level loses its pending items', () => {
    const lost = lostItems(catalog, never, at('medical-pavilion'), 'legacy');
    expect(lost.length).toBeGreaterThan(0);
    expect(lost.every((c) => c.levelId === 'welcome-to-rapture')).toBe(true);
  });

  it('items already picked are never reported as lost', () => {
    const lost = lostItems(catalog, (c) => c.levelId === 'welcome-to-rapture', at('medical-pavilion'), 'legacy');
    expect(lost).toEqual([]);
  });

  it('returnable levels lose only items flagged as not recoverable', () => {
    const p = at('olympus-heights'); // nivel 10: Neptune's, Arcadia… quedan atrás pero son recuperables
    const lost = lostItems(catalog, never, p, 'legacy');
    for (const c of lost) expect(isPermanentIfLeft(c, lvl(c.levelId))).toBe(true);
    expect(lost.some((c) => c.levelId === 'arcadia')).toBe(false);          // The Great Chain es «condicionado», recuperable
  });

  it('Rapture Central Control items are lost once the player is past it', () => {
    const ids = lostItems(catalog, never, at('olympus-heights'), 'legacy').map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['diary-the-vita-chamber', 'diary-mind-control-test', 'diary-baby-status']));
  });

  it('exit risk lists what would be lost by leaving the current level now', () => {
    const risk = atExitRisk(catalog, 'rapture-central-control', never, 'legacy').map((c) => c.id);
    expect(risk).toEqual(expect.arrayContaining(['diary-the-vita-chamber', 'diary-mind-control-test', 'diary-baby-status']));
    const picked = atExitRisk(catalog, 'rapture-central-control', (c) => c.id === 'diary-baby-status', 'legacy').map((c) => c.id);
    expect(picked).not.toContain('diary-baby-status');
  });

  it('exit risk in a returnable level is empty unless something there is not recoverable', () => {
    expect(atExitRisk(catalog, 'medical-pavilion', never, 'legacy')).toEqual([]);
  });

  it('respects the edition: Legacy-only items do not count for the original', () => {
    const legacyOnly = catalog.collectibles.filter((c) => c.editions.length === 1 && c.editions[0] === 'legacy' && c.levelId === 'welcome-to-rapture');
    expect(legacyOnly.length).toBeGreaterThan(0);
    const lostOriginal = lostItems(catalog, never, at('medical-pavilion'), 'original').map((c) => c.id);
    for (const c of legacyOnly) expect(lostOriginal).not.toContain(c.id);
  });

  it('research rewards are excluded (they have no fixed level)', () => {
    const all = lostItems(catalog, never, at('fontaine', ['objective:milestone-P14-lair']), 'legacy');
    expect(all.some((c) => c.researchReward)).toBe(false);
  });
});

describe('appearance order', () => {
  const sorted = [...catalog.collectibles].sort(byAppearance(catalog));
  const idx = (id: string) => sorted.findIndex((c) => c.id === id);

  it('groups by level in route order', () => {
    const orders = sorted.map((c) => lvl(c.levelId).order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('keeps the guide pickup order of diaries inside a level, including the late Arcadia diary', () => {
    const arcadia = sorted.filter((c) => c.levelId === 'arcadia' && c.category === 'audio-diary').map((c) => c.order!);
    expect(arcadia).toEqual([...arcadia].sort((a, b) => a - b));
    expect(arcadia.at(-1)).toBe(66); // The Great Chain: aparece en la segunda visita a Arcadia
  });

  it('puts unnumbered items after numbered ones of the same category and never drops any item', () => {
    expect(sorted).toHaveLength(catalog.collectibles.length);
    expect(idx('diary-new-year-s-eve-alone')).toBeLessThan(idx('journal-winston-hoffner'));
  });
});
