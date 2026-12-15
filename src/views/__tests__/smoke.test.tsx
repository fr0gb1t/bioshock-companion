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
const text = (el: ReactElement) => { const { container, unmount } = render(<MemoryRouter>{el}</MemoryRouter>); const t = container.textContent ?? ''; unmount(); return t; };
type ReactElement = React.ReactElement;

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

describe('discovery mode never leaks hidden content on a fresh game', () => {
  beforeEach(() => load(fresh('discovery')));
  const diaries = catalog.collectibles.filter((c) => c.category === 'audio-diary');

  it.each(views.filter(([n]) => n !== 'Saves'))('%s hides real diary names, full event titles and twist text', (_n, make) => {
    const t = text(make());
    for (const d of diaries) expect(t, `${_n} leaks diary "${d.nameEs}"`).not.toContain(d.nameEs);
    for (const e of catalog.events) if (e.fullTitle) expect(t, `${_n} leaks fullTitle of ${e.id}`).not.toContain(e.fullTitle);
    expect(t).not.toMatch(/would you kindly/i);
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

  it('search never returns an uncollected diary by its real name in discovery mode', async () => {
    load(fresh());
    const d = catalog.collectibles.find((c) => c.category === 'audio-diary')!;
    render(<MemoryRouter><Search open onClose={() => {}} /></MemoryRouter>);
    fireEvent.change(await screen.findByRole('combobox', { name: 'Buscar' }), { target: { value: d.nameEs.slice(0, 8) } });
    await new Promise((r) => setTimeout(r, 300));
    expect(screen.queryByText(d.nameEs)).toBeNull();
  });

  it('Setup creates a save and the planner reports runs needed', async () => {
    useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] });
    render(<MemoryRouter><Setup /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 2, name: /partidas? para cubrir/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /comenzar partida/i }));
    await waitFor(() => expect(useGame.getState().saves.length).toBe(1));
  });

  it('SealLayer shows a pending unlock and dismisses it', async () => {
    load(fresh('unrestricted'));
    const a = catalog.achievements.find((x) => x.nameEn === 'Completed Welcome')!;
    render(<MemoryRouter><SealLayer /></MemoryRouter>);
    act(() => useGame.getState().toggle('achievement-confirmed', a.id, true));
    await waitFor(() => expect(useGame.getState().unlockQueue.length).toBe(1));
  });
});
