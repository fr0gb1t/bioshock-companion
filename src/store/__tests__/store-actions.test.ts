import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import { achievementRevealed, collectibleVisibility, configSummary, maskedName, visibleCharacters, visibleFacts, visibleRelations } from '../../engine/select';
import { DEFAULT_CONFIG, buildViewCtx, useGame } from '../useGame';
import type { Save } from '../../domain/types';

const reset = () => useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] });
const diary = () => catalog.collectibles.find((c) => c.category === 'audio-diary')!;
const ctxOf = (s: Save) => buildViewCtx(s, catalog).ctx;

describe('store actions', () => {
  beforeEach(reset);
  afterEach(reset);

  it('creates, switches, configures and deletes saves', async () => {
    const g = useGame.getState();
    await g.createSave('A', DEFAULT_CONFIG);
    const a = useGame.getState().activeId!;
    await useGame.getState().createSave('B', DEFAULT_CONFIG);
    expect(useGame.getState().saves).toHaveLength(2);
    useGame.getState().selectSave(a);
    expect(useGame.getState().activeId).toBe(a);
    useGame.getState().setConfig({ difficulty: 'easy' });
    expect(useGame.getState().active()!.config.difficulty).toBe('easy');
    useGame.getState().setCurrentLevel('arcadia');
    expect(useGame.getState().active()!.currentLevelId).toBe('arcadia');
    await useGame.getState().deleteSave(a);
    expect(useGame.getState().saves.map((s) => s.name)).toEqual(['B']);
    expect(useGame.getState().activeId).not.toBe(a);
  });

  it('supports undo/redo and reset keeps a backup path', async () => {
    await useGame.getState().createSave('A', DEFAULT_CONFIG);
    const d = diary();
    useGame.getState().toggle('collectible', d.id, true);
    useGame.getState().undo();
    expect(useGame.getState().active()!.cursor).toBe(0);
    useGame.getState().redo();
    expect(useGame.getState().active()!.cursor).toBe(1);
    await useGame.getState().resetProgress();
    expect(useGame.getState().active()!.log).toHaveLength(0);
  });

  it('hint tiers advance up to 4 and never touch the log', async () => {
    await useGame.getState().createSave('A', DEFAULT_CONFIG);
    const id = diary().id;
    for (let i = 0; i < 6; i++) useGame.getState().revealHint(id);
    expect(useGame.getState().active()!.hints![id]).toBe(4);
    expect(useGame.getState().active()!.log).toHaveLength(0);
  });

  it('exports and re-imports as a NEW save without overwriting', async () => {
    await useGame.getState().createSave('A', DEFAULT_CONFIG);
    useGame.getState().toggle('collectible', diary().id, true);
    const json = useGame.getState().exportActive()!;
    await useGame.getState().importJson(json);
    const saves = useGame.getState().saves;
    expect(saves).toHaveLength(2);
    expect(new Set(saves.map((s) => s.id)).size).toBe(2);
    await expect(useGame.getState().importJson('{"nope":1}')).rejects.toThrow();
  });

  it('shiftUnlock pops the head of the queue', () => {
    useGame.setState({ unlockQueue: [{ id: 'a', kind: 'met' }, { id: 'b', kind: 'confirmed' }] });
    useGame.getState().shiftUnlock();
    expect(useGame.getState().unlockQueue.map((u) => u.id)).toEqual(['b']);
  });
});

describe('selectors across spoiler modes', () => {
  const save = (mode: Save['config']['spoilers']): Save => ({ id: 'x', name: 'x', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {}, config: { ...DEFAULT_CONFIG, spoilers: mode } });

  it('collectible visibility: unrestricted full, discovery hides the future and masks diaries', () => {
    const d = diary();
    const future = catalog.collectibles.find((c) => c.phase >= 8 && c.category !== 'audio-diary')!;
    expect(collectibleVisibility(future, ctxOf(save('unrestricted')), false)).toBe('full');
    expect(collectibleVisibility(future, ctxOf(save('discovery')), false)).toBe('hidden');
    expect(collectibleVisibility(d, ctxOf(save('discovery')), false)).toBe('masked');
    expect(collectibleVisibility(d, ctxOf(save('discovery')), true)).toBe('full');
    expect(collectibleVisibility(future, ctxOf(save('completionist')), false)).toBe(future.missable ? 'masked' : 'hidden');
    expect(maskedName(d)).toMatch(/^Entrada de diario/);
    expect(maskedName(future)).toBe('Elemento sin descubrir');
  });

  it('achievement names stay hidden for secrets until confirmed or unrestricted', () => {
    const secret = catalog.achievements.find((a) => a.spoilerLevel >= 2)!;
    expect(achievementRevealed(secret, ctxOf(save('discovery')), false)).toBe(false);
    expect(achievementRevealed(secret, ctxOf(save('discovery')), true)).toBe(true);
    expect(achievementRevealed(secret, ctxOf(save('unrestricted')), false)).toBe(true);
  });

  it('characters, facts and relations only appear once their trigger is done', () => {
    const fresh = ctxOf(save('discovery'));
    const chars = visibleCharacters(catalog.characters, fresh);
    const ids = new Set(chars.map((c) => c.id));
    expect(chars.length).toBeLessThan(catalog.characters.length);
    expect(visibleRelations(catalog.relations, ids, fresh).length).toBeLessThan(catalog.relations.length);
    const open = ctxOf(save('unrestricted'));
    expect(visibleCharacters(catalog.characters, open)).toHaveLength(catalog.characters.length);
    const c = catalog.characters[0]!;
    expect(visibleFacts(c, open)).toHaveLength(c.facts.length);
    const secretFacts = catalog.characters.flatMap((x) => x.facts).filter((f) => f.spoiler);
    expect(secretFacts.length).toBeGreaterThan(0);
    expect(catalog.characters.every((x) => visibleFacts(x, fresh).every((f) => !f.spoiler))).toBe(true);
  });

  it('summarizes the configuration in Spanish', () => {
    expect(configSummary({ ...DEFAULT_CONFIG, difficulty: 'hard', disableVitaChambers: true, wrenchOnly: true })).toBe('Difícil · sin Vita-Cámaras · solo llave');
  });
});
