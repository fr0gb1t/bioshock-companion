import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Search } from '../../ui/Search';
import { SealLayer } from '../../ui/Seal';
import { Bitacora } from '../../ui/Bitacora';
import { Shell } from '../../ui/Shell';
import { Achievements } from '../Achievements';
import { Characters } from '../Characters';
import { Compact } from '../Compact';
import { Discovery } from '../Discovery';
import { Guide } from '../Guide';
import { Home } from '../Home';
import { Network } from '../Network';
import { Saves } from '../Saves';
import { Setup } from '../Setup';
import { Timeline } from '../Timeline';
import { Collectibles } from '../Collectibles';

const fresh = (spoilers: Save['config']['spoilers'] = 'discovery'): Save => ({
  id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {},
  config: { ...DEFAULT_CONFIG, spoilers },
});
const load = (s: Save) => useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
const views: [string, () => React.ReactElement][] = [
  ['Home', () => <Home />], ['Guide', () => <Guide />], ['Timeline', () => <Timeline />], ['Discovery', () => <Discovery />],
  ['Collectibles', () => <Collectibles />], ['Achievements', () => <Achievements />], ['Characters', () => <Characters />],
  ['Network', () => <Network />], ['Compact', () => <Compact />], ['Saves', () => <Saves />], ['Bitacora', () => <Bitacora />],
];
/** Superficie completa que un usuario (o lector de pantalla) puede percibir: texto + valores de todos los atributos (aria-label, alt, title, href, value…). */
const surface = (container: HTMLElement): string => {
  const attrs = [...container.querySelectorAll('*')].flatMap((n) => [...n.attributes].map((a) => a.value));
  return [container.textContent ?? '', ...attrs].join('\n');
};
const text = (el: React.ReactElement) => { const { container, unmount } = render(<MemoryRouter>{el}</MemoryRouter>); const t = surface(container); unmount(); return t; };

describe('every view renders for each spoiler mode', () => {
  for (const mode of ['discovery', 'completionist', 'unrestricted'] as const) {
    for (const [name, make] of views) {
      it(`${name} (${mode})`, () => {
        load(fresh(mode));
        expect(() => text(make())).not.toThrow();
      });
    }
  }
});

describe('discovery mode never leaks hidden content', () => {
  const diaries = catalog.collectibles.filter((c) => c.category === 'audio-diary');
  const leaks = (t: string) => [
    ...diaries.filter((d) => t.includes(d.nameEs)).map((d) => `diary "${d.nameEs}"`),
    ...catalog.events.filter((e) => e.fullTitle && t.includes(e.fullTitle)).map((e) => `fullTitle ${e.id}`),
    ...(/would you kindly/i.test(t) ? ['would you kindly'] : []),
  ];
  const partial = (mode: Save['config']['spoilers']): Save => {
    const s = fresh(mode); const d = diaries.find((x) => x.phase === 1)!;
    return { ...s, log: [{ seq: 1, at: 0, kind: 'collectible', targetId: d.id, op: 'set' }, { seq: 2, at: 0, kind: 'diary-heard', targetId: d.id, op: 'set' }], cursor: 2 };
  };

  it('positive control: the sweep DOES see real names when unrestricted', () => {
    load(fresh('unrestricted'));
    expect(leaks(text(<Collectibles />)).length).toBeGreaterThan(0);
    expect(leaks(text(<Timeline />)).some((l) => l.startsWith('fullTitle'))).toBe(true);
  });

  it('positive control: a heard diary shows its real name, and ONLY that one', () => {
    load(partial('discovery'));
    const heard = diaries.find((x) => x.phase === 1)!;
    const t = text(<Collectibles />);
    expect(t).toContain(heard.nameEs);
    expect(leaks(t)).toEqual([`diary "${heard.nameEs}"`]);
  });

  describe.each(['discovery', 'completionist'] as const)('%s mode, game with one diary heard', (mode) => {
    beforeEach(() => load(partial(mode)));
    it.each(views)('%s leaks nothing except the diary already heard', (_n, make) => {
      const heard = diaries.find((x) => x.phase === 1)!;
      expect(leaks(text(make())).filter((l) => l !== `diary "${heard.nameEs}"`)).toEqual([]);
    });
  });

  describe.each(['discovery', 'completionist'] as const)('%s mode, fresh game', (mode) => {
    beforeEach(() => load(fresh(mode)));
    it.each(views)('%s exposes no diary name or twist text (text and attributes)', (_n, make) => {
      // En completista el nivel actual muestra nombres de elementos no-diario; los diarios siguen enmascarados.
      expect(leaks(text(make()))).toEqual([]);
    });
  });
});

