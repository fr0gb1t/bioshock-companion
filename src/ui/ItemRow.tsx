import { Link } from 'react-router-dom';
import type { Collectible } from '../domain/types';
import { collectibleVisibility, maskedName } from '../engine/select';
import { useGame } from '../store/useGame';
import { Check, Chip, Reveal } from './kit';
import { isHeard, isPicked, lostIds } from './stats';
import type { View } from './useView';
import { useState } from 'react';

const CAT: Record<string, string> = { 'audio-diary': 'Diario', plasmid: 'Plásmido', 'tonic-physical': 'Tónico físico', 'tonic-engineering': 'Tónico ingeniería', 'tonic-combat': 'Tónico combate', 'weapon-upgrade': 'Mejora de arma', 'little-sister': 'Little Sister', 'research-photo': 'Investigación', craftable: 'Fabricable', secret: 'Secreto', other: 'Otro' };
export const categoryLabel = (c: string) => CAT[c] ?? c;
const TIERS = ['Zona general', 'Pista', 'Ubicación exacta', 'Referencia visual'] as const;

export function ItemRow({ c, v }: { c: Collectible; v: View }) {
  const { toggleMany, revealHint, setCollapsed } = useGame.getState();
  const picked = isPicked(v, c); const heard = isHeard(v, c); const [open, setOpen] = useState(false);
  const lostSet = lostIds(v);
  const vis = collectibleVisibility(c, v.ctx, picked);
  if (vis === 'hidden') return null;
  const isDiary = c.category === 'audio-diary'; const tier = v.save.hints?.[c.id] ?? 0;
  const name = vis === 'masked' ? maskedName(c) : c.nameEs;
  const lvl = v.cat.levels.find((l) => l.id === c.levelId);
  // Desmarcar «recogido» no puede dejar «escuchado» huérfano: también se retira.
  const setPicked = (on: boolean) => { setCollapsed(c.id, null); toggleMany([{ kind: 'collectible', id: c.id, on }, ...(!on && heard ? [{ kind: 'diary-heard' as const, id: c.id, on: false }] : [])]); };
  const setHeard = (on: boolean) => toggleMany([...(on && !picked ? [{ kind: 'collectible' as const, id: c.id, on: true }] : []), { kind: 'diary-heard', id: c.id, on }]);
  const future = vis === 'masked' && c.phase > v.ctx.phase && v.ctx.mode !== 'unrestricted';
  const evs = c.reveals.map((r) => v.cat.events.find((e) => e.id === r.eventId)).filter(Boolean);
  const maxTier = c.hints.visual ? 4 : 3;
  // Lo obtenido se pliega solo; el jugador puede abrirlo o cerrar cualquier ayuda ya revelada.
  const collapsed = v.save.collapsed?.[c.id] ?? picked;
  return (
    <li className={`item ${picked ? 'done' : ''}`} style={{ listStyle: 'none' }}>
      <Check checked={picked} onChange={setPicked} label={`${name}: obtenido`} />
      <div>
        <div className="t">{name}{vis === 'full' && c.nameEn !== c.nameEs && <span className="dim" style={{ fontSize: '0.8rem' }}> · {c.nameEn}</span>}</div>
        <div className="row" style={{ gap: '0.35rem', margin: '0.2rem 0' }}>
          <Chip>{categoryLabel(c.category)}</Chip>{lvl && !future && <Chip>{lvl.nameEs}</Chip>}
          {lostSet.has(c.id) && <Chip tone="bad">perdido: ya no puedes volver</Chip>}{c.missable && !lostSet.has(c.id) && <Chip tone="warn">perdible</Chip>}{!c.recoverable && <Chip tone="bad">no recuperable</Chip>}
          {c.editions.length === 1 && c.editions[0] === 'legacy' && <Chip tone="good">solo Legacy</Chip>}
          {c.verification !== 'verified' && <Chip>{c.verification === 'probable' ? 'sin contrastar' : 'no verificado'}</Chip>}
        </div>
        {(tier > 0 || picked) && <button type="button" className="btn ghost" aria-expanded={!collapsed} aria-label={`${collapsed ? 'Mostrar' : 'Ocultar'} ayuda de ${name}`} onClick={() => setCollapsed(c.id, !collapsed)}>{collapsed ? 'Mostrar ayuda' : 'Ocultar ayuda'}</button>}
        {!(collapsed && (tier > 0 || picked)) && <>
            {c.missable && c.missableNote && !future && <div className="m">⚠ {c.missableNote}</div>}
            <div className="hintbar" role="group" aria-label="Ayuda para encontrarlo">
              {TIERS.slice(0, maxTier).map((label, i) => (
                <button key={label} className="btn ghost" disabled={tier > i ? false : tier !== i} onClick={() => tier === i && revealHint(c.id)} aria-pressed={tier > i}>{tier > i ? '✓ ' : ''}{label}</button>
              ))}
            </div>
            <Reveal open={tier > 0}>
              <div className="hint">
                {tier >= 1 && <div><b>Zona:</b> {c.hints.zone}</div>}
                {tier >= 2 && <div><b>Pista:</b> {c.hints.hint}</div>}
                {tier >= 3 && <div><b>Exacto:</b> {c.hints.exact}</div>}
                {tier >= 4 && c.hints.visual && <img src={c.hints.visual.src} alt={c.hints.visual.alt} loading="lazy" style={{ maxWidth: '100%' }} />}
              </div>
            </Reveal>
        </>}
        {isDiary && c.diary && (
          <>
            <div className="row" style={{ marginTop: '0.5rem', gap: '0.5rem' }}>
              <Check checked={heard} onChange={setHeard} label={`${name}: escuchado`} /><span className="dim" style={{ fontSize: '0.8rem' }}>Escuchado {heard ? '' : '(desbloquea su contenido)'}</span>
              {heard && <button className="btn ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Ocultar' : 'Leer resumen'}</button>}
            </div>
            <Reveal open={heard && open}>
              <div className="stack" style={{ marginTop: '0.6rem', paddingLeft: '0.7rem', borderLeft: '2px solid var(--brass)' }}>
                <div className="eyebrow">Grabado por {c.diary.authorId}</div>
                {c.diary.contextNote && <div className="dim">{c.diary.contextNote}</div>}
                <p className="voice">{c.diary.summary}</p>
                {c.diary.interpretationAtDiscovery && <div className="m"><b>Lo que entiendes ahora:</b> {c.diary.interpretationAtDiscovery}</div>}
                {evs.length > 0 && <div className="m"><b>Revela:</b> {evs.map((e, i) => <span key={e!.id}>{i ? ' · ' : ''}<Link to={`/cronologia?e=${e!.id}`}>{e!.title}</Link></span>)}</div>}
                {c.achievements.length > 0 && <div className="m"><Link to="/logros">Cuenta para el logro «Historian»</Link></div>}
              </div>
            </Reveal>
          </>
        )}
      </div>
      <span className="dim" style={{ fontSize: '0.7rem' }}>{c.order ? `#${c.order}` : ''}</span>
    </li>
  );
}
