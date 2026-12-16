import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { saveSchema } from '../../store/persistence';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Guide } from '../Guide';

const ID = 'diary-new-year-s-eve-alone';
const item = catalog.collectibles.find((c) => c.id === ID)!;
const save: Save = { id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: { [ID]: 3 }, config: { ...DEFAULT_CONFIG, spoilers: 'unrestricted' } };
const exact = () => screen.queryByText(item.hints.exact);
const hide = () => screen.getByRole('button', { name: /ocultar ayuda/i });
const show = () => screen.getByRole('button', { name: /mostrar ayuda/i });
const obtained = () => screen.getByRole('checkbox', { name: `${item.nameEs}: obtenido` });

describe('esconder las descripciones', () => {
  beforeEach(() => {
    useGame.setState({ catalog, saves: [save], activeId: save.id, ready: true, error: null, unlockQueue: [] });
    render(<MemoryRouter><Guide /></MemoryRouter>);
  });

  it('hides a revealed description and shows it again without losing the hints used', () => {
    expect(exact()).toBeInTheDocument();
    fireEvent.click(hide());
    expect(screen.queryByRole('button', { name: /ubicación exacta/i, pressed: true })).not.toBeInTheDocument();
    expect(useGame.getState().active()!.hints?.[ID]).toBe(3);
    expect(saveSchema.parse(useGame.getState().active()!).collapsed?.[ID]).toBe(true);
    fireEvent.click(show());
    expect(exact()).toBeInTheDocument();
  });

  it('folds the description by itself once the item is obtained, and can be reopened', async () => {
    fireEvent.click(obtained());
    expect(show()).toBeInTheDocument();
    fireEvent.click(show());
    expect(hide()).toBeInTheDocument();
  });
});
