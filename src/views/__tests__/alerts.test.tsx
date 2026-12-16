import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { saveSchema } from '../../store/persistence';
import { lostNow } from '../../ui/stats';
import { buildViewCtx } from '../../store/useGame';
import { Home } from '../Home';

const save: Save = { id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {}, config: { ...DEFAULT_CONFIG } };
const active = () => useGame.getState().active()!;
const lostNames = () => { const s = active(); return lostNow({ save: s, cat: catalog, ...buildViewCtx(s, catalog) }).map((c) => c.id); };

describe('STOP alerts', () => {
  beforeEach(() => useGame.setState({ catalog, saves: [save], activeId: save.id, ready: true, error: null, unlockQueue: [] }));
  const enable = () => fireEvent.click(screen.getByRole('switch', { name: /alertas/i }));

  it('is off by default and shows no spoiler details', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByRole('switch', { name: /contiene spoilers/i })).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByText(/atril de la anfitriona/i)).not.toBeInTheDocument();
  });

  it('lists the exact location of every pending item and persists the preference', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    enable();
    expect(screen.getByRole('region', { name: /stop.*escaleras/i })).toHaveTextContent(/atril de la anfitriona/i);
    expect(active().config.alerts).toBe(true);
    expect(saveSchema.parse(active()).config.alerts).toBe(true);
  });

  it('does not ask to check story plasmids', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    enable();
    expect(screen.getByRole('region', { name: /salir de/i })).not.toHaveTextContent(/electrorayo/i);
  });

  it('does not warn about leaving for items already left behind', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    enable();
    fireEvent.click(screen.getByRole('button', { name: /ya pasé este punto/i }));
    expect(screen.queryByText(/si dejas/i)?.closest('[role="alert"]')).not.toHaveTextContent(/RAPTURE SEEKS/);
  });

  it('turns into a go-ahead once everything is marked', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    enable();
    const card = () => screen.getByRole('region', { name: /escaleras/i });
    for (const box of [...card().querySelectorAll<HTMLElement>('[role="checkbox"]')]) fireEvent.click(box);
    expect(card()).toHaveTextContent(/puedes avanzar/i);
  });

  it('marks what was left behind as lost, and can be reverted', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    enable();
    fireEvent.click(screen.getByRole('button', { name: /ya pasé este punto/i }));
    expect(lostNames()).toContain('newspaper-rapture-seeks-residents');
    expect(() => saveSchema.parse(active())).not.toThrow();
    fireEvent.click(screen.getByRole('button', { name: /cargué una partida anterior/i }));
    expect(lostNames()).toEqual([]);
    act(() => useGame.getState().undo());
    expect(lostNames()).toContain('newspaper-rapture-seeks-residents');
  });
});
