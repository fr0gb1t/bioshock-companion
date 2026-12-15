import { describe, expect, it } from 'vitest';
import { catalog } from '../catalog';
import { validateCatalog } from '../../engine/validate';
import { deriveAll } from '../../engine/derive';
import { appendAction } from '../../engine/actions';
import type { Save } from '../../domain/types';

const save: Save = {
  id: 't', name: 't', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: null, achievementDates: {},
  config: { edition: 'legacy', difficulty: 'hard', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: true, noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true },
};

describe('real catalog', () => {
  it('passes referential integrity', () => {
    expect(validateCatalog(catalog)).toEqual([]);
  });

  it('matches verified totals', () => {
    const by = (c: string) => catalog.collectibles.filter((x) => x.category === c);
    expect(by('audio-diary')).toHaveLength(122);
    expect(by('weapon-upgrade')).toHaveLength(12);
    expect(by('little-sister')).toHaveLength(21);
    expect(catalog.achievements).toHaveLength(68);
    expect(catalog.achievements.filter((a) => a.editions.length === 1 && a.editions[0] === 'legacy')).toHaveLength(3);
  });

  it('hearing a diary reveals events and picking it up does not', () => {
    const d = catalog.collectibles.find((c) => c.category === 'audio-diary' && c.reveals.length > 0)!;
    expect(d).toBeTruthy();
    const picked = appendAction(save, 'collectible', d.id, 'set');
    expect(deriveAll(picked, catalog).timeline).toHaveLength(0);
    const heard = appendAction(save, 'diary-heard', d.id, 'set');
    expect(deriveAll(heard, catalog).timeline.length).toBeGreaterThan(0);
  });

  it('every spanish-visible diary has title and level in order', () => {
    for (const d of catalog.collectibles.filter((c) => c.category === 'audio-diary')) {
      expect(d.nameEs.length).toBeGreaterThan(0);
      expect(catalog.levels.some((l) => l.id === d.levelId)).toBe(true);
    }
  });
});

describe('achievement mapping', () => {
  it('Tonic Collector needs 53 across three tonic categories, not 58', () => {
    const a = catalog.achievements.find((x) => x.nameEn === 'Tonic Collector')!;
    const r = a.requirements[0]!;
    expect(r.type === 'count' && r.target).toBe(53);
  });
});

describe('spoiler safety of visible-on-discovery text', () => {
  const SPOILER = /would you kindly|es fontaine|hijo de ryan|madre biol[oó]gica|condicionamiento de jack|agente condicionado|vende el embri[oó]n|se revela como/i;

  it('event titles and role facts at the first phase contain no twists', () => {
    for (const e of catalog.events) {
      if (e.safePhase < 9) expect(e.title, e.id).not.toMatch(SPOILER);
    }
    for (const c of catalog.characters) {
      const first = c.facts.filter((f) => !f.spoiler);
      for (const f of first) expect(f.text, c.id).not.toMatch(SPOILER);
    }
  });

  it('every character spoiler fact is gated on a phase milestone', () => {
    for (const c of catalog.characters) {
      for (const f of c.facts.filter((x) => x.spoiler)) {
        expect(f.requiresAny.every((k) => k.startsWith('objective:milestone-P'))).toBe(true);
      }
    }
  });

  it('reveal texts of early milestones do not contain twists', () => {
    for (const o of catalog.objectives.filter((x) => x.id.startsWith('milestone-') && x.phase < 9)) {
      for (const r of o.reveals) expect(r.text, o.id).not.toMatch(SPOILER);
    }
  });

  it('Brass Balls is symmetric-incompatible with Survivor achievements', () => {
    const id = (n: string) => catalog.achievements.find((a) => a.nameEn === n)!;
    expect(id('Brass Balls').incompatibleWith).toContain(id('I Chose the Impossible').id);
    expect(id('I Chose the Impossible').incompatibleWith).toContain(id('Brass Balls').id);
    expect(id('A Man Chooses').incompatibleWith).toContain(id('Brass Balls').id);
  });
});
