import type { Achievement, Difficulty, EditionId, GameConfig } from '../domain/types';
import { tr } from '../i18n';
import { difficultyLabel } from '../i18n/labels';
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
    let viaSurvivor = false;
    for (const r of a.restrictions) {
      if (r.kind === 'difficulty' && r.value) {
        // Guías de la comunidad: terminar en Survivor también otorga el logro que pide Hard.
        if (r.value === 'hard' && cfg.difficulty === 'survivor') { viaSurvivor = true; continue; }
        if (!difficultyAtLeast(cfg.difficulty, r.value) && r.value !== 'survivor') {
          return { id: a.id, reach: 'excluded', reason: tr(`Requiere dificultad ${difficultyLabel(r.value as Difficulty)}; elegiste ${difficultyLabel(cfg.difficulty)}.`, `Requires ${difficultyLabel(r.value as Difficulty)} difficulty; you chose ${difficultyLabel(cfg.difficulty)}.`) };
        }
        if (r.value === 'survivor' && cfg.difficulty !== 'survivor') {
          return { id: a.id, reach: 'needs-action', reason: tr('Requiere Superviviente: no cabe en una partida en Difícil (verificado: no se puede subir al final).', 'Requires Survivor: it does not fit in a Hard playthrough (verified: you cannot raise it at the end).') };
        }
      }
      if (r.kind === 'vita' && !cfg.disableVitaChambers) return { id: a.id, reach: 'needs-action', reason: tr('Desactiva las Vita-Cámaras para esta partida.', 'Disable Vita-Chambers for this playthrough.') };
      if (r.kind === 'loadout' && r.value === 'wrench-only' && !cfg.wrenchOnly) return { id: a.id, reach: 'needs-action', reason: tr('Activa la restricción «solo llave, plásmidos y torretas pirateadas».', 'Turn on the “wrench, plasmids and hacked turrets only” restriction.') };
      if (r.kind === 'little-sister' && r.value === 'rescue' && cfg.littleSisters === 'harvest') return { id: a.id, reach: 'excluded', reason: tr('Cosechar Little Sisters lo invalida.', 'Harvesting Little Sisters voids it.') };
    }
    return { id: a.id, reach: 'reachable', reason: viaSurvivor
      ? tr('Según guías de la comunidad, terminar en Superviviente también lo otorga: no cambies la dificultad desde el inicio.', 'According to community guides, finishing on Survivor also grants it: never change the difficulty from the start.')
      : tr('Alcanzable con esta configuración.', 'Reachable with this setup.') };
  });

  // Una partida en Survivor cubre también los logros de Hard; solo hace falta otra si la elegida no es Survivor.
  const needsSurvivor = applicable.some((a) => a.restrictions.some((r) => r.kind === 'difficulty' && r.value === 'survivor'));
  const runsNeeded = needsSurvivor && cfg.difficulty !== 'survivor' ? 2 : 1;
  const notes = [
    tr('Ímpetu (Brass Balls) pide Difícil sin Vita-Cámaras; según guías de la comunidad también se obtiene al terminar en Superviviente sin Vita-Cámaras, sin cambiar la dificultad desde el inicio.', 'Brass Balls asks for Hard without Vita-Chambers; according to community guides it also unlocks by finishing on Survivor without Vita-Chambers, never changing the difficulty from the start.'),
    tr('Elegí lo Imposible y El Hombre Elige piden Superviviente.', 'I Chose the Impossible and A Man Chooses ask for Survivor.'),
    tr('Los Challenge Rooms se juegan aparte y no cuentan como partida de campaña.', 'Challenge Rooms are played separately and do not count as a campaign playthrough.'),
  ];
  return { items, runsNeeded, notes };
}

export const PROFILES: Record<string, Partial<GameConfig> & { label: string; description: string }> = {
  'max-efficiency': {
    get label() { return tr('Máxima eficiencia (100 %)', 'Maximum efficiency (100%)'); },
    get description() { return tr('Superviviente (Difícil en la edición original), sin Vita-Cámaras, solo llave + plásmidos + torretas pirateadas, rescatar a todas las Little Sisters.', 'Survivor (Hard in the original edition), no Vita-Chambers, wrench + plasmids + hacked turrets only, rescue every Little Sister.'); },
    difficulty: 'survivor', disableVitaChambers: true, wrenchOnly: true, littleSisters: 'rescue', goal: 'max-efficiency',
  },
  completionist: {
    get label() { return tr('Completismo sin restricciones extremas', 'Completionist without extreme restrictions'); },
    get description() { return tr('Dificultad media, todas las armas, coleccionables al 100 %.', 'Medium difficulty, all weapons, 100% of collectibles.'); },
    difficulty: 'medium', disableVitaChambers: false, wrenchOnly: false, littleSisters: 'rescue', goal: 'completionist',
  },
  story: {
    get label() { return tr('Centrada en la historia', 'Story focused'); },
    get description() { return tr('Dificultad fácil, sin presión de logros, máxima protección anti-spoilers.', 'Easy difficulty, no achievement pressure, maximum spoiler protection.'); },
    difficulty: 'easy', disableVitaChambers: false, wrenchOnly: false, littleSisters: 'mixed', goal: 'story', spoilers: 'discovery',
  },
  custom: {
    get label() { return tr('Personalizada', 'Custom'); },
    get description() { return tr('Configura cada opción.', 'Set every option yourself.'); },
    goal: 'custom',
  },
};

/** Opciones que aplica un perfil en una edición concreta: Survivor no existe en la original de 2007. */
export function profileConfig(id: string, edition: EditionId): Partial<GameConfig> {
  const { label: _label, description: _description, ...rest } = PROFILES[id]!;
  return rest.difficulty === 'survivor' && edition === 'original' ? { ...rest, difficulty: 'hard' } : rest;
}
