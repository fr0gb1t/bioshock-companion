import type { Character, Level, Relation } from '../domain/types';
import { key, sourceKeyOf, type Catalog } from './derive';

export interface ExtendedCatalog extends Catalog { levels?: Level[]; characters?: Character[]; relations?: Relation[] }

/** Valida integridad referencial del catálogo. Se ejecuta en tests (y en dev). Devuelve errores legibles. */
export function validateCatalog(cat: ExtendedCatalog): string[] {
  const errors: string[] = [];
  const ids = new Map<string, number>();
  const bump = (scope: string, id: string) => { const k = `${scope}:${id}`; ids.set(k, (ids.get(k) ?? 0) + 1); };
  cat.objectives.forEach((o) => bump('objective', o.id));
  cat.collectibles.forEach((c) => bump('collectible', c.id));
  cat.events.forEach((e) => bump('event', e.id));
  cat.achievements.forEach((a) => bump('achievement', a.id));
  for (const [k, n] of ids) if (n > 1) errors.push(`id duplicado ${k}`);

  const eventIds = new Set(cat.events.map((e) => e.id));
  const sourceKeys = new Set<string>([
    ...cat.objectives.map((o) => key('objective', o.id)),
    ...cat.collectibles.map(sourceKeyOf),
    ...cat.collectibles.map((c) => key('collectible', c.id)),
    ...cat.collectibles.map((c) => key('photo', c.id)),
  ]);
  const collectibleOrObjective = new Set([...cat.objectives.map((o) => o.id), ...cat.collectibles.map((c) => c.id)]);

  for (const c of cat.collectibles) {
    if (c.category === 'audio-diary' && !c.diary) errors.push(`diario sin ficha: ${c.id}`);
    if (c.category !== 'audio-diary' && c.diary) errors.push(`ficha de diario en no-diario: ${c.id}`);
    for (const r of c.reveals) if (!eventIds.has(r.eventId)) errors.push(`${c.id} revela evento inexistente ${r.eventId}`);
  }
  for (const o of cat.objectives) {
    for (const r of o.reveals) if (!eventIds.has(r.eventId)) errors.push(`${o.id} revela evento inexistente ${r.eventId}`);
  }
  for (const e of cat.events) {
    for (const s of e.requiredSources) if (!sourceKeys.has(s)) errors.push(`${e.id}: requiredSources desconocida ${s}`);
    for (const i of e.interpretations) {
      for (const s of i.requiresAny) if (!sourceKeys.has(s)) errors.push(`${e.id}/${i.id}: fuente desconocida ${s}`);
      if (i.supersedes && !e.interpretations.some((x) => x.id === i.supersedes)) errors.push(`${e.id}/${i.id}: supersedes inexistente`);
    }
  }
  for (const a of cat.achievements) {
    if (a.requirements.length === 0) errors.push(`logro sin requisitos: ${a.id}`);
    for (const r of a.requirements) {
      if (r.type === 'all') for (const id of r.ids) if (!collectibleOrObjective.has(id)) errors.push(`${a.id}: requisito desconocido ${id}`);
      if (r.type === 'action' && !collectibleOrObjective.has(r.id)) errors.push(`${a.id}: acción desconocida ${r.id}`);
    }
  }
  // Niveles: existencia y coherencia de fase (phase = posición del nivel).
  if (cat.levels) {
    const lv = new Map(cat.levels.map((l, i) => [l.id, i + 1]));
    for (const c of cat.collectibles) {
      if (!lv.has(c.levelId)) errors.push(`${c.id}: levelId inválido '${c.levelId}'`);
      else if (c.phase !== lv.get(c.levelId) && !c.researchReward) errors.push(`${c.id}: phase ${c.phase} ≠ nivel ${c.levelId}`);
      if (!Number.isFinite(c.phase)) errors.push(`${c.id}: phase no numérica`);
    }
    for (const o of cat.objectives) {
      if (!lv.has(o.levelId)) errors.push(`${o.id}: levelId inválido '${o.levelId}'`);
      if (!Number.isFinite(o.phase)) errors.push(`${o.id}: phase no numérica`);
    }
  }
  // Personajes y relaciones: claves resolubles, sin claves nulas.
  const allKeys = (arr: string[], who: string) => {
    for (const k of arr) {
      if (/null|undefined/.test(k)) errors.push(`${who}: clave inválida ${k}`);
      else if (!sourceKeys.has(k)) errors.push(`${who}: clave desconocida ${k}`);
    }
  };
  const charIds = new Set(cat.characters?.map((c) => c.id));
  for (const ch of cat.characters ?? []) for (const f of ch.facts) allKeys(f.requiresAny, `${ch.id}/${f.id}`);
  for (const r of cat.relations ?? []) {
    allKeys(r.requiresAny, r.id);
    if (!charIds.has(r.from) || !charIds.has(r.to)) errors.push(`${r.id}: personaje inexistente`);
  }
  for (const e of cat.events) for (const c of e.characters) if (cat.characters && !charIds.has(c)) errors.push(`${e.id}: personaje inexistente ${c}`);
  return errors;
}