describe('Shell, search and onboarding', () => {
  it('opens search with Ctrl+K, filters, and closes with Escape', async () => {
    load(fresh());
    render(<MemoryRouter><Shell /></MemoryRouter>);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const box = await screen.findByRole('combobox', { name: 'Buscar' });
    fireEvent.change(box, { target: { value: 'electro' } });
    await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(0));
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    fireEvent.keyDown(box, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('combobox', { name: 'Buscar' })).toBeNull());
  });

  it('search finds diaries only by their masked name until they are heard', async () => {
    load(fresh());
    const d = catalog.collectibles.find((c) => c.category === 'audio-diary' && c.phase === 1)!;
    render(<MemoryRouter><Search open onClose={() => {}} /></MemoryRouter>);
    const box = await screen.findByRole('combobox', { name: 'Buscar' });
    // Control positivo: la búsqueda sí funciona y devuelve diarios enmascarados.
    fireEvent.change(box, { target: { value: 'Diario de audio' } });
    await waitFor(() => expect(screen.getAllByRole('option').some((o) => /Diario de audio n\.º/.test(o.textContent ?? ''))).toBe(true));
    // Buscar por el nombre real no debe encontrar nada ni mostrarlo.
    fireEvent.change(box, { target: { value: d.nameEs } });
    await waitFor(() => expect(screen.queryAllByRole('option').some((o) => /Diario de audio n\.º/.test(o.textContent ?? ''))).toBe(false));
    expect(screen.queryByText(d.nameEs)).toBeNull();
    expect(screen.queryAllByRole('option').some((o) => (o.textContent ?? '').includes(d.nameEs))).toBe(false);
  });

  it('Setup creates a save and the planner reports runs needed', async () => {
    useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] });
    render(<MemoryRouter><Setup /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 2, name: /partidas? para cubrir/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /comenzar partida/i }));
    await waitFor(() => expect(useGame.getState().saves.length).toBe(1));
    expect(useGame.getState().saves[0]!.config).toMatchObject({ edition: 'legacy', difficulty: 'hard', spoilers: 'discovery' });
  });

  it.each(['full', 'off'])('SealLayer runs the GSAP sequence without errors when fx=%s and cleans up on unmount', async (fx) => {
    document.documentElement.dataset.fx = fx;
    load(fresh('unrestricted'));
    const a = catalog.achievements.find((x) => x.nameEn === 'Completed Welcome')!;
    const { container, unmount } = render(<MemoryRouter><SealLayer /></MemoryRouter>);
    act(() => useGame.getState().toggle('achievement-confirmed', a.id, true));
    expect(await screen.findByText(a.nameEn)).toBeInTheDocument();
    expect(container.querySelectorAll('.ray')).toHaveLength(16);
    await new Promise((r) => setTimeout(r, 50)); // deja resolver el import diferido de gsap
    expect(() => unmount()).not.toThrow();
    delete document.documentElement.dataset.fx;
  });

  it('SealLayer renders the pending achievement seal', async () => {
    load(fresh('unrestricted'));
    const a = catalog.achievements.find((x) => x.nameEn === 'Completed Welcome')!;
    render(<MemoryRouter><SealLayer /></MemoryRouter>);
    act(() => useGame.getState().toggle('achievement-confirmed', a.id, true));
    await waitFor(() => expect(useGame.getState().unlockQueue.length).toBe(1));
    expect(await screen.findByText(a.nameEn)).toBeInTheDocument();
  });
});
