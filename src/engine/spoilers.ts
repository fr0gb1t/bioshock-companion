import type { SpoilerMode } from '../domain/types';

/** Fase narrativa máxima que el jugador ha alcanzado (derivada de objetivos completados). */
export function canShow(
  mode: SpoilerMode, safePhase: number, reachedPhase: number, opts: { mechanical?: boolean } = {},
): boolean {
  if (mode === 'unrestricted') return true;
  if (safePhase <= reachedPhase) return true;
  // Modo completista: instrucciones mecánicas sí, narrativa no.
  return mode === 'completionist' && opts.mechanical === true;
}
