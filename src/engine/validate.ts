import { key, sourceKeyOf, type Catalog } from './derive';

/** Valida integridad referencial del catálogo. Se ejecuta en tests (y en dev). Devuelve errores legibles. */
export function validateCatalog(cat: Catalog): string[] {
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
  return errors;
}
