import { afterEach, describe, expect, it } from 'vitest';
import { catalog as base } from '../../data/catalog';
import { getLang, setLang, tr } from '..';
import { localizeCatalog } from '../catalog';

describe('idioma', () => {
  afterEach(() => setLang('es'));

  it('returns the string of the active language and remembers the choice', () => {
    setLang('en');
    expect(tr('Guía', 'Guide')).toBe('Guide');
    expect(localStorage.getItem('bioshock:lang')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    setLang('es');
    expect(tr('Guía', 'Guide')).toBe('Guía');
    expect(getLang()).toBe('es');
  });

  it('uses the official English names without touching the base data', () => {
    const en = localizeCatalog(base, 'en', {});
    expect(en.collectibles.find((c) => c.id === 'plasmid-electro-bolt')!.nameEs).toBe('Electro Bolt');
    expect(en.levels[0]!.nameEs).toBe(base.levels[0]!.nameEn);
    expect(base.levels[0]!.nameEs).not.toBe(base.levels[0]!.nameEn);
  });

  it('applies overlays by id and dotted path, including array items', () => {
    const out = localizeCatalog(base, 'en', {
      collectibles: { 'plasmid-electro-bolt': { 'hints.zone': 'Zone' } },
      characters: { [base.characters[0]!.id]: { 'facts.0.text': 'Fact' } },
    });
    expect(out.collectibles.find((c) => c.id === 'plasmid-electro-bolt')!.hints.zone).toBe('Zone');
    expect(out.characters[0]!.facts[0]!.text).toBe('Fact');
    expect(base.characters[0]!.facts[0]!.text).not.toBe('Fact');
  });
});
