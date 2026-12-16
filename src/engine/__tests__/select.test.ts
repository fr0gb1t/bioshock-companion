import { DEFAULT_CONFIG } from '../../store/useGame';
import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { appendAction } from '../actions';
import { deriveAll, reachedPhase } from '../derive';
import { collectibleVisibility, eventTitle, visibleCharacters, visibleEvents, visibleFacts, type ViewCtx } from '../select';
import { evaluatePlan, profileConfig } from '../plan';

const base: Save = {
  id: 't', name: 't', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {},
  config: { edition: 'legacy', difficulty: 'hard', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: true, noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true },
};
const ctxOf = (s: Save, mode = s.config.spoilers, phase = 1): ViewCtx => {
  const d = deriveAll(s, catalog);
  return { mode, phase: Math.max(phase, reachedPhase(d.done, catalog)), done: d.done, knowledge: d.knowledge };
};

describe('visibility selectors', () => {
  it('fresh discovery game shows nothing future', () => {
    const ctx = ctxOf(base);
    expect(visibleEvents(catalog.events, ctx)).toHaveLength(0);
    expect(visibleCharacters(catalog.characters, ctx)).toHaveLength(0);
    const future = catalog.collectibles.find((c) => c.phase > 5)!;
    expect(collectibleVisibility(future, ctx, false)).toBe('hidden');
  });

  it('unrestricted shows everything but never alters the real progress', () => {
    const ctx = ctxOf(base, 'unrestricted');
    expect(visibleEvents(catalog.events, ctx)).toHaveLength(catalog.events.length);
    expect(ctxOf(base, 'unrestricted').done.size).toBe(0);
  });

  it('undiscovered diary is masked in discovery mode, full once obtained', () => {
    const d = catalog.collectibles.find((c) => c.category === 'audio-diary' && c.phase === 1)!;
    expect(collectibleVisibility(d, ctxOf(base), false)).toBe('masked');
    expect(collectibleVisibility(d, ctxOf(base), true)).toBe('full');
  });

  it('hearing a diary makes its characters/events visible but spoiler facts stay hidden', () => {
    const d = catalog.collectibles.find((c) => c.category === 'audio-diary' && c.phase <= 3 && c.reveals.length > 0)!;
    const s = appendAction(base, 'diary-heard', d.id, 'set');
    const ctx = ctxOf(s, 'discovery', d.phase);
    expect(visibleEvents(catalog.events, ctx).length).toBeGreaterThan(0);
    for (const c of visibleCharacters(catalog.characters, ctx)) for (const f of visibleFacts(c, ctx)) expect(f.spoiler).not.toBe(true);
  });

  it('full title of a twist event is hidden until reinterpreted', () => {
    const e = catalog.events.find((x) => x.id === 'EV-1960-avion')!;
    expect(eventTitle(e, ctxOf(base))).toBe(e.title);
    expect(eventTitle(e, ctxOf(base, 'unrestricted'))).toBe(e.fullTitle);
  });
});

describe('plan evaluator', () => {
  it('a Hard run needs a second one on Survivor', () => {
    const plan = evaluatePlan(catalog.achievements, { ...base.config, difficulty: 'hard' });
    expect(plan.runsNeeded).toBe(2);
    const brass = catalog.achievements.find((a) => a.nameEn === 'Brass Balls')!;
    expect(plan.items.find((i) => i.id === brass.id)?.reach).toBe('reachable');
    const wrench = catalog.achievements.find((a) => a.nameEn.startsWith('Brought a Wrench'))!;
    expect(plan.items.find((i) => i.id === wrench.id)?.reach).toBe('reachable');
  });

  it('disabling the wrench restriction flags that achievement as needs-action, harvesting excludes Savior', () => {
    const plan = evaluatePlan(catalog.achievements, { ...base.config, wrenchOnly: false, littleSisters: 'harvest' });
    const wrench = catalog.achievements.find((a) => a.nameEn.startsWith('Brought a Wrench'))!;
    const savior = catalog.achievements.find((a) => a.nameEn === 'Little Sister Savior')!;
    expect(plan.items.find((i) => i.id === wrench.id)?.reach).toBe('needs-action');
    expect(plan.items.find((i) => i.id === savior.id)?.reach).toBe('excluded');
  });
});

describe('Survivor difficulty', () => {
  const survivor = { ...base, config: { ...base.config, difficulty: 'survivor' as const, disableVitaChambers: true } };
  const byName = (n: string) => catalog.achievements.find((a) => a.nameEn === n)!;
  const state = (save: Save, n: string) => deriveAll(save, catalog).achievements.get(byName(n).id)?.state;

  it('Survivor achievements are reachable in a Survivor run and compromised in a Hard run', () => {
    const plan = evaluatePlan(catalog.achievements, survivor.config);
    expect(plan.items.find((i) => i.id === byName('I Chose the Impossible').id)?.reach).toBe('reachable');
    expect(plan.items.find((i) => i.id === byName('A Man Chooses').id)?.reach).toBe('reachable');
    expect(state({ ...base, config: { ...base.config, difficulty: 'hard' } }, 'A Man Chooses')).toBe('compromised');
    expect(state(survivor, 'A Man Chooses')).not.toBe('compromised');
  });

  it('Brass Balls is reachable in a Survivor run (community guides), which then covers everything in one run', () => {
    const plan = evaluatePlan(catalog.achievements, survivor.config);
    const item = plan.items.find((i) => i.id === byName('Brass Balls').id)!;
    expect(item.reach).toBe('reachable');
    expect(item.reason).toMatch(/guías de la comunidad.*no cambies la dificultad/);
    expect(plan.runsNeeded).toBe(1);
    expect(state(survivor, 'Brass Balls')).not.toBe('at-risk');
    expect(state(survivor, 'Brass Balls')).not.toBe('compromised');
  });

  it('Brass Balls under Survivor still needs Vita-Chambers disabled', () => {
    const vita = { ...survivor, config: { ...survivor.config, disableVitaChambers: false } };
    expect(evaluatePlan(catalog.achievements, vita.config).items.find((i) => i.id === byName('Brass Balls').id)?.reach).toBe('needs-action');
    expect(state(vita, 'Brass Balls')).toBe('at-risk');
  });

  it('the max-efficiency profile is Survivor, except in the original edition', () => {
    expect(profileConfig('max-efficiency', 'legacy').difficulty).toBe('survivor');
    expect(profileConfig('max-efficiency', 'remastered').difficulty).toBe('survivor');
    expect(profileConfig('max-efficiency', 'original').difficulty).toBe('hard');
    expect(DEFAULT_CONFIG.difficulty).toBe('survivor');
  });

  it('Survivor is not available in the original edition (no achievement for it there)', () => {
    const original = evaluatePlan(catalog.achievements, { ...survivor.config, edition: 'original' });
    expect(original.items.some((i) => i.id === byName('A Man Chooses').id)).toBe(false);
  });
});
