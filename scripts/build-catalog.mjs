// Compila research/*.json → src/data/*.json (catálogo tipado). Ejecutar: node scripts/build-catalog.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SAFE_EVENT_TITLE, EXTRA_REVEAL, OFF_GAME_EVENTS, SAFE_ROLE, SPOILER_FACTS, NEUTRAL_REVEAL_TEXT, SAFE_SCENE_TITLE } from './safe-text.mjs';

const R = (f) => JSON.parse(readFileSync(new URL(`../research/${f}`, import.meta.url), 'utf8'));
const OUT = (f, d) => writeFileSync(new URL(`../src/data/${f}`, import.meta.url), JSON.stringify(d));
const col = R('02-coleccionables.json');
const his = R('03-historia.json');
const ach = R('01-logros.json').achievements;

const norm = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const slug = (s) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const warnings = [];
const warn = (m) => { if (!warnings.includes(m)) warnings.push(m); };

// ---------- Fuentes ----------
const sources = new Map();
const srcId = (url) => {
  if (!url) return null;
  const id = 'src-' + createHash('sha1').update(url).digest('hex').slice(0, 8);
  if (!sources.has(id)) {
    const kind = /steam(community|powered)|steamstatic/.test(url) ? 'steam' : /fandom|wiki/.test(url) ? 'wiki' : /gamebanshee|trueachievements|exophase|vandal|gamingonlinux/.test(url) ? 'guide' : 'community';
    sources.set(id, { id, title: new URL(url).hostname + new URL(url).pathname.slice(0, 60), url, kind, accessed: '2026-12-15' });
  }
  return id;
};
const srcIds = (urls) => [...new Set((urls ?? []).filter((u) => typeof u === 'string' && u.startsWith('http')).map(srcId))];
for (const f of his.fuentes) if (f.url) sources.set(f.id, { id: f.id, title: f.titulo, url: f.url, kind: /steam/.test(f.url) ? 'steam' : /fandom/.test(f.url) ? 'wiki' : /wikipedia/.test(f.url) ? 'wiki' : 'guide', accessed: '2026-12-15' });
const verif = (c, n = 1) => (/VERIFICADO/.test(c ?? '') && !/NO_VERIFICADO|NO VERIFICADO/.test(c) ? 'verified' : /PROBABLE/.test(c ?? '') ? 'probable' : n >= 2 ? 'verified' : 'unverified');

// ---------- Niveles / actos ----------
const acts = [
  { id: 'act-1', order: 1, title: 'Llegada', revealPhase: 0, levels: ['welcome-to-rapture', 'medical-pavilion'] },
  { id: 'act-2', order: 2, title: 'Un hogar para los parásitos', revealPhase: 3, levels: ['neptunes-bounty', 'smugglers-hideout', 'arcadia', 'farmers-market'] },
  { id: 'act-3', order: 3, title: 'El arte de Sander Cohen', revealPhase: 7, levels: ['fort-frolic'] },
  { id: 'act-4', order: 4, title: 'Corazón de Rapture', revealPhase: 8, levels: ['hephaestus', 'rapture-central-control'] },
  { id: 'act-5', order: 5, title: 'La caída', revealPhase: 10, levels: ['olympus-heights', 'apollo-square', 'point-prometheus', 'proving-grounds', 'fontaine'] },
];
const phaseOfLevel = Object.fromEntries(col.niveles.map((n, i) => [n.id, i + 1]));
const levelOfPhase = { 0: 'welcome-to-rapture', 1: 'welcome-to-rapture', 2: 'medical-pavilion', 3: 'neptunes-bounty', 4: 'smugglers-hideout', 5: 'arcadia', 6: 'farmers-market', 7: 'fort-frolic', 8: 'hephaestus', 9: 'rapture-central-control', 10: 'olympus-heights', 11: 'apollo-square', 12: 'point-prometheus', 13: 'proving-grounds', 14: 'fontaine', 15: 'fontaine' };
const phaseNum = (id) => Number(/^P(\d+)/.exec(id ?? '')?.[1] ?? 99);
const levels = col.niveles.map((n) => ({
  id: n.id, actId: acts.find((a) => a.levels.includes(n.id)).id, order: n.order,
  nameEs: n.name_es ?? n.name_en, nameEn: n.name_en,
  returnable: n.returnable_after_completion ? 'yes' : 'no', noReturnNote: n.returnable_after_completion ? undefined : n.notes,
  subzones: [],
}));

