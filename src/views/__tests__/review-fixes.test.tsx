import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../../data/catalog';
import { getLang, setLang } from '../../i18n';
import { useGame } from '../../store/useGame';
import { Setup } from '../Setup';

/** Como App: cambiar de idioma vuelve a montar todo. */
function Remounting(): ReactElement {
  const lang = useGame((s) => s.lang); const [tick] = useState(0);
  return <MemoryRouter key={`${lang}-${tick}`}><Setup /></MemoryRouter>;
}

describe('asistente de nueva partida', () => {
  beforeEach(() => useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [], lang: getLang() }));
  afterEach(() => setLang('es'));

  it('starts with every option of the preselected profile', () => {
    render(<MemoryRouter><Setup /></MemoryRouter>);
    expect(screen.getByRole('switch', { name: /llave inglesa/i })).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps what was filled in when the language changes', () => {
    render(<Remounting />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Mi prueba' } });
    act(() => useGame.getState().setLanguage('en'));
    expect(screen.getByRole('textbox')).toHaveValue('Mi prueba');
  });
});
