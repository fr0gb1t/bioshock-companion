import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Guide } from '../Guide';
import { Bitacora } from '../../ui/Bitacora';

const save: Save = { id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {}, config: { ...DEFAULT_CONFIG } };
const active = () => useGame.getState().active()!;
const marked = (id: string) => active().log.some((e) => e.targetId === id);
const GATE = 'obj-P01-welcome-4';
const title = (id: string) => catalog.objectives.find((o) => o.id === id)!.title;
const objective = (id: string) => screen.getByRole('checkbox', { name: title(id) });
const mount = (config: Partial<Save['config']> = {}) => {
  useGame.setState({ catalog, saves: [{ ...save, config: { ...save.config, ...config } }], activeId: save.id, ready: true, error: null, unlockQueue: [] });
  render(<MemoryRouter><Guide /></MemoryRouter>);
};

describe('freno antes de un punto sin retorno', () => {
  it('warns inline, right before the objective, without spoilers when alerts are off', () => {
    mount();
    const warning = screen.getByTestId('gate-kashmir-stairs');
    expect(warning).toHaveTextContent(/cuidado/i);
    expect(warning).not.toHaveTextContent(/kashmir|escaleras/i);
    expect(warning.compareDocumentPosition(objective(GATE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the full STOP card inline when alerts are on', () => {
    mount({ alerts: true });
    expect(screen.getByRole('region', { name: /escaleras/i }).compareDocumentPosition(objective(GATE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('can switch the alerts off again from the guide', () => {
    mount({ alerts: true });
    fireEvent.click(screen.getByRole('switch', { name: /alertas/i }));
    expect(active().config.alerts).toBe(false);
  });

  it('does not save the objective until the player decides', () => {
    mount();
    fireEvent.click(objective(GATE));
    const dialog = screen.getByRole('alertdialog');
    expect(marked(GATE)).toBe(false);
    fireEvent.click(within(dialog).getByRole('button', { name: /volver a buscar/i }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(marked(GATE)).toBe(false);
  });

  it('a single undo reverts "go on anyway", and the brake asks again', () => {
    mount();
    fireEvent.click(objective(GATE));
    fireEvent.click(screen.getByRole('button', { name: /seguir igual/i }));
    expect(objective(GATE)).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('gate-kashmir-stairs')).toHaveTextContent(/punto superado/i);
    act(() => useGame.getState().undo());
    expect(objective(GATE)).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(objective(GATE));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('brakes when leaving a no-return level from the level button', () => {
    mount({ spoilers: 'unrestricted' });
    fireEvent.click(screen.getByRole('button', { name: /2\. pabell/i }));
    fireEvent.click(screen.getByRole('button', { name: /estoy aquí/i }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(active().currentLevelId).toBe('welcome-to-rapture');
  });

  it('brakes from the side panel too', () => {
    useGame.setState({ catalog, saves: [save], activeId: save.id, ready: true, error: null, unlockQueue: [] });
    for (const id of ['obj-P00-intro-1', 'obj-P00-intro-2', 'obj-P01-welcome-1', 'obj-P01-welcome-2', 'obj-P01-welcome-3']) useGame.getState().toggle('objective', id, true);
    render(<MemoryRouter><Bitacora /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: `Completar ${title(GATE)}` }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(marked(GATE)).toBe(false);
  });

  it('lets earlier objectives through', () => {
    mount();
    fireEvent.click(objective('obj-P01-welcome-1'));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(marked('obj-P01-welcome-1')).toBe(true);
  });

  it('brakes before completing a no-return level with pending items', () => {
    mount();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Nivel completado' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});
