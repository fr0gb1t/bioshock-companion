/**
 * Rutinas: tareas repetitivas que conviene ir cumpliendo durante TODA la partida para ciertos logros
 * (hackeos, fotos de investigación…). Los textos salen de las descripciones oficiales de los logros del catálogo;
 * `achievementIds` se valida contra el catálogo en las pruebas.
 */
export type HabitTracker =
  | { type: 'counter'; target: number; unit: string }
  | { type: 'steps'; steps: readonly { id: string; label: string }[] }
  /** Un paso por cada coleccionable de la categoría (marca propia, distinta de «obtenido»). */
  | { type: 'per-collectible'; category: string; stepLabel: string }
  /** Solo lectura: se deriva de los coleccionables de la categoría que ya marcaste en el archivo. */
  | { type: 'derived'; category: string; unit: string };

export interface Habit {
  id: string;
  title: string;
  /** Qué hacer de forma constante, en una frase. */
  reminder: string;
  achievementIds: readonly string[];
  tracker: HabitTracker;
}

export const HABITS: readonly Habit[] = [
  { id: 'hacks-total', title: 'Hackeos exitosos', reminder: 'Hackea todo lo que puedas: cajas fuertes, máquinas, cámaras, torretas y robots. Anota cada hackeo exitoso.', achievementIds: ['ACHIEVEMENT_124'], tracker: { type: 'counter', target: 50, unit: 'hackeos' } },
  { id: 'hack-types', title: 'Un hackeo de cada tipo', reminder: 'Hackea al menos una vez cada tipo de objetivo.', achievementIds: ['ACHIEVEMENT_118', 'ACHIEVEMENT_119', 'ACHIEVEMENT_120', 'ACHIEVEMENT_121', 'ACHIEVEMENT_122', 'ACHIEVEMENT_123'], tracker: { type: 'steps', steps: [
    { id: 'bot', label: 'Robot de seguridad' }, { id: 'camera', label: 'Cámara de seguridad' }, { id: 'turret', label: 'Torreta' }, { id: 'vending', label: 'Máquina expendedora' }, { id: 'safe', label: 'Caja fuerte' },
  ] } },
  { id: 'photo-groups', title: 'Fotos de investigación: un sujeto tras otro', reminder: 'Saca fotos con la cámara de investigación cada vez que aparezca un enemigo nuevo. Marca el sujeto en el archivo cuando lo investigues.', achievementIds: ['ACHIEVEMENT_117', 'ACHIEVEMENT_114', 'ACHIEVEMENT_115'], tracker: { type: 'derived', category: 'research-photo', unit: 'sujetos investigados' } },
  { id: 'photo-top', title: 'Foto de máximo grado por sujeto', reminder: 'No te conformes con la primera foto: busca la calificación más alta en cada sujeto.', achievementIds: ['ACHIEVEMENT_116', 'ACHIEVEMENT_1116'], tracker: { type: 'per-collectible', category: 'research-photo', stepLabel: 'foto de máximo grado' } },
  { id: 'ammo', title: 'Inventar munición', reminder: 'Usa las estaciones de invención para crear todos los tipos de munición posibles.', achievementIds: ['ACHIEVEMENT_129'], tracker: { type: 'steps', steps: [{ id: 'all', label: 'Inventé todos los tipos posibles' }] } },
  { id: 'weapons', title: 'Mejorar las armas', reminder: 'Usa las estaciones Power to the People cada vez que tengas dinero y mejora un arma hasta completarla.', achievementIds: ['ACHIEVEMENT_97', 'ACHIEVEMENT_103'], tracker: { type: 'derived', category: 'weapon-upgrade', unit: 'mejoras' } },
  { id: 'little-sisters', title: 'Little Sisters', reminder: 'Rescata o cosecha a todas las Little Sisters; no te saltes ninguna Big Daddy.', achievementIds: ['ACHIEVEMENT_134'], tracker: { type: 'derived', category: 'little-sister', unit: 'Little Sisters' } },
];

/** Clave de registro de un tick de contador o de paso. */
export const counterTick = (habitId: string, n: number): string => `${habitId}#${n}`;
export const stepTick = (habitId: string, stepId: string): string => `${habitId}:${stepId}`;
