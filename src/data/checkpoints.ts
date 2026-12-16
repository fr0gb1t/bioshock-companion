import type { Verification } from '../domain/types';

/** Dentro de cada nivel van en orden de recorrido: superar uno implica haber superado los anteriores. */
/** Punto sin retorno DENTRO de un nivel. Solo se agregan los que tienen respaldo: no inventar. */
export interface Checkpoint {
  id: string;
  levelId: string;
  /** Acción tras la cual ya no se puede volver; se lee como «STOP antes de …». */
  before: string;
  itemIds: readonly string[];
  /** Ubicación en español cuando la del catálogo está en inglés. */
  where?: Readonly<Record<string, string>>;
  sources: readonly string[];
  verification: Verification;
  note: string;
}

export const CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'kashmir-stairs',
    levelId: 'welcome-to-rapture',
    before: 'bajar las escaleras del Kashmir Restaurant hacia el teatro',
    itemIds: ['newspaper-rapture-seeks-residents', 'journal-winston-hoffner', 'diary-new-year-s-eve-alone', 'diary-hole-in-bathroom-wall'],
    where: {
      'diary-new-year-s-eve-alone': 'Planta baja del Kashmir Restaurant, en una mesa de la zona inundada, junto a la estatua.',
      'diary-hole-in-bathroom-wall': 'Planta alta del restaurante, baño de damas («Dames»), sobre un montón de escombros al fondo.',
    },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    note: 'El corte en las escaleras sale del reporte de un jugador; las guías solo dicen que se pierde al dejar el restaurante. Recoge todo antes de bajar.',
  },
  {
    id: 'rcc-vent',
    levelId: 'rapture-central-control',
    before: 'meterte por el conducto de ventilación',
    itemIds: ['diary-the-vita-chamber'],
    where: { 'diary-the-vita-chamber': 'En la sala de control, a la izquierda, en una mesa junto a la Vita-Chamber.' },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    note: 'Las guías no coinciden del todo en dónde está este diario: recógelo en cuanto lo veas.',
  },
  {
    id: 'rcc-office',
    levelId: 'rapture-central-control',
    before: 'entrar en la oficina de Ryan',
    itemIds: ['diary-mind-control-test', 'diary-baby-status'],
    where: {
      'diary-mind-control-test': 'Tras salir del conducto y dejarte caer, en una mesa bajo el mural de Ryan.',
      'diary-baby-status': 'En la misma mesa que el anterior, antes de enfrentarte a Ryan.',
    },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    note: 'Al entrar, la puerta se cierra detrás de ti.',
  },
];
