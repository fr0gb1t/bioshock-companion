// Textos neutros (sin spoilers) y hechos con puerta de fase. Fuente: criterio editorial sobre research/03-historia.json.
// `title` = lo que se muestra al descubrir; `fullTitle` = título completo (spoiler), visible al comprender o en modo sin restricciones.
export const SAFE_EVENT_TITLE = {
  'EV-jasmine-embarazo': 'Un embarazo oculto en el círculo de Ryan',
  'EV-jack-creacion': 'Un proyecto genético secreto',
  'EV-jack-superficie': 'Una salida clandestina a la superficie',
  'EV-jasmine-asesinato': 'La muerte de Jasmine Jolene',
  'EV-fontaine-redada': 'Redada contra Fontaine',
  'EV-nochevieja-1958': 'Nochevieja de 1958: ataque en el restaurante Kashmir. Empieza la guerra civil',
  'EV-diane-con-atlas': 'Diane McClintock tras el ataque de Nochevieja',
  'EV-1960-avion': 'El avión de Jack cae en el Atlántico',
  'EV-1960-submarino': 'Destrucción del submarino de la familia de Atlas',
  'EV-1960-ryan-muerte': 'Muerte de Andrew Ryan',
  'EV-1960-code-yellow': 'El ataque «Code Yellow»',
  'EV-epilogo-bueno': 'Un final: la elección de Jack ante las Little Sisters (rescate)',
  'EV-epilogo-malo': 'Un final: la elección de Jack ante las Little Sisters (cosecha)',
};
/** Eventos sin fuente narrativa: se descubren con el hito de fase indicado, o son material de fuera del juego. */
export const EXTRA_REVEAL = {
  'EV-1960-steinman': { phase: 'P02-medical', level: 'confirmed' },
  'EV-1960-big-daddy': { phase: 'P14-lair', level: 'confirmed' },
  'EV-1960-fontaine-muerte': { phase: 'P14-lair', level: 'confirmed' },
};
export const OFF_GAME_EVENTS = new Set(['EV-ryan-nacimiento', 'EV-ryan-huida', 'EV-rapture-completada', 'EV-fontaine-base-pobres']);

export const SAFE_ROLE = {
  'CH-jack': 'Protagonista. Sobrevive a un accidente de avión y llega a Rapture.',
  'CH-atlas': 'Líder rebelde que guía a Jack por radio.',
  'CH-fontaine': 'Estafador, contrabandista y dueño de Fontaine Futuristics.',
  'CH-moira-patrick': 'Esposa e hijo de Atlas.',
  'CH-tenenbaum': 'Genetista; descubrió el ADAM; protege a las Little Sisters.',
  'CH-suchong': 'Científico: plásmidos y vínculo Big Daddy–Little Sister.',
  'CH-diane': 'Novia de Ryan, herida en Nochevieja.',
  'CH-jasmine': 'Bailarina de Fort Frolic, amante de Ryan.',
  'CH-masha': 'Niña convertida en Little Sister.',
};
/** Hechos que solo aparecen al alcanzar la fase indicada (hito de fase completado). */
export const SPOILER_FACTS = {
  'CH-jack': [['P09-rcc', 'Es hijo de Ryan y Jasmine Jolene, y un agente condicionado por Fontaine.']],
  'CH-ryan': [['P09-rcc', 'Es el padre de Jack.']],
  'CH-atlas': [['P09-rcc', 'Es en realidad Frank Fontaine.']],
  'CH-fontaine': [['P09-rcc', 'Sigue vivo y se ocultaba tras la identidad de Atlas.']],
  'CH-moira-patrick': [['P09-rcc', 'La familia de Atlas era una invención.']],
  'CH-tenenbaum': [['P09-rcc', 'Participó en la creación y el condicionamiento de Jack.']],
  'CH-suchong': [['P09-rcc', 'Participó en el condicionamiento de Jack.']],
  'CH-diane': [['P11-apollo', 'Después se unió a Atlas.']],
  'CH-jasmine': [['P09-rcc', 'Es la madre biológica de Jack.']],
};
export const NEUTRAL_REVEAL_TEXT = 'Nueva información sobre este hecho.';

/** Títulos neutros de escenas/radio cuyo título de investigación contiene un giro. */
export const SAFE_SCENE_TITLE = {
  'NS-R-atlas-guia': 'Atlas guía a Jack por radio',
};
