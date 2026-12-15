import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { SealLayer } from '../../ui/Seal';

const m = vi.hoisted(() => {
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};
  chain.fromTo = vi.fn(() => chain); chain.to = vi.fn(() => chain); chain.kill = vi.fn();
  return { chain, timeline: vi.fn(() => chain), set: vi.fn() };
});
vi.mock('gsap', () => ({ gsap: { timeline: m.timeline, set: m.set } }));

const save = (): Save => ({ id: 's', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {}, config: { ...DEFAULT_CONFIG, spoilers: 'unrestricted' } });
const ach = (n: string) => catalog.achievements.find((x) => x.nameEn === n)!;
const confirm = (n: string) => act(() => useGame.getState().toggle('achievement-confirmed', ach(n).id, true));

describe('SealLayer GSAP sequence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const s = save(); useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
  });
  afterEach(() => { delete document.documentElement.dataset.fx; });

  it('runs the timeline when effects are full, and kills it on unmount', async () => {
    document.documentElement.dataset.fx = 'full';
    const { unmount } = render(<MemoryRouter><SealLayer /></MemoryRouter>);
    confirm('Completed Welcome');
    await waitFor(() => expect(m.timeline).toHaveBeenCalledTimes(1));
    unmount();
    expect(m.chain.kill).toHaveBeenCalled();
  });

  it.each(['off', 'low'])('never imports/runs gsap when effects are %s', async (fx) => {
    document.documentElement.dataset.fx = fx;
    render(<MemoryRouter><SealLayer /></MemoryRouter>);
    confirm('Completed Welcome');
    expect(await screen.findByText('Completed Welcome')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 80));
    expect(m.timeline).not.toHaveBeenCalled();
  });

  // LIMITACIÓN CONOCIDA: en jsdom el sello saliente se desmonta al instante, así que este test no distingue la guarda `!key`
  // de Seal.tsx (comprobado por mutación: pasa con y sin la guarda). Solo asegura que vaciar la cola no crea una segunda línea de tiempo.
  it('emptying the queue does not start a second timeline', async () => {
    document.documentElement.dataset.fx = 'full';
    render(<MemoryRouter><SealLayer /></MemoryRouter>);
    confirm('Completed Welcome');
    await waitFor(() => expect(m.timeline).toHaveBeenCalledTimes(1));
    act(() => useGame.getState().shiftUnlock());
    await new Promise((r) => setTimeout(r, 80));
    expect(m.timeline).toHaveBeenCalledTimes(1);
  });

  it('plays a fresh sequence for each of two consecutive seals', async () => {
    document.documentElement.dataset.fx = 'full';
    render(<MemoryRouter><SealLayer /></MemoryRouter>);
    confirm('Completed Welcome'); confirm('Defeated Dr. Steinman');
    await waitFor(() => expect(m.timeline).toHaveBeenCalledTimes(1));
    act(() => useGame.getState().shiftUnlock());
    await waitFor(() => expect(m.timeline).toHaveBeenCalledTimes(2));
  });
});
