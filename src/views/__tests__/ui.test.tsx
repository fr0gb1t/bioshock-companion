import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Collectibles } from '../Collectibles';
import { Timeline } from '../Timeline';
import { Guide } from '../Guide';

const fresh = (over: Partial<Save['config']> = {}): Save => ({
  id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {},
  config: { ...DEFAULT_CONFIG, ...over },
});
const load = (s: Save) => useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
const wrap = (ui: React.ReactElement, path = '/') => render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);
const first = () => catalog.collectibles.find((c) => c.category === 'audio-diary' && c.phase === 1 && c.reveals.length > 0)!;

describe('UI: spoiler masking and core loop', () => {
  beforeEach(() => load(fresh()));

  it('deleting a save with a pending write does not resurrect it', async () => {
    await useGame.getState().createSave('X', DEFAULT_CONFIG);
    const id = useGame.getState().activeId!;
    act(() => useGame.getState().toggle('collectible', first().id, true));
    await useGame.getState().deleteSave(id);
    await new Promise((r) => setTimeout(r, 400));
    const { saveStore } = await import('../../store/persistence');
    expect((await saveStore.list()).some((s) => s.id === id)).toBe(false);
  });

  it('toggleMany applies a batch as one undo step', () => {
    const d = first();
    act(() => useGame.getState().toggleMany([{ kind: 'collectible', id: d.id, on: true }, { kind: 'diary-heard', id: d.id, on: true }]));
    expect(useGame.getState().active()!.log).toHaveLength(2);
    act(() => useGame.getState().undo());
    act(() => useGame.getState().undo());
    expect(useGame.getState().active()!.cursor).toBe(0);
  });

  it('hides the real name of an uncollected diary in discovery mode, in the archive and the guide', () => {
    const d = first();
    wrap(<Collectibles />);
    expect(screen.queryByText(d.nameEs)).toBeNull();
    expect(screen.getAllByText(/Entrada de diario n\.º/).length).toBeGreaterThan(0);
    cleanup();
    wrap(<Guide />);
    expect(screen.queryByText(d.nameEs)).toBeNull();
  });

  it('does not render future levels in discovery mode', () => {
    wrap(<Collectibles />);
    const future = catalog.collectibles.find((c) => c.phase >= 7 && c.category !== 'audio-diary')!;
    expect(screen.queryByText(future.nameEs)).toBeNull();
  });

  it('marking a diary as heard reveals the event; undo removes it again', async () => {
    const d = first();
    wrap(<><Collectibles /><Timeline /></>);
    expect(screen.getByText(/Todavía no sabes nada del pasado/)).toBeInTheDocument();
    const heard = screen.getAllByRole('checkbox').find((b) => /escuchado/.test(b.getAttribute('aria-label') ?? ''))!;
    act(() => { fireEvent.click(heard); });
    const ev = catalog.events.find((e) => e.id === d.reveals[0]!.eventId)!;
    expect(screen.getAllByText(ev.title).length).toBeGreaterThan(0);
    act(() => useGame.getState().undo());
    await waitFor(() => expect(screen.queryByText(ev.title)).toBeNull(), { timeout: 3000 });
  });

  it('changing the spoiler mode never touches the real progress log', () => {
    const d = first();
    wrap(<Collectibles />);
    act(() => useGame.getState().toggle('diary-heard', d.id, true));
    const before = JSON.stringify(useGame.getState().active()!.log);
    act(() => useGame.getState().setSpoilers('unrestricted'));
    act(() => useGame.getState().setSpoilers('discovery'));
    expect(JSON.stringify(useGame.getState().active()!.log)).toBe(before);
  });

  it('revealing a hint tier does not mark the collectible as obtained', () => {
    wrap(<Collectibles />);
    const btn = screen.getAllByRole('button', { name: 'Zona general' })[0]!;
    act(() => { fireEvent.click(btn); });
    expect(useGame.getState().active()!.hints).toBeTruthy();
    expect(useGame.getState().active()!.log).toHaveLength(0);
  });

  it('undoing clears pending achievement seals', () => {
    const a = catalog.achievements.find((x) => x.nameEn === 'Completed Welcome')!;
    act(() => useGame.getState().toggle('achievement-confirmed', a.id, true));
    expect(useGame.getState().unlockQueue.length).toBe(1);
    act(() => useGame.getState().undo());
    expect(useGame.getState().unlockQueue).toHaveLength(0);
    act(() => useGame.getState().toggle('achievement-confirmed', a.id, false));
    expect(useGame.getState().unlockQueue).toHaveLength(0);
  });

  it('unrestricted mode shows the real names', () => {
    load(fresh({ spoilers: 'unrestricted' }));
    const d = first();
    wrap(<Collectibles />);
    expect(within(document.body).getAllByText(d.nameEs).length).toBeGreaterThan(0);
  });
});
