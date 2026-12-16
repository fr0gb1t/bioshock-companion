import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { catalog as base } from '../../data/catalog';
import type { ActionKind, Save } from '../../domain/types';
import { setLang } from '../../i18n';
import { localizeCatalog, overlaysFor } from '../../i18n/catalog';
import { DEFAULT_CONFIG, useGame } from '../../store/useGame';
import { Bitacora } from '../../ui/Bitacora';
import { Search } from '../../ui/Search';
import { Shell } from '../../ui/Shell';
import { Achievements } from '../Achievements';
import { Characters } from '../Characters';
import { Collectibles } from '../Collectibles';
import { Compact } from '../Compact';
import { Discovery } from '../Discovery';
import { Guide } from '../Guide';
import { Habits } from '../Habits';
import { Home } from '../Home';
import { Network } from '../Network';
import { Saves } from '../Saves';
import { Setup } from '../Setup';
import { Timeline } from '../Timeline';

/** Palabras españolas frecuentes que no existen en inglés, o cualquier letra propia del español. */
const SPANISH = /[áéíóúñ¿¡«»]|(?<![\p{L}-])(el|la|los|las|de|del|que|para|con|sin|una|por|tu|tus|ya|más|nivel|partida|logros?|guía|todos?|ver|puedes|falta|pendientes?|perdible|archivo|buscar|cerrar|antes|ahora|elementos?|diario|historia|rutinas?)(?![\p{L}-])/iu;

/** Todo lo que tienen los datos (lo traduce otra capa): se descarta para mirar solo el texto del código. */
function strings(value: unknown, out: Set<string>): Set<string> {
  if (typeof value === 'string') { if (value.length > 3) out.add(value); }
  else if (typeof value === 'object' && value !== null) for (const v of Object.values(value)) strings(v, out);
  return out;
}

const catalog = localizeCatalog(base, 'en', overlaysFor('en'));
const data = [...strings(catalog, new Set())].sort((a, b) => b.length - a.length);

/** Texto que percibe el usuario, nodo a nodo, más los atributos que se leen o se muestran. */
function visibleText(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n.textContent ?? '');
  for (const el of root.querySelectorAll('*')) for (const a of ['aria-label', 'title', 'alt', 'placeholder']) out.push(el.getAttribute(a) ?? '');
  for (const el of root.querySelectorAll('input')) out.push(el.value);
  return out;
}
const codeText = (root: HTMLElement) => data.reduce((text, s) => text.split(s).join(' '), visibleText(root).join('\n'))
  .split('\n').filter((line) => line !== 'Idioma / Language');
const offenders = (root: HTMLElement) => codeText(root).filter((line) => SPANISH.test(line));

const entry = (kind: ActionKind, targetId: string, i: number) => ({ seq: i + 1, at: 0, kind, targetId, op: 'set' as const });
const diary = catalog.collectibles.find((c) => c.category === 'audio-diary' && c.phase === 1)!;
const log = ([['collectible', diary.id], ['diary-heard', diary.id], ['habit', 'hack-types:bot'], ['habit', 'hacks-total#1'], ['checkpoint', 'rcc-vent']] as const)
  .map(([kind, id], i) => entry(kind, id, i));
const save = (spoilers: Save['config']['spoilers'], level: string): Save => ({
  id: 's1', name: 'T', schemaVersion: 1, createdAt: 0, updatedAt: 0, log, cursor: log.length, currentLevelId: level, achievementDates: {},
  hints: { [diary.id]: 3 }, collapsed: { [diary.id]: false },
  config: { ...DEFAULT_CONFIG, spoilers, alerts: true },
});

const views = { Shell, Bitacora, Home, Guide, Timeline, Discovery, Collectibles, Habits, Achievements, Characters, Network, Compact, Saves, Setup };

describe('English interface', () => {
  beforeAll(() => setLang('en'));
  afterAll(() => setLang('es'));

  it('positive control: the detector sees Spanish', () => {
    expect(SPANISH.test('Antes de salir')).toBe(true);
    expect(SPANISH.test('Before leaving')).toBe(false);
  });

  for (const mode of ['discovery', 'unrestricted'] as const) {
    for (const level of ['welcome-to-rapture', 'rapture-central-control']) {
      it.each(Object.entries(views))(`%s has no Spanish (${mode}, ${level})`, (_name, View) => {
        const s = save(mode, level);
        useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
        const { container } = render(<MemoryRouter><View /></MemoryRouter>);
        // Abre lo desplegable para revisar también su contenido.
        for (const b of container.querySelectorAll<HTMLElement>('button[aria-expanded="false"]')) fireEvent.click(b);
        expect(offenders(container)).toEqual([]);
      });
    }
  }

  it('search has no Spanish', () => {
    const s = save('unrestricted', 'welcome-to-rapture');
    useGame.setState({ catalog, saves: [s], activeId: s.id, ready: true, error: null, unlockQueue: [] });
    const { container } = render(<MemoryRouter><Search open onClose={() => {}} /></MemoryRouter>);
    fireEvent.change(container.querySelector('input')!, { target: { value: 'the' } });
    expect(offenders(container)).toEqual([]);
  });
});
