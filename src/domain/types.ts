/** Entidades tipadas del dominio. Los datos viven en src/data/*.json; el progreso del jugador, en IndexedDB. */

export type EditionId = 'original' | 'remastered' | 'legacy';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'survivor';
export type SpoilerMode = 'discovery' | 'completionist' | 'unrestricted';
export type Certainty = 'exact' | 'approximate' | 'interval' | 'relative' | 'unknown';
export type Verification = 'verified' | 'probable' | 'unverified';

export interface Source {
  id: string;
  title: string;
  url: string;
  kind: 'official' | 'steam' | 'wiki' | 'guide' | 'community';
  accessed: string; // ISO date
}

/** Referencia a fuentes con nivel de verificación. */
export interface Sourced {
  sources: string[]; // Source ids
  verification: Verification;
  note?: string;
}

export interface Act {
  id: string;
  order: number;
  title: string;
  /** Fase narrativa mínima requerida para mostrar el título en modo descubrimiento. */
  revealPhase: number;
}

export interface Level {
  id: string;
  actId: string;
  order: number;
  nameEs: string;
  nameEn: string;
  /** Después de salir, ¿se puede volver? */
  returnable: 'yes' | 'partial' | 'no';
  noReturnNote?: string;
  subzones: Subzone[];
}

export interface Subzone {
  id: string;
  nameEs: string;
  nameEn: string;
}

export type ObjectiveKind = 'main' | 'side' | 'warning' | 'decision';

export interface Objective {
  id: string;
  levelId: string;
  order: number;
  kind: ObjectiveKind;
  title: string;
  detail: string;
  /** Fase narrativa (índice global ordenado) a partir de la cual existe para el jugador. */
  phase: number;
  /** Fuentes narrativas desbloqueadas al completarlo. */
  reveals: RevealLink[];
  relatedAchievements: string[];
  noReturn?: boolean;
}

export type CollectibleCategory =
  | 'audio-diary'
  | 'plasmid'
  | 'tonic-physical'
  | 'tonic-engineering'
  | 'tonic-combat'
  | 'weapon-upgrade'
  | 'little-sister'
  | 'research-photo'
  | 'craftable'
  | 'secret'
  | 'other';

export interface HintTiers {
  zone: string; // 1. zona general
  hint: string; // 2. pista orientativa
  exact: string; // 3. ubicación exacta
  visual?: { src: string; alt: string; sourceId: string }; // 4. imagen
}

export interface Collectible extends Sourced {
  id: string;
  category: CollectibleCategory;
  nameEs: string;
  nameEn: string;
  levelId: string;
  subzoneId?: string;
  phase: number;
  method: string;
  prerequisites: string[];
  missable: boolean;
  missableNote?: string;
  recoverable: boolean;
  editions: EditionId[];
  hints: HintTiers;
  achievements: string[];
  /** Solo diarios. */
  diary?: DiaryInfo;
  /** Qué revela al marcarlo como obtenido (diarios: al escucharlo). */
  reveals: RevealLink[];
  /** Orden dentro del nivel según la guía. */
  order?: number;
  /** Diario cuyo resumen propio todavía no está redactado. */
  summaryPending?: boolean;
  /** Tónico obtenido como recompensa de investigación fotográfica (sin nivel fijo). */
  researchReward?: boolean;
}

export interface DiaryInfo {
  authorId: string;
  contextNote: string;
  summary: string; // resumen propio, nunca transcripción
  relatedDiaries: string[];
  characters: string[];
  /** Interpretación visible al descubrirlo. */
  interpretationAtDiscovery: string;
}

export interface RevealLink {
  eventId: string;
  /** Qué nivel de conocimiento aporta esta fuente por sí sola. */
  level: KnowledgeLevel;
  /** Texto específico de lo que aporta esta fuente (lo que el jugador sabe). */
  text: string;
}

export type KnowledgeLevel =
  | 'unknown'
  | 'partial'
  | 'interpreted'
  | 'expanded'
  | 'reinterpreted'
  | 'confirmed'
  | 'understood';

export const KNOWLEDGE_ORDER: readonly KnowledgeLevel[] = [
  'unknown', 'partial', 'interpreted', 'expanded', 'reinterpreted', 'confirmed', 'understood',
] as const;

