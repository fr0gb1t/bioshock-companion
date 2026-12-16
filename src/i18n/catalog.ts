import type { FullCatalog } from '../data/catalog';
import type { Lang } from '.';

/** Por colección: id → { "ruta.con.puntos": texto }. Archivos `src/data/i18n/<colección>.<idioma>.json`. */
export type Overlays = Partial<Record<keyof FullCatalog, Record<string, Record<string, string>>>>;

const files = import.meta.glob('../data/i18n/*.*.json', { eager: true, import: 'default' }) as Record<string, Record<string, Record<string, string>>>;

export function overlaysFor(lang: Lang): Overlays {
  const out: Record<string, Record<string, Record<string, string>>> = {};
  for (const [path, data] of Object.entries(files)) {
    const [name, code] = path.split('/').pop()!.split('.');
    if (code === lang) out[name!] = data;
  }
  return out as Overlays;
}

/** Copia el objeto cambiando solo la rama indicada. Una ruta que no existe se ignora. */
function setPath(target: unknown, [head, ...rest]: string[], value: string): unknown {
  if (head === undefined || typeof target !== 'object' || target === null || !(head in target)) return target;
  const copy = (Array.isArray(target) ? [...target] : { ...target }) as Record<string, unknown>;
  copy[head] = rest.length ? setPath(copy[head], rest, value) : value;
  return copy;
}

/** En inglés, los campos `…Es` que lee la interfaz pasan a ser los oficiales en inglés. */
function english<T>(item: T): T {
  const o = item as Record<string, unknown>;
  return { ...o, ...(o.nameEn ? { nameEs: o.nameEn } : {}), ...(o.descriptionEn ? { descriptionEs: o.descriptionEn } : {}) } as T;
}

export function localizeCatalog(base: FullCatalog, lang: Lang, overlays: Overlays): FullCatalog {
  const out = Object.fromEntries(Object.entries(base).map(([name, list]) => {
    const overlay = overlays[name as keyof FullCatalog];
    return [name, (list as { id: string }[]).map((item) => {
      const named = lang === 'en' ? english(item) : item;
      return Object.entries(overlay?.[item.id] ?? {}).reduce((acc, [path, text]) => setPath(acc, path.split('.'), text) as typeof acc, named);
    })];
  }));
  return out as unknown as FullCatalog;
}
