import type { Verification } from '../domain/types';
import { tr } from '../i18n';

/** Dentro de cada nivel van en orden de recorrido: superar uno implica haber superado los anteriores. */
/** Punto sin retorno DENTRO de un nivel. Solo se agregan los que tienen respaldo: no inventar. */
export interface Checkpoint {
  id: string;
  levelId: string;
  /** Acción tras la cual ya no se puede volver; se lee como «STOP antes de …». */
  before: string;
  /** Objetivo de la guía que ya queda al otro lado: el aviso va justo antes y marcarlo pide confirmación. */
  beforeObjective: string;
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
    beforeObjective: 'obj-P01-welcome-4',
    levelId: 'welcome-to-rapture',
    get before() { return tr('bajar las escaleras del Kashmir Restaurant hacia el teatro', 'going down the Kashmir Restaurant stairs to the theater'); },
    itemIds: ['newspaper-rapture-seeks-residents', 'journal-winston-hoffner', 'diary-new-year-s-eve-alone', 'diary-hole-in-bathroom-wall'],
    where: {
      get 'diary-new-year-s-eve-alone'() { return tr('Planta baja del Kashmir Restaurant, en una mesa de la zona inundada, junto a la estatua.', 'Ground floor of the Kashmir Restaurant, on a table in the flooded area, next to the statue.'); },
      get 'diary-hole-in-bathroom-wall'() { return tr('Planta alta del restaurante, baño de damas («Dames»), sobre un montón de escombros al fondo.', 'Upper floor of the restaurant, women’s restroom (“Dames”), on a pile of rubble at the back.'); },
    },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    get note() { return tr('El corte en las escaleras sale del reporte de un jugador; las guías solo dicen que se pierde al dejar el restaurante. Recoge todo antes de bajar.', 'The cut-off at the stairs comes from one player report; guides only say it is lost once you leave the restaurant. Pick up everything before going down.'); },
  },
  {
    id: 'rcc-vent',
    beforeObjective: 'obj-P09-rcc-2',
    levelId: 'rapture-central-control',
    get before() { return tr('meterte por el conducto de ventilación', 'crawling into the ventilation shaft'); },
    itemIds: ['diary-the-vita-chamber'],
    where: { get 'diary-the-vita-chamber'() { return tr('En la sala de control, a la izquierda, en una mesa junto a la Vita-Cámara.', 'In the control room, on the left, on a table next to the Vita-Chamber.'); } },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    get note() { return tr('Las guías no coinciden del todo en dónde está esta entrada de diario: recógela en cuanto la veas.', 'Guides do not fully agree on where this diary is: pick it up as soon as you see it.'); },
  },
  {
    id: 'rcc-office',
    beforeObjective: 'obj-P09-rcc-3',
    levelId: 'rapture-central-control',
    get before() { return tr('enfrentarte a Ryan', 'confronting Ryan'); },
    itemIds: ['diary-mind-control-test', 'diary-baby-status'],
    where: {
      get 'diary-mind-control-test'() { return tr('Tras salir del conducto y dejarte caer, en una mesa bajo el mural de Ryan.', 'After leaving the vent and dropping down, on a table under Ryan’s mural.'); },
      get 'diary-baby-status'() { return tr('En la misma mesa que el anterior, antes de enfrentarte a Ryan.', 'On the same table as the previous one, before confronting Ryan.'); },
    },
    sources: ['S-PST-DIARIES', 'S-BRW-BEGINNER'],
    verification: 'probable',
    get note() { return tr('Recoge ambos en la sala del tablón, antes de ir a por Ryan.', 'Pick up both in the room with the bulletin board, before going after Ryan.'); },
  },
];
