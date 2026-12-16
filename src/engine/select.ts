import type {
  Achievement, Character, Collectible, GameConfig, HistoricalEvent, Relation, SpoilerMode,
} from '../domain/types';
import { KNOWLEDGE_ORDER } from '../domain/types';
import { tr } from '../i18n';
import { difficultyLabel } from '../i18n/labels';
import type { EventKnowledge } from './derive';

/** Toda la lógica de visibilidad vive aquí, nunca dispersa por los componentes. */
export interface ViewCtx {
  mode: SpoilerMode;
  /** Fase efectiva: máximo entre hitos completados y el nivel que el jugador declara. */
  phase: number;
  done: ReadonlySet<string>;
  knowledge: ReadonlyMap<string, EventKnowledge>;
}

const rank = (k: EventKnowledge | undefined) => (k ? KNOWLEDGE_ORDER.indexOf(k.level) : 0);

export function eventTitle(e: HistoricalEvent, ctx: ViewCtx): string {
  const k = ctx.knowledge.get(e.id);
  const showFull = ctx.mode === 'unrestricted' || (k && (k.complete || rank(k) >= KNOWLEDGE_ORDER.indexOf('reinterpreted')));
  return showFull && e.fullTitle ? e.fullTitle : e.title;
}

export function visibleEvents(events: readonly HistoricalEvent[], ctx: ViewCtx): HistoricalEvent[] {
  if (ctx.mode === 'unrestricted') return [...events];
  return events.filter((e) => ctx.knowledge.has(e.id));
}

export function visibleCharacters(chars: readonly Character[], ctx: ViewCtx): Character[] {
  if (ctx.mode === 'unrestricted') return [...chars];
  return chars.filter((c) => c.facts.some((f) => !f.spoiler && f.requiresAny.some((k) => ctx.done.has(k))));
}

export function visibleFacts(c: Character, ctx: ViewCtx) {
  return c.facts.filter((f) => ctx.mode === 'unrestricted' || f.requiresAny.some((k) => ctx.done.has(k)));
}

export function visibleRelations(rels: readonly Relation[], chars: ReadonlySet<string>, ctx: ViewCtx): Relation[] {
  return rels.filter((r) => chars.has(r.from) && chars.has(r.to)
    && (ctx.mode === 'unrestricted' || r.requiresAny.some((k) => ctx.done.has(k))));
}

/** ¿Se puede mostrar el nombre real del logro? */
export function achievementRevealed(a: Achievement, ctx: ViewCtx, confirmed: boolean): boolean {
  if (ctx.mode === 'unrestricted' || confirmed) return true;
  if (a.spoilerLevel === 0) return true;
  return ctx.mode === 'completionist' && a.spoilerLevel === 1;
}

export type CollectibleVisibility = 'full' | 'masked' | 'hidden';

/**
 * discovery: solo niveles ya alcanzados; los diarios sin recoger se enmascaran.
 * completionist: todo lo del nivel actual y anteriores con nombre; futuro enmascarado (solo mecánica).
 * unrestricted: todo.
 */
export function collectibleVisibility(c: Collectible, ctx: ViewCtx, obtained: boolean): CollectibleVisibility {
  if (ctx.mode === 'unrestricted') return 'full';
  const reached = c.phase <= ctx.phase;
  if (ctx.mode === 'discovery') {
    if (!reached) return 'hidden';
    return c.category === 'audio-diary' && !obtained ? 'masked' : 'full';
  }
  if (!reached) return c.missable ? 'masked' : 'hidden';
  return c.category === 'audio-diary' && !obtained && c.phase === ctx.phase ? 'masked' : 'full';
}

export const maskedName = (c: Collectible): string =>
  c.category === 'audio-diary' ? tr(`Entrada de diario${c.order ? ` n.º ${c.order}` : ''}`, `Audio diary${c.order ? ` #${c.order}` : ''}`) : tr('Elemento sin descubrir', 'Undiscovered item');

export function configSummary(cfg: GameConfig): string {
  const vita = cfg.disableVitaChambers ? tr('sin Vita-Cámaras', 'no Vita-Chambers') : tr('con Vita-Cámaras', 'with Vita-Chambers');
  return `${difficultyLabel(cfg.difficulty)} · ${vita}${cfg.wrenchOnly ? tr(' · solo llave', ' · wrench only') : ''}`;
}