// ---------- Diarios (resúmenes opcionales) ----------
const summaries = new Map();
for (const f of readdirSync(new URL('../research/', import.meta.url)).filter((x) => /^04-resumenes-.*\.json$/.test(x))) {
  for (const s of R(f)) summaries.set(s.id, s);
}
const eventIds = new Set(his.eventos.map((e) => e.id));
const charIds = new Set(his.personajes.map((p) => p.id));

const LEVEL_IDS = new Set(col.niveles.map((n) => n.id));
const fixLevel = (id, fallback, what) => {
  if (LEVEL_IDS.has(id)) return id;
  const first = String(id ?? '').split('/')[0];
  if (LEVEL_IDS.has(first)) return first;
  if (id === 'investigacion-multinivel') return fallback; // recompensa de investigación: se ancla al primer nivel con cámara
  if (fallback) { warn(`nivel inválido '${id}' en ${what}; usando ${fallback}`); return fallback; }
  warn(`nivel inválido '${id}' en ${what}`); return null;
};
const hints = (zone, hint, exact) => ({ zone: zone ?? '—', hint: hint ?? zone ?? '—', exact: exact ?? hint ?? zone ?? '—' });
const lvlName = Object.fromEntries(col.niveles.map((n) => [n.id, n.name_es ?? n.name_en]));
const collectibles = [];

