export type Lang = 'es' | 'en';

const KEY = 'bioshock:lang';
const stored = (): Lang | null => {
  const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  return v === 'es' || v === 'en' ? v : null;
};
let lang: Lang = stored() ?? (typeof navigator !== 'undefined' && navigator.language?.startsWith('en') ? 'en' : 'es');
const apply = () => { if (typeof document !== 'undefined') document.documentElement.lang = lang; };
apply();

export const getLang = (): Lang => lang;
/** Cambia el idioma. La interfaz se vuelve a montar desde App, así que `tr` no necesita ser un hook. */
export function setLang(next: Lang): void {
  lang = next;
  localStorage.setItem(KEY, next);
  apply();
}

/** Texto en el idioma activo. Los dos van juntos para que no falte ninguno. No usar en constantes de módulo. */
export const tr = (es: string, en: string): string => (lang === 'es' ? es : en);
