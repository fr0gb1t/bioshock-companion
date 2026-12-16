import type { Achievement, GameConfig } from '../domain/types';
import { difficultyAtLeast } from './derive';

export type Reach = 'reachable' | 'excluded' | 'needs-action';
export interface PlanItem { id: string; reach: Reach; reason: string }
export interface PlanResult {
  items: PlanItem[];
  /** Mínimo de partidas completas necesarias para cubrir todos los logros aplicables (heurística explicada). */
  runsNeeded: number;
  notes: string[];
}

/**
 * Evalúa qué logros siguen alcanzables con una configuración y cuántas partidas harían falta.
 * Basado SOLO en restricciones verificadas del catálogo: dificultad, Vita-Cámaras, Little Sisters, solo-llave.
 * Dificultades mutuamente excluyentes ⇒ partidas separadas (el parche del 10-dic-2026 impide subir a Survivor al final).
 */
export function evaluatePlan(achievements: readonly Achievement[], cfg: GameConfig): PlanResult {
  const applicable = achievements.filter((a) => a.editions.includes(cfg.edition));
  const items: PlanItem[] = applicable.map((a) => {
    for (const r of a.restrictions) {
      if (r.kind === 'difficulty' && r.value) {
        if (!difficultyAtLeast(cfg.difficulty, r.value) && r.value !== 'survivor') {
          return { id: a.id, reach: 'excluded', reason: `Requiere dificultad ${r.value}; elegiste ${cfg.difficulty}.` };
        }
        if (r.value === 'survivor' && cfg.difficulty !== 'survivor') {
          return { id: a.id, reach: 'needs-action', reason: 'Requiere Survivor: no cabe en una partida en Hard (verificado: no se puede subir al final).' };
        }
        if (cfg.difficulty !== r.value && r.value === 'hard') {
          return { id: a.id, reach: 'excluded', reason: cfg.difficulty === 'survivor'
            ? 'Pide Hard. NO VERIFICADO: no se sabe si completarlo en Survivor también lo otorga; hasta confirmarlo, cuenta como partida aparte en Hard.'
            : 'Brass Balls pide Hard; tu partida usa otra dificultad.' };
        }
      }
      if (r.kind === 'vita' && !cfg.disableVitaChambers) return { id: a.id, reach: 'needs-action', reason: 'Desactiva las Vita-Cámaras para esta partida.' };
      if (r.kind === 'loadout' && r.value === 'wrench-only' && !cfg.wrenchOnly) return { id: a.id, reach: 'needs-action', reason: 'Activa la restricción «solo llave, plásmidos y torretas hackeadas».' };
      if (r.kind === 'little-sister' && r.value === 'rescue' && cfg.littleSisters === 'harvest') return { id: a.id, reach: 'excluded', reason: 'Cosechar Little Sisters lo invalida.' };
    }
    return { id: a.id, reach: 'reachable', reason: 'Alcanzable con esta configuración.' };
  });

  const needs = (v: string) => applicable.some((a) => a.restrictions.some((r) => r.kind === 'difficulty' && r.value === v));
  const runsNeeded = needs('hard') && needs('survivor') ? 2 : 1;
  const notes = [
    'Hard y Survivor son partidas distintas: Brass Balls pide Hard sin Vita-Cámaras; I Chose the Impossible y A Man Chooses piden Survivor.',
    'NO VERIFICADO: si completar Survivor sin Vita-Cámaras también otorga Brass Balls bastaría una sola partida.',
    'Los Challenge Rooms se juegan aparte y no cuentan como partida de campaña.',
  ];
  return { items, runsNeeded, notes };
}

export const PROFILES: Record<string, Partial<GameConfig> & { label: string; description: string }> = {
  'max-efficiency': { label: 'Máxima eficiencia (100 %)', description: 'Hard, sin Vita-Cámaras, solo llave + plásmidos + torretas hackeadas, rescatar a todas las Little Sisters. Segunda partida en Survivor.', difficulty: 'hard', disableVitaChambers: true, wrenchOnly: true, littleSisters: 'rescue', goal: 'max-efficiency' },
  completionist: { label: 'Completismo sin restricciones extremas', description: 'Dificultad media, todas las armas, coleccionables al 100 %.', difficulty: 'medium', disableVitaChambers: false, wrenchOnly: false, littleSisters: 'rescue', goal: 'completionist' },
  story: { label: 'Centrada en la historia', description: 'Dificultad fácil, sin presión de logros, máxima protección anti-spoilers.', difficulty: 'easy', disableVitaChambers: false, wrenchOnly: false, littleSisters: 'mixed', goal: 'story', spoilers: 'discovery' },
  custom: { label: 'Personalizada', description: 'Configura cada opción.', goal: 'custom' },
};