for (const d of col.audio_diaries) {
  const s = summaries.get(d.id);
  const lost = /perdible|sí|si\b/i.test(d.missable ?? '') && !/^no/i.test(d.missable ?? '');
  collectibles.push({
    id: d.id, category: 'audio-diary', nameEs: d.title_es, nameEn: d.title_en, levelId: d.level,
    phase: phaseOfLevel[d.level], method: d.method ?? 'recoger', prerequisites: d.condicion ? [d.condicion] : [],
    missable: !/^no/i.test(d.missable ?? 'no'), missableNote: d.missable, recoverable: d.recoverable_on_return !== false,
    editions: ['original', 'remastered', 'legacy'],
    hints: hints(lvlName[d.level] + (d.pista_zona ? ` — ${d.pista_zona}` : ''), d.pista_ref, d.ubicacion_exacta_steam),
    achievements: ['ACHIEVEMENT_132'], order: d.n_global_guia_steam,
    reveals: (s?.events ?? []).filter((e) => eventIds.has(e)).map((e) => ({ eventId: e, level: 'partial', text: s.summary ?? '' })),
    diary: {
      authorId: d.author, contextNote: s?.context ?? '', summary: s?.summary ?? '', relatedDiaries: s?.relatedDiaries ?? [],
      characters: (s?.characters ?? []).filter((c) => charIds.has(c)), interpretationAtDiscovery: s?.interpretationAtDiscovery ?? '',
    },
    summaryPending: !s?.summary,
    sources: srcIds(d.sources), verification: d.verified_sources >= 2 ? 'verified' : 'probable',
    note: d.title_es_confianza,
  });
}
const tonicCat = { combat: 'tonic-combat', engineering: 'tonic-engineering', physical: 'tonic-physical' };
for (const t of col.tonics) {
  collectibles.push({
    id: t.id, category: tonicCat[t.category] ?? 'tonic-physical', nameEs: t.name_es?.startsWith('[') ? t.name_en : t.name_es, nameEn: t.name_en,
    levelId: fixLevel(t.level, 'neptunes-bounty', t.id), phase: phaseOfLevel[fixLevel(t.level, 'neptunes-bounty', t.id)], method: t.method, prerequisites: [],
    missable: !/^no/i.test(String(t.missable ?? 'no')), recoverable: t.recoverable_on_return !== false, editions: ['original', 'remastered', 'legacy'],
    researchReward: t.level === 'investigacion-multinivel' || undefined,
    hints: hints(lvlName[fixLevel(t.level, 'neptunes-bounty', t.id)], t.level_detail, t.level_detail), achievements: ['ACHIEVEMENT_131'], order: t.guia_steam_numero ?? 999,
    reveals: [], sources: srcIds(t.sources), verification: t.verified_sources >= 2 ? 'verified' : 'probable',
    note: t.name_es?.startsWith('[') ? 'Nombre en español no verificado: se muestra el original.' : undefined,
  });
}
for (const p of col.plasmids) {
  collectibles.push({
    id: p.id, category: 'plasmid', nameEs: p.name_es?.startsWith('[') ? p.name_en : p.name_es, nameEn: p.name_en,
    levelId: p.primer_nivel, phase: phaseOfLevel[p.primer_nivel] ?? 1, method: p.obtencion, prerequisites: [],
    missable: !/^no/i.test(String(p.missable ?? 'no')), recoverable: true, editions: ['original', 'remastered', 'legacy'],
    hints: hints(lvlName[p.primer_nivel], p.obtencion, p.obtencion), achievements: [], order: 0, reveals: [],
    sources: srcIds(p.sources), verification: p.verified_sources >= 2 ? 'verified' : 'probable',
  });
}
for (const u of col.power_to_the_people) {
  collectibles.push({
    id: u.id, category: 'weapon-upgrade', nameEs: `Terminal de mejora de armas ${u.n}`, nameEn: `Power to the People #${u.n}`,
    levelId: u.level, phase: phaseOfLevel[u.level], method: u.method, prerequisites: [], missable: !/^no/i.test(String(u.missable)),
    missableNote: u.missable, recoverable: u.recoverable_on_return !== false, editions: ['original', 'remastered', 'legacy'],
    hints: hints(lvlName[u.level], u.pista_ref, u.ubicacion_exacta), achievements: u.achievements ?? [], order: u.orden_guia_steam ?? u.n, reveals: [],
    sources: srcIds(u.sources), verification: u.verified_sources >= 2 ? 'verified' : 'probable',
  });
}
for (const l of col.little_sisters) {
  for (let i = 1; i <= (l.rescatables ?? 0); i++) {
    collectibles.push({
      id: `little-sister-${l.level}-${i}`, category: 'little-sister', nameEs: `Little Sister ${i} — ${lvlName[l.level]}`, nameEn: `Little Sister ${i} — ${col.niveles.find((n) => n.id === l.level).name_en}`,
      levelId: l.level, phase: phaseOfLevel[l.level], method: `Derrotar al Big Daddy asociado (${l.tipo_bd ?? l.big_daddy_asociado}) y rescatar o cosechar`,
      prerequisites: [], missable: false, recoverable: true, editions: ['original', 'remastered', 'legacy'],
      hints: hints(lvlName[l.level], l.big_daddy_asociado, l.nota ?? l.big_daddy_asociado), achievements: ['ACHIEVEMENT_134', 'ACHIEVEMENT_130'], order: 0, reveals: [],
      sources: srcIds(l.sources), verification: l.verified_sources >= 2 ? 'verified' : 'probable',
    });
  }
}
for (const r of col.research) {
  collectibles.push({
    id: `research-${slug(r.sujeto)}`, category: 'research-photo', nameEs: `Investigación: ${r.sujeto}`, nameEn: `Research: ${r.sujeto}`,
    levelId: 'neptunes-bounty', phase: 3, method: 'Fotografiar con la Research Camera hasta completar los 5 niveles',
    prerequisites: ['Research Camera (Neptune\'s Bounty)'], missable: false, recoverable: true, editions: ['original', 'remastered', 'legacy'],
    hints: hints(r.donde, r.donde, `${r.donde}. Recompensas: ${r.niveles.map((n) => `Nv${n.nivel}: ${n.recompensa}`).join('; ')}`),
    achievements: ['ACHIEVEMENT_115', 'ACHIEVEMENT_114', 'ACHIEVEMENT_1116'], order: 0, reveals: [],
    sources: srcIds(r.sources), verification: (r.verified_sources ?? 1) >= 2 ? 'verified' : 'probable',
  });
}
for (const n of col.newspapers_journals_legacy) {
  collectibles.push({
    id: n.id, category: 'secret', nameEs: n.titulo, nameEn: n.titulo, levelId: n.level, phase: phaseOfLevel[n.level], method: n.method ?? 'recoger',
    prerequisites: [], missable: /perdible|no retorno|false/i.test(String(n.missable)) || n.recoverable_on_return === false, missableNote: n.missable,
    recoverable: n.recoverable_on_return !== false, editions: ['legacy'], hints: hints(n.pista_zona, n.pista_zona, n.ubicacion),
    achievements: ['ACHIEVEMENT_1156'], order: 0, reveals: [], sources: srcIds(n.sources), verification: 'unverified',
    note: 'Emparejamiento ubicación–título de una sola fuente.',
  });
}
for (const g of col.golden_film_reels_remastered) {
  collectibles.push({
    id: g.id, category: 'other', nameEs: g.titulo, nameEn: g.titulo, levelId: g.level, phase: phaseOfLevel[g.level], method: 'recoger (Golden Film Reel)',
    prerequisites: [], missable: g.recoverable_on_return === false, recoverable: g.recoverable_on_return !== false, editions: ['remastered', 'legacy'],
    hints: hints(lvlName[g.level], g.ubicacion, g.ubicacion), achievements: [], order: 0, reveals: [], sources: srcIds(g.sources), verification: 'unverified',
  });
}

