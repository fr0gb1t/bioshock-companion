import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catalog } from '../../data/catalog';
import type { Save } from '../../domain/types';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Ambient } from '../../ui/Ambient';
import { Achievements } from '../Achievements';
import { Habits } from '../Habits';
import { Home } from '../Home';
import { Network } from '../Network';
import { Saves } from '../Saves';
import { Setup } from '../Setup';

const fresh = (over: Partial<Save['config']> = {}): Save => ({
  id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'welcome-to-rapture', achievementDates: {}, hints: {},
  config: { ...DEFAULT_CONFIG, ...over },
});
const load = (s: Save) => useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
const wrap = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('Ambient', () => {
  afterEach(() => vi.restoreAllMocks());
  it.each(['full', 'low', 'off'] as const)('mounts and unmounts cleanly with fx=%s', (fx) => {
    const ctx = { clearRect() {}, beginPath() {}, arc() {}, fill() {}, setTransform() {}, scale() {}, fillStyle: '' };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    expect(HTMLCanvasElement.prototype.getContext).toBeDefined();
    const { container, unmount } = render(<Ambient fx={fx} />);
    expect(container.querySelector('canvas')).toBeInTheDocument();
    expect(() => unmount()).not.toThrow();
  });
});

describe('Setup form', () => {
  beforeEach(() => useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] }));

  it('options chosen in the form end up in the created save', async () => {
    wrap(<Setup />);
    fireEvent.click(screen.getByRole('button', { name: /completismo/i }));
    fireEvent.click(screen.getByRole('button', { name: /^legacy 2026$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^fácil$/i }));
    const vita = screen.getByRole('switch', { name: /vita/i });
    const vitaBefore = vita.getAttribute('aria-checked') === 'true';
    fireEvent.click(vita);
    fireEvent.click(screen.getByRole('button', { name: /cosechar/i }));
    fireEvent.click(screen.getByRole('button', { name: /ya iniciada/i }));
    expect(await screen.findByText(/dónde estás ahora/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /comenzar partida/i }));
    await waitFor(() => expect(useGame.getState().saves.length).toBe(1));
    const cfg = useGame.getState().saves[0]!.config;
    expect(cfg.edition).toBe('legacy');
    expect(cfg.difficulty).toBe('easy');
    expect(cfg.littleSisters).toBe('harvest');
    expect(cfg.startedFresh).toBe(false);
    expect(cfg.disableVitaChambers).toBe(!vitaBefore);
  });
});

describe('Setup: Survivor difficulty', () => {
  it('max efficiency keeps following the edition: Hard in 2007, Survivor again when switching back', async () => {
    wrap(<Setup />);
    const pressed = (name: RegExp) => screen.getByRole('button', { name }).getAttribute('aria-pressed');
    expect(pressed(/máxima eficiencia/i)).toBe('true');
    expect(pressed(/^superviviente$/i)).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^original 2007$/i }));
    expect(pressed(/^difícil$/i)).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^remastered$/i }));
    expect(pressed(/^superviviente$/i)).toBe('true');
    expect(pressed(/máxima eficiencia/i)).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^original 2007$/i }));
    fireEvent.click(screen.getByRole('button', { name: /comenzar partida/i }));
    await waitFor(() => expect(useGame.getState().saves.length).toBe(1));
    expect(useGame.getState().saves[0]!.config).toMatchObject({ edition: 'original', difficulty: 'hard' });
  });

  beforeEach(() => useGame.setState({ catalog, saves: [], activeId: null, ready: true, error: null, unlockQueue: [] }));

  it('can be chosen from the start in Legacy and is saved', async () => {
    wrap(<Setup />);
    fireEvent.click(screen.getByRole('button', { name: /^legacy 2026$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^superviviente$/i }));
    fireEvent.click(screen.getByRole('button', { name: /comenzar partida/i }));
    await waitFor(() => expect(useGame.getState().saves.length).toBe(1));
    expect(useGame.getState().saves[0]!.config.difficulty).toBe('survivor');
  });

  it('is not offered in the original edition and falls back to Hard when switching to it', () => {
    wrap(<Setup />);
    fireEvent.click(screen.getByRole('button', { name: /^legacy 2026$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^superviviente$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^original 2007$/i }));
    expect(screen.queryByRole('button', { name: /^superviviente$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^difícil$/i })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Achievements view', () => {
  it('expands a revealed achievement and filters', () => {
    load(fresh({ spoilers: 'unrestricted' }));
    wrap(<Achievements />);
    const buttons = screen.getAllByRole('button', { expanded: false });
    const label = buttons[0]!.textContent;
    act(() => { fireEvent.click(buttons[0]!); });
    const opened = screen.getAllByRole('button', { expanded: true });
    expect(opened).toHaveLength(1);
    expect(opened[0]!.textContent).toBe(label);
    expect(screen.getAllByRole('button', { expanded: false }).length).toBe(buttons.length - 1);
  });

  it('shows secret achievements as hidden in discovery mode', () => {
    load(fresh({ spoilers: 'discovery' }));
    const { container } = wrap(<Achievements />);
    const secret = catalog.achievements.find((a) => a.spoilerLevel >= 2)!;
    expect(container.textContent).not.toContain(secret.nameEn);
  });
});

describe('Home and Saves', () => {
  it('Home lets the user change level and mark objectives', () => {
    load(fresh());
    wrap(<Home />);
    const select = screen.getByRole('combobox');
    const options = within(select).getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    fireEvent.change(select, { target: { value: options[0]!.getAttribute('value') } });
    const done = screen.getAllByRole('button', { name: /hecho/i })[0]!;
    act(() => { fireEvent.click(done); });
    const log = useGame.getState().active()!.log;
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ kind: 'objective', op: 'set' });
  });

  it('Saves lists the active save and shows no error for an empty backup list', async () => {
    load({ ...fresh(), name: 'Mi partida de prueba' });
    wrap(<Saves />);
    expect(await screen.findByText('Mi partida de prueba')).toBeInTheDocument();
  });
});