export interface HistoricalEvent extends Sourced {
  id: string;
  /** Título neutro, seguro al descubrir el evento. */
  title: string;
  /** Título completo (con spoilers): solo al comprender el evento o en modo sin restricciones. */
  fullTitle?: string;
  /** Material de fuera de BioShock 1 / sin fuente en el juego: solo en modo sin restricciones. */
  offGame?: boolean;
  date: { certainty: Certainty; from?: string; to?: string; display: string };
  /** Orden relativo global (para eventos sin fecha exacta). Menor = más antiguo. */
  chronoOrder: number;
  place?: string;
  characters: string[];
  /** Spoiler: fase mínima del juego en que es seguro nombrar este evento. */
  safePhase: number;
  /** Texto base según el conocimiento. */
  baseSummary: string;
  /** Fuentes que se necesitan para comprenderlo del todo. */
  requiredSources: string[];
  interpretations: Interpretation[];
}

export interface Interpretation {
  id: string;
  /** La interpretación está activa si al menos una de estas condiciones está cumplida. */
  requiresAny: string[]; // ids de fuentes (acciones completadas)
  /** Si se define, sustituye a otra anterior: muestra qué cambió. */
  supersedes?: string;
  title: string;
  text: string;
  whatChanged?: string;
}

export interface Character extends Sourced {
  id: string;
  nameEs: string;
  nameEn: string;
  safePhase: number;
  /** Fases de la ficha: cada bloque aparece cuando se cumple alguna de sus fuentes. */
  facts: { id: string; text: string; requiresAny: string[]; spoiler?: boolean }[];
}

export interface Relation {
  id: string;
  from: string;
  to: string;
  label: string;
  requiresAny: string[];
  safePhase: number;
}

export type AchievementCategory =
  | 'story' | 'cumulative' | 'collection' | 'difficulty' | 'combat'
  | 'research' | 'secret' | 'decision' | 'restriction' | 'edition-exclusive';

export type AchievementState =
  | 'locked' | 'in-progress' | 'requirements-met' | 'confirmed' | 'at-risk' | 'compromised' | 'not-applicable';

export interface Achievement extends Sourced {
  id: string;
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  descriptionEn: string;
  category: AchievementCategory;
  editions: EditionId[];
  iconLocked?: string;
  iconUnlocked?: string;
  howTo: string;
  requirements: Requirement[];
  restrictions: Restriction[];
  incompatibleWith: string[];
  missable: boolean;
  bestMoment: string;
  spoilerLevel: 0 | 1 | 2; // 0 seguro, 1 nombre/pista oculto en descubrimiento, 2 oculto totalmente
  globalPercent?: number;
}

export type Requirement =
  | { type: 'count'; collectibleCategory: CollectibleCategory | CollectibleCategory[]; target: number; label: string }
  | { type: 'all'; ids: string[]; label: string }
  | { type: 'action'; id: string; label: string }
  | { type: 'manual'; label: string };

export interface Restriction {
  id: string;
  label: string;
  /** Cuando el jugador la incumple, el logro queda comprometido (o 'at-risk'). */
  kind: 'difficulty' | 'loadout' | 'vita' | 'little-sister' | 'other';
  value?: string;
}

export interface GameConfig {
  edition: EditionId;
  difficulty: Difficulty;
  goal: 'max-efficiency' | 'completionist' | 'story' | 'custom';
  disableVitaChambers: boolean;
  wrenchOnly: boolean;
  noPlasmids: boolean;
  littleSisters: 'rescue' | 'harvest' | 'mixed';
  spoilers: SpoilerMode;
  startedFresh: boolean;
  /** Alertas de puntos sin retorno (contienen spoilers). Ausente = desactivadas. */
  alerts?: boolean;
}

export type ActionKind = 'objective' | 'collectible' | 'diary-heard' | 'photo' | 'achievement-confirmed' | 'phase' | 'violation' | 'habit' | 'checkpoint';

export interface LogEntry {
  seq: number;
  at: number; // epoch ms
  kind: ActionKind;
  targetId: string;
  op: 'set' | 'unset';
}

export interface Save {
  id: string;
  name: string;
  schemaVersion: number;
  createdAt: number;
  updatedAt: number;
  config: GameConfig;
  log: LogEntry[];
  /** Cursor de deshacer/rehacer: entradas [0, cursor) están vigentes. */
  cursor: number;
  currentLevelId: string | null;
  /** Fecha por logro confirmado. */
  achievementDates: Record<string, number>;
  /** Nivel de pista revelado (0-4) por coleccionable. */
  hints?: Record<string, number>;
  /** Ayuda plegada (true) o abierta (false) a mano. Sin entrada: plegada solo si ya está obtenido. */
  collapsed?: Record<string, boolean>;
}