// ---------- Fuentes narrativas → claves ----------
const diaryByTitle = new Map(col.audio_diaries.map((d) => [norm(d.title_en), d.id]));
const nsKeys = new Map(); // NS id → [keys]
const unmatched = [];
const sceneObjectives = [];
for (const ns of his.fuentesNarrativas) {
  if (ns.tipo === 'diario') {
    const parts = ns.titulo.replace(/^Serie de [^(]*\(/, '').replace(/\)$/, '').replace(/\.\.\./g, '').split(/ \/ |, | y /).map(norm).filter(Boolean);
    const ids = new Set();
    for (const p of parts) for (const [t, id] of diaryByTitle) if (t === p || (p.length > 6 && (t.includes(p) || p.includes(t)))) ids.add(id);
    if (!ids.size) unmatched.push(ns.id + ' ' + ns.titulo);
    nsKeys.set(ns.id, [...ids].map((id) => `diary-heard:${id}`));
  } else {
    const oid = `scene-${slug(ns.id.replace(/^NS-/, ''))}`;
    nsKeys.set(ns.id, [`objective:${oid}`]);
    sceneObjectives.push({ oid, ns });
  }
}
if (unmatched.length) warn('Fuentes narrativas de diario sin diario emparejado: ' + unmatched.join(' | '));

// ---------- Eventos con interpretaciones ----------
const stateLevel = { parcial: 'partial', interpretado: 'interpreted', ampliado: 'expanded', reinterpretado: 'reinterpreted', confirmado: 'confirmed', comprendido: 'understood' };
const milestoneKey = (ph) => `objective:milestone-${ph}`;
const evSources = new Map(his.eventos.map((e) => [e.id, []]));
for (const ns of his.fuentesNarrativas) for (const e of ns.revela ?? []) evSources.get(e)?.push(ns);
const revChain = new Map(); // eventId → [{rev,state}]
for (const rev of his.revelaciones) {
  for (const evId of rev.reinterpreta.filter((x) => eventIds.has(x))) {
    const arr = revChain.get(evId) ?? [];
    for (const st of rev.estados) arr.push({ rev, st });
    revChain.set(evId, arr);
  }
}
const milestoneReveals = new Map();
for (const [evId, x] of Object.entries(EXTRA_REVEAL)) milestoneReveals.set(x.phase, [...(milestoneReveals.get(x.phase) ?? []), { eventId: evId, level: x.level, text: NEUTRAL_REVEAL_TEXT }]); // phase id → RevealLink[]
const events = his.eventos.map((e, idx) => {
  const srcs = (evSources.get(e.id) ?? []).sort((a, b) => phaseNum(a.fase) - phaseNum(b.fase));
  const interps = [];
  const base = srcs[0];
  if (base && base.lecturaInicial) {
    const keys = nsKeys.get(base.id) ?? [];
    interps.push({ id: `i-base-${e.id}`, requiresAny: keys, title: 'Lo que sabes', text: base.lecturaInicial });
  }
  const chain = (revChain.get(e.id) ?? []).sort((a, b) => phaseNum(a.st.fase) - phaseNum(b.st.fase));
  for (const { rev, st } of chain) {
    const lvl = stateLevel[st.estado];
    if (!lvl) continue;
    const reinterpPhase = rev.estados.find((x) => x.estado === 'reinterpretado');
    const titleSafe = !reinterpPhase || phaseNum(st.fase) >= phaseNum(reinterpPhase.fase);
    const rawText = st.nota ?? (titleSafe ? rev.titulo : NEUTRAL_REVEAL_TEXT);
    const link = { eventId: e.id, level: lvl, text: phaseNum(st.fase) < 9 ? rawText.replace(/\s+y a Jack\b/g, '') : rawText };
    milestoneReveals.set(st.fase, [...(milestoneReveals.get(st.fase) ?? []), link]);
    if (st.nota && ['interpretado', 'reinterpretado', 'confirmado'].includes(st.estado)) {
      const prev = interps.at(-1);
      interps.push({
        id: `i-${rev.id}-${st.fase}-${e.id}`, requiresAny: [milestoneKey(st.fase)], supersedes: prev?.id,
        title: { interpretado: 'Interpretación inicial', reinterpretado: 'Reinterpretado', confirmado: 'Confirmado' }[st.estado],
        text: st.nota, whatChanged: st.estado === 'reinterpretado' ? st.nota : undefined,
      });
    }
  }
  const fecha = e.fecha;
  const certainty = { exacta: 'exact', exacta_anio: 'exact', aproximada: 'approximate', intervalo: 'interval', sin_fecha: 'unknown' }[fecha.tipo] ?? 'unknown';
  const extra = EXTRA_REVEAL[e.id];
  const safePhase = srcs.length ? Math.min(...srcs.map((s) => phaseNum(s.fase))) : extra ? phaseNum(extra.phase) : 99;
  return {
    id: e.id, title: SAFE_EVENT_TITLE[e.id] ?? e.titulo, fullTitle: SAFE_EVENT_TITLE[e.id] ? e.titulo : undefined, offGame: OFF_GAME_EVENTS.has(e.id) || undefined, date: { certainty, from: fecha.valor ?? undefined, display: fecha.texto }, chronoOrder: idx + 1,
    place: e.lugar, characters: (e.personajes ?? []).filter((c) => charIds.has(c)), safePhase,
    baseSummary: '', requiredSources: [], interpretations: interps,
    sources: (e.fuentes ?? []).filter((s) => sources.has(s)), verification: verif(e.certeza), note: [e.fueraDeBS1 ? 'Dato de fuera de BioShock 1 (novela/DLC/otros).' : '', e.notas ?? ''].filter(Boolean).join(' ') || undefined,
  };
});
// Reveals de fuentes → eventos: una sola pasada (diarios y escenas) por fase; primero = partial, siguientes = expanded.
const seenEv = new Set();
const revealsByNs = new Map();
for (const ns of [...his.fuentesNarrativas].sort((a, b) => phaseNum(a.fase) - phaseNum(b.fase))) {
  const reveals = (ns.revela ?? []).filter((x) => eventIds.has(x)).map((eventId) => {
    const first = !seenEv.has(eventId); seenEv.add(eventId);
    return { eventId, level: first ? 'partial' : 'expanded', text: ns.lecturaInicial ?? ns.titulo };
  });
  revealsByNs.set(ns.id, reveals);
  if (ns.tipo !== 'diario') continue;
  for (const key of nsKeys.get(ns.id) ?? []) {
    const c = collectibles.find((x) => `diary-heard:${x.id}` === key);
    if (!c) continue;
    for (const r of reveals) if (!c.reveals.some((x) => x.eventId === r.eventId)) c.reveals.push(r);
    if (!c.diary.interpretationAtDiscovery && ns.lecturaInicial) c.diary.interpretationAtDiscovery = ns.lecturaInicial;
  }
}
const revealsOf = (ns) => revealsByNs.get(ns.id) ?? [];

// ---------- Objetivos ----------
const objectives = [];
let ord = 0;
for (const f of his.fases) {
  const levelId = levelOfPhase[f.orden];
  (f.objetivos ?? []).forEach((t, i) => objectives.push({ id: `obj-${f.id}-${i + 1}`, levelId, order: ++ord, kind: 'main', title: t, detail: t, phase: f.orden, reveals: [], relatedAchievements: [] }));
  (f.secundarios ?? []).filter((t) => !/\bdiarios?\b/i.test(t)).forEach((t, i) => objectives.push({ id: `side-${f.id}-${i + 1}`, levelId, order: ++ord, kind: 'side', title: t, detail: t, phase: f.orden, reveals: [], relatedAchievements: [] }));
  if (f.noRetorno && !/^(ninguno|sin no-retorno|-|\[no verificado)/i.test(f.noRetorno.trim())) objectives.push({ id: `warn-${f.id}`, levelId, order: ++ord, kind: 'warning', title: 'Punto de no retorno', detail: f.noRetorno, phase: f.orden, reveals: [], relatedAchievements: [], noReturn: /^(inaccesible|sin retorno|no se puede volver|no hay retorno)/i.test(f.noRetorno) || /sin retorno|no se puede volver/i.test(f.noRetorno) && !/se puede volver a/i.test(f.noRetorno) });
  objectives.push({ id: `milestone-${f.id}`, levelId, order: ++ord, kind: 'main', title: `Completar: ${f.nombre}`, detail: `Marca esto al terminar esta fase del juego (${f.nombre}).`, phase: f.orden, reveals: milestoneReveals.get(f.id) ?? [], relatedAchievements: [] });
}
for (const { oid, ns } of sceneObjectives) {
  objectives.push({
    id: oid, levelId: levelOfPhase[phaseNum(ns.fase)] ?? 'welcome-to-rapture', order: ++ord, kind: 'main',
    title: SAFE_SCENE_TITLE[ns.id] ?? ns.titulo, detail: `${{ radio: 'Comunicación por radio', cinematica: 'Cinemática', escena: 'Escena ambiental' }[ns.tipo] ?? ns.tipo}: ${SAFE_SCENE_TITLE[ns.id] ?? ns.titulo}`,
    phase: phaseNum(ns.fase), reveals: revealsOf(ns), relatedAchievements: [],
  });
}
for (const o of col.encuentros_opcionales) {
  const lvl = fixLevel(o.nivel, null, o.id);
  if (!lvl) continue;
  objectives.push({ id: `enc-${o.id}`, levelId: lvl, order: ++ord, kind: 'side', title: o.nombre, detail: `${o.detalle}${o.perdible ? ` — Perdible: ${o.perdible}` : ''}`, phase: phaseOfLevel[lvl], reveals: [], relatedAchievements: [] });
}
// Ajuste: los milestone deben revelar con 'objective:' y los reveals de escenas ya están. Reordenar por fase.
objectives.sort((a, b) => a.phase - b.phase || a.order - b.order);
objectives.forEach((o, i) => (o.order = i + 1));

// ---------- Personajes y relaciones ----------
const keysForChar = new Map();
for (const ns of his.fuentesNarrativas) {
  const involved = new Set((ns.revela ?? []).flatMap((e) => his.eventos.find((x) => x.id === e)?.personajes ?? []));
  if (ns.autor) involved.add(ns.autor);
  for (const c of involved) keysForChar.set(c, [...(keysForChar.get(c) ?? []), ...(nsKeys.get(ns.id) ?? [])]);
}
const characters = his.personajes.filter((p) => p.seguroDesde && !/NO aparece en BioShock 1/.test(p.rol)).map((p) => {
  const safe = phaseNum(p.seguroDesde);
  const keys = [...new Set(keysForChar.get(p.id) ?? [])];
  const facts = [{ id: `${p.id}-role`, text: SAFE_ROLE[p.id] ?? p.rol.replace(/\s*\[(PROBABLE|NO VERIFICADO)[^\]]*\]/g, ''), requiresAny: keys.length ? keys : [milestoneKey(p.seguroDesde)] }];
  for (const [ph, text] of SPOILER_FACTS[p.id] ?? []) facts.push({ id: `${p.id}-spoiler-${ph}`, text, requiresAny: [milestoneKey(ph)], spoiler: true });
  return { id: p.id, nameEs: p.nombre, nameEn: p.nombre, safePhase: safe, facts, sources: [], verification: verif(p.certeza), note: p.nota };
});
const charSet = new Set(characters.map((c) => c.id));
const relations = his.relaciones.filter((r) => charSet.has(r.de) && charSet.has(r.a) && r.seguroDesde).map((r, i) => ({ id: `rel-${i + 1}`, from: r.de, to: r.a, label: r.tipo.replace(/_/g, ' ').replace(/^supuest[oa]s? /, ''), requiresAny: [milestoneKey(r.seguroDesde)], safePhase: phaseNum(r.seguroDesde) }));

// ---------- Logros ----------
const diaryAll = { type: 'count', collectibleCategory: 'audio-diary', target: 122, label: 'Escuchar los 122 diarios de audio' };
const A = (api) => ach.find((a) => a.api_name === api);
const reqFor = (a) => {
  switch (a.api_name) {
    case 'ACHIEVEMENT_132': return [diaryAll];
    case 'ACHIEVEMENT_131': return [{ type: 'count', collectibleCategory: ['tonic-physical', 'tonic-engineering', 'tonic-combat'], target: 53, label: 'Reunir o inventar 53 tónicos (físicos, ingeniería y combate)' }];
    case 'ACHIEVEMENT_103': return [{ type: 'count', collectibleCategory: 'weapon-upgrade', target: 12, label: 'Las 12 mejoras de armas' }];
    case 'ACHIEVEMENT_97': return [{ type: 'count', collectibleCategory: 'weapon-upgrade', target: 1, label: 'Al menos 1 mejora' }];
    case 'ACHIEVEMENT_134': case 'ACHIEVEMENT_130': return [{ type: 'count', collectibleCategory: 'little-sister', target: 21, label: 'Las 21 Little Sisters' }];
    case 'ACHIEVEMENT_1156': return [{ type: 'count', collectibleCategory: 'secret', target: 16, label: '16 periódicos y diarios (Legacy)' }];
    case 'ACHIEVEMENT_115': case 'ACHIEVEMENT_1116': case 'ACHIEVEMENT_114': return [{ type: 'count', collectibleCategory: 'research-photo', target: 11, label: 'Investigar a los 11 sujetos' }];
    case 'ACHIEVEMENT_111': case 'ACHIEVEMENT_104': case 'ACHIEVEMENT_105': case 'ACHIEVEMENT_106': case 'ACHIEVEMENT_107': case 'ACHIEVEMENT_108': case 'ACHIEVEMENT_110': case 'ACHIEVEMENT_113': {
      const subj = { ACHIEVEMENT_111: 'bouncer', ACHIEVEMENT_104: 'thuggish-splicer', ACHIEVEMENT_105: 'leadhead-splicer', ACHIEVEMENT_106: 'spider-splicer', ACHIEVEMENT_107: 'houdini-splicer', ACHIEVEMENT_108: 'nitro-splicer', ACHIEVEMENT_110: 'rosie', ACHIEVEMENT_113: 'little-sister' }[a.api_name];
      return [{ type: 'action', id: `research-${subj}`, label: 'Investigar por completo a este sujeto' }];
    }
    default: return [{ type: 'manual', label: 'Confirma manualmente al desbloquearlo en Steam / en el juego' }];
  }
};
const restrictionsFor = (a) => {
  const r = [];
  const d = a.description_en;
  if (a.api_name === 'ACHIEVEMENT_141') r.push({ id: 'used-vita-chamber', label: 'No usar Vita-Cámaras', kind: 'vita' }, { id: 'diff-hard', label: 'Dificultad Hard', kind: 'difficulty', value: 'hard' });
  if (a.api_name === 'ACHIEVEMENT_142') r.push({ id: 'used-vita-chamber', label: 'No usar Vita-Cámaras', kind: 'vita' }, { id: 'diff-survivor', label: 'Dificultad Survivor', kind: 'difficulty', value: 'survivor' });
  if (a.api_name === 'ACHIEVEMENT_200') r.push({ id: 'diff-survivor', label: 'Dificultad Survivor', kind: 'difficulty', value: 'survivor' });
  if (a.api_name === 'ACHIEVEMENT_1155') r.push({ id: 'fired-weapon', label: 'Solo llave, plásmidos y torretas hackeadas', kind: 'loadout', value: 'wrench-only' });
  if (a.api_name === 'ACHIEVEMENT_130') r.push({ id: 'harvested-little-sister', label: 'No cosechar Little Sisters', kind: 'little-sister', value: 'rescue' });
  return r;
};
const catMap = { 'historia automática': 'story', acumulativo: 'cumulative', coleccionable: 'collection', dificultad: 'difficulty', 'investigación': 'research', hackeo: 'cumulative', 'combate/azar': 'combat', 'restricción mantenida': 'restriction', 'decisión (Little Sisters)': 'decision', 'secreto/historia (oculto)': 'secret' };
// Incompatibilidad por dificultad (una partida tiene una sola). NO VERIFICADO: si Survivor sin Vita también otorga Brass Balls.
const HARD_ONLY = ['ACHIEVEMENT_141'];
const SURVIVOR = ['ACHIEVEMENT_142', 'ACHIEVEMENT_200'];
const INCOMPAT = Object.fromEntries([...HARD_ONLY.map((h) => [h, SURVIVOR]), ...SURVIVOR.map((x) => [x, [...HARD_ONLY, ...SURVIVOR.filter((y) => y !== x)]])]);
const achievements = ach.map((a) => {
  const isLegacy = /Legacy/.test(a.group);
  return {
    id: a.api_name, nameEs: a.name_en, nameEn: a.name_en, descriptionEs: a.description_en, descriptionEn: a.description_en,
    category: isLegacy ? 'edition-exclusive' : (catMap[a.category] ?? (/Challenge/.test(a.category) ? 'cumulative' : 'story')),
    editions: isLegacy ? ['legacy'] : ['remastered', 'legacy'],
    iconLocked: a.icon_verificado ? a.icon_locked_url : undefined, iconUnlocked: a.icon_verificado ? a.icon_unlocked_url : undefined,
    howTo: a.description_en, requirements: reqFor(a), restrictions: restrictionsFor(a), incompatibleWith: INCOMPAT[a.api_name] ?? [],
    missable: !!a.missable && !/^no|se repite/i.test(String(a.missable)), bestMoment: a.recommended_timing ?? '', spoilerLevel: a.hidden || /Atlas|Ryan|Fontaine|Mind Control|Cohen/.test(a.name_en + a.description_en) ? 2 : 0,
    globalPercent: a.percent_global ?? undefined, sources: srcIds(a.sources), verification: a.icon_verificado ? 'verified' : 'probable',
    note: a.name_es_nota,
  };
});

// ---------- Coherencia de fases: una fuente no puede revelar un evento antes de su safePhase ----------
const evById = new Map(events.map((e) => [e.id, e]));
const dropEarly = (reveals, srcPhase) => reveals.filter((r) => srcPhase >= (evById.get(r.eventId)?.safePhase ?? 0));
for (const o of objectives) o.reveals = dropEarly(o.reveals, o.phase);
for (const c of collectibles) c.reveals = dropEarly(c.reveals, c.phase);
// Recalcula safePhase como la fase mínima de las fuentes que sobreviven.
const minPhase = new Map();
for (const o of objectives) for (const r of o.reveals) minPhase.set(r.eventId, Math.min(minPhase.get(r.eventId) ?? 99, o.phase));
for (const c of collectibles) for (const r of c.reveals) minPhase.set(r.eventId, Math.min(minPhase.get(r.eventId) ?? 99, c.phase));
for (const e of events) {
  const m = minPhase.get(e.id);
  if (m === undefined) { if (!e.offGame) warn(`evento sin fuente que sobreviva: ${e.id}`); } else e.safePhase = m;
}

// ---------- Salida ----------
const strip = (o) => JSON.parse(JSON.stringify(o)); // quita undefined
collectibles.sort((a, b) => a.phase - b.phase || (a.order ?? 0) - (b.order ?? 0));
OUT('acts.json', strip(acts.map(({ levels: _l, ...a }) => a)));
OUT('levels.json', strip(levels));
OUT('collectibles.json', strip(collectibles));
OUT('objectives.json', strip(objectives));
OUT('events.json', strip(events));
OUT('characters.json', strip(characters));
OUT('relations.json', strip(relations));
OUT('achievements.json', strip(achievements));
OUT('sources.json', strip([...sources.values()]));
OUT('conflicts.json', strip(his.conflictos));
const pending = collectibles.filter((c) => c.summaryPending && c.category === 'audio-diary').length;
console.log({ levels: levels.length, collectibles: collectibles.length, objectives: objectives.length, events: events.length, characters: characters.length, achievements: achievements.length, sources: sources.size, diariosSinResumen: pending });
for (const w of warnings) console.warn('AVISO:', w);