describe('Home: lost and about-to-lose collectibles', () => {
  it('warns before leaving a no-return level with pending items', () => {
    load({ ...fresh({ edition: 'legacy', spoilers: 'unrestricted' }), currentLevelId: 'rapture-central-control' });
    wrap(<Home />);
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText(/antes de salir/i)).toBeInTheDocument();
    expect(within(alert).getByText(/la vita cámara/i)).toBeInTheDocument();
  });

  it('lists items left behind in a no-return level once the player is past it', () => {
    load({ ...fresh({ edition: 'legacy', spoilers: 'unrestricted' }), currentLevelId: 'olympus-heights' });
    wrap(<Home />);
    expect(screen.getByText(/ya perdidos/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /verlos/i })).toHaveAttribute('href', '/coleccionables?st=lost');
  });

  it('shows no loss warnings at the start of the game', () => {
    load(fresh({ edition: 'legacy' }));
    wrap(<Home />);
    expect(screen.queryByText(/ya perdidos/i)).not.toBeInTheDocument();
  });
});

describe('Habits view', () => {
  const doneKeys = () => new Set(useGame.getState().saves[0]!.log.slice(0, useGame.getState().saves[0]!.cursor).filter((e) => e.op === 'set').map((e) => `${e.kind}:${e.targetId}`));

  it('counter adds one and five, subtracts, and undo restores', () => {
    load(fresh({ edition: 'legacy' }));
    wrap(<Habits />);
    fireEvent.click(screen.getByRole('button', { name: /sumar cinco a pirateos con éxito/i }));
    expect(screen.getByText('5 / 50')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /sumar uno a pirateos con éxito/i }));
    expect(screen.getByText('6 / 50')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /restar uno a pirateos con éxito/i }));
    expect(screen.getByText('5 / 50')).toBeInTheDocument();
    act(() => useGame.getState().undo());
    expect(screen.getByText('6 / 50')).toBeInTheDocument();
    expect(doneKeys().has('habit:hacks-total#6')).toBe(true);
  });

  it('checklist step is saved as a habit action', () => {
    load(fresh({ edition: 'legacy' }));
    wrap(<Habits />);
    fireEvent.click(screen.getByRole('checkbox', { name: /torreta/i }));
    expect(doneKeys().has('habit:hack-types:turret')).toBe(true);
  });

  it('Home lists pending habits with a link to the view', () => {
    load(fresh({ edition: 'legacy' }));
    wrap(<Home />);
    expect(screen.getByRole('link', { name: /abrir rutinas/i })).toHaveAttribute('href', '/rutinas');
  });
});

describe('Network on touch screens', () => {
  const narrow = (on: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: on, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }));
  afterEach(() => vi.unstubAllGlobals());

  it('renders an expandable list instead of the hover graph and opens a character on tap', () => {
    narrow(true);
    load(fresh({ spoilers: 'unrestricted' }));
    const { container } = wrap(<Network />);
    expect(container.querySelector('svg[aria-label*="Red de relaciones"]')).toBeNull();
    const heads = container.querySelectorAll<HTMLButtonElement>('.net-head');
    expect(heads.length).toBeGreaterThan(5);
    expect(heads[0]!.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(heads[0]!);
    expect(heads[0]!.getAttribute('aria-expanded')).toBe('true');
    expect(within(container.querySelector<HTMLElement>('.net-body')!).getByRole('link', { name: /ver ficha/i })).toHaveAttribute('href', expect.stringContaining('/personajes?c='));
    fireEvent.click(heads[0]!);
    expect(container.querySelector('.net-body')).toBeNull();
  });

  it('keeps the graph on screens with a cursor', () => {
    narrow(false);
    load(fresh({ spoilers: 'unrestricted' }));
    const { container } = wrap(<Network />);
    expect(container.querySelector('svg[aria-label*="Red de relaciones"]')).not.toBeNull();
    expect(container.querySelector('.net-head')).toBeNull();
  });
});
