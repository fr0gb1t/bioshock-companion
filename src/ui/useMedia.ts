import { useSyncExternalStore } from 'react';

/** Suscripción a una media query; en entornos sin `matchMedia` (jsdom) devuelve `false`. */
export function useMedia(query: string): boolean {
  const mq = typeof matchMedia === 'function' ? matchMedia(query) : null;
  return useSyncExternalStore(
    (cb) => { mq?.addEventListener('change', cb); return () => mq?.removeEventListener('change', cb); },
    () => mq?.matches ?? false,
    () => false,
  );
}

/** Pantalla estrecha: barra inferior y vistas pensadas para tocar. */
export const NARROW = '(max-width: 720px)';
/** Sin cursor (táctil): nada puede depender de hover. */
export const NO_HOVER = '(hover: none)';
