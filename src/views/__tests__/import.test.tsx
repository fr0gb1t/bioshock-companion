import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { exportSave } from '../../store/persistence';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Setup } from '../Setup';

const save: Save = { id: 'old', name: 'Desde Safari', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'medical-pavilion', achievementDates: {}, hints: {}, config: { ...DEFAULT_CONFIG } };
const choose = (text: string) => fireEvent.change(screen.getByLabelText('Archivo de partida'), { target: { files: [new File([text], 'p.json', { type: 'application/json' })] } });

describe('importar sin tener ninguna partida', () => {
  beforeEach(() => { localStorage.clear(); useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] }); render(<MemoryRouter><Setup /></MemoryRouter>); });

  it('activates the imported save from the first screen and remembers it', async () => {
    expect(screen.getByRole('button', { name: /importar partida/i })).toBeInTheDocument();
    choose(exportSave(save));
    await waitFor(() => expect(useGame.getState().active()?.name).toBe('Desde Safari'));
    expect(localStorage.getItem('bioshock:active')).toBe(useGame.getState().activeId);
  });

  it('explains why a bad file is rejected', async () => {
    choose('not json');
    expect(await screen.findByText(/no se pudo importar/i)).toBeInTheDocument();
    expect(useGame.getState().saves).toHaveLength(0);
  });
});
