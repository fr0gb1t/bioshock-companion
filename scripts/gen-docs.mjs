// Genera docs/SOURCES.md y docs/UNCERTAINTIES.md desde src/data/*.json (fuente única de verdad).
import { readFileSync, writeFileSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), 'utf8'));
const out = (f, t) => writeFileSync(new URL(`../docs/${f}`, import.meta.url), t);
const sources = read('sources'); const conflicts = read('conflicts');
const kinds = { wiki: 'Wiki / enciclopedia', guide: 'Guía / prensa', steam: 'Steam (oficial)', community: 'Comunidad' };

let s = '# Registro de fuentes\n\n> Generado por `pnpm docs:gen` desde `src/data/sources.json`. No editar a mano.\n\n';
s += 'Cada dato del catálogo referencia sus fuentes por `id`. Las fuentes oficiales (Steam) mandan sobre wikis y guías; si hay contradicción, se registra en [UNCERTAINTIES.md](./UNCERTAINTIES.md) y no se resuelve por intuición.\n\n';
for (const [k, label] of Object.entries(kinds)) {
  const list = sources.filter((x) => x.kind === k); if (!list.length) continue;
  s += `## ${label} (${list.length})\n\n| id | Fuente | Consultada |\n|---|---|---|\n`;
  for (const x of list) s += `| \`${x.id}\` | [${x.title.replace(/\|/g, '/')}](${x.url}) | ${x.accessed ?? '2026-12-15'} |\n`;
  s += '\n';
}
out('SOURCES.md', s);

let u = '# Incertidumbres y conflictos entre fuentes\n\n> Generado por `pnpm docs:gen` desde `src/data/conflicts.json`.\n\nNivel de certeza: **VERIFICADO** (≥2 fuentes concordantes o fuente oficial), **PROBABLE** (1 fuente fiable o inferencia razonable), **NO_VERIFICADO** (sin fuente suficiente; la app lo marca como tal).\n\n';
for (const c of conflicts) u += `### ${c.id} · ${c.tema} — ${c.certeza}\n\n${c.detalle}\n\nFuentes: ${c.fuentes?.length ? c.fuentes.map((f) => `\`${f}\``).join(', ') : '—'}\n\n`;
u += `## Incertidumbres de producto (no cubiertas por conflictos de historia)\n
- **¿Survivor sin Vita-Cámaras también otorga Brass Balls?** NO VERIFICADO. El planificador lo muestra como aviso y asume 2 partidas.
- **Brought a Wrench to a Gun Fight (Legacy)**: Steam dice «solo llave, plásmidos y torretas hackeadas para daño directo». No se verificó si la cámara de investigación está permitida.
- **Valedictorian y Prolific Photographer**: criterio impreciso en las fuentes; el progreso se estima y se marca como tal.
- **Íconos de los 3 logros nuevos de Legacy**: la CDN de Steam responde 404; la app muestra un marcador. Se corrige añadiendo los hashes de ícono en \`research/01-logros.json\` y ejecutando \`pnpm catalog\` cuando Valve los publique.
- **Power to the People #6 (Hephaestus)**: fandom y guía Steam discrepan en la ubicación exacta.
- **Golden Film Reels y Newspapers (Legacy)**: una sola fuente; marcados como no verificados.
- **Nombres en español**: Steam no ofrece logros en español; los nombres de logros se muestran en inglés. Algunos nombres ES de tónicos y niveles no tienen fuente oficial.
- **Códigos 0512 y 1921**: aparecen en guías sin contexto verificable.
- **Pistas de coleccionables**: se conservan en inglés (idioma de la fuente) para no introducir errores de traducción.
`;
out('UNCERTAINTIES.md', u);
console.log('docs generated:', sources.length, 'sources,', conflicts.length, 'conflicts');
