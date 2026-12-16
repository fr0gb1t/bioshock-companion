import { tr } from '../i18n';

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

const step = (id: string, es: string, en: string) => ({ id, get label() { return tr(es, en); } });

export interface Habit {
  id: string;
  title: string;
  /** Qué hacer de forma constante, en una frase. */
  reminder: string;
  achievementIds: readonly string[];
  tracker: HabitTracker;
}

/** Los textos son getters: se leen en el idioma activo, no al cargar el módulo. */
export const HABITS: readonly Habit[] = [
  { id: 'hacks-total', get title() { return tr('Pirateos con éxito', 'Successful hacks'); }, get reminder() { return tr('Piratea todo lo que puedas: cajas fuertes, máquinas, cámaras, torretas y robots. Anota cada pirateo con éxito.', 'Hack everything you can: safes, machines, cameras, turrets and bots. Log every successful hack.'); }, achievementIds: ['ACHIEVEMENT_124'], tracker: { type: 'counter', target: 50, get unit() { return tr('pirateos', 'hacks'); } } },
  { id: 'hack-types', get title() { return tr('Un pirateo de cada tipo', 'One hack of each type'); }, get reminder() { return tr('Piratea al menos una vez cada tipo de objetivo.', 'Hack each type of target at least once.'); }, achievementIds: ['ACHIEVEMENT_118', 'ACHIEVEMENT_119', 'ACHIEVEMENT_120', 'ACHIEVEMENT_121', 'ACHIEVEMENT_122', 'ACHIEVEMENT_123'], tracker: { type: 'steps', steps: [
    step('bot', 'Robot de seguridad', 'Security bot'), step('camera', 'Cámara de seguridad', 'Security camera'), step('turret', 'Torreta', 'Turret'), step('vending', 'Máquina expendedora', 'Vending machine'), step('safe', 'Caja fuerte', 'Safe'),
  ] } },
  { id: 'photo-groups', get title() { return tr('Fotos de investigación: un sujeto tras otro', 'Research photos: one subject after another'); }, get reminder() { return tr('Saca fotos con la cámara de investigación cada vez que aparezca un enemigo nuevo. Marca el sujeto en el archivo cuando lo investigues.', 'Take pictures with the research camera whenever a new enemy appears. Mark the subject in the archive once you research it.'); }, achievementIds: ['ACHIEVEMENT_117', 'ACHIEVEMENT_114', 'ACHIEVEMENT_115'], tracker: { type: 'derived', category: 'research-photo', get unit() { return tr('sujetos investigados', 'subjects researched'); } } },
  { id: 'photo-top', get title() { return tr('Foto de máximo grado por sujeto', 'Top-grade photo of each subject'); }, get reminder() { return tr('No te conformes con la primera foto: busca la calificación más alta en cada sujeto.', 'Do not settle for the first photo: go for the highest grade on every subject.'); }, achievementIds: ['ACHIEVEMENT_116', 'ACHIEVEMENT_1116'], tracker: { type: 'per-collectible', category: 'research-photo', get stepLabel() { return tr('foto de máximo grado', 'top-grade photo'); } } },
  { id: 'ammo', get title() { return tr('Inventar munición', 'Invent ammo'); }, get reminder() { return tr('Usa las estaciones de invención para crear todos los tipos de munición posibles.', 'Use the U-Invent stations to craft every ammo type you can.'); }, achievementIds: ['ACHIEVEMENT_129'], tracker: { type: 'steps', steps: [step('all', 'Inventé todos los tipos posibles', 'Invented every possible type')] } },
  { id: 'weapons', get title() { return tr('Mejorar las armas', 'Upgrade your weapons'); }, get reminder() { return tr('Usa las estaciones Poder para el pueblo cada vez que tengas dinero y mejora un arma hasta completarla.', 'Use the Power to the People stations whenever you can and fully upgrade a weapon.'); }, achievementIds: ['ACHIEVEMENT_97', 'ACHIEVEMENT_103'], tracker: { type: 'derived', category: 'weapon-upgrade', get unit() { return tr('mejoras', 'upgrades'); } } },
  { id: 'little-sisters', title: 'Little Sisters', get reminder() { return tr('Rescata o cosecha a todas las Little Sisters; no te saltes ninguna Big Daddy.', 'Rescue or harvest every Little Sister; do not skip any Big Daddy.'); }, achievementIds: ['ACHIEVEMENT_134'], tracker: { type: 'derived', category: 'little-sister', unit: 'Little Sisters' } },
];

/** Clave de registro de un tick de contador o de paso. */
export const counterTick = (habitId: string, n: number): string => `${habitId}#${n}`;
export const stepTick = (habitId: string, stepId: string): string => `${habitId}:${stepId}`;
