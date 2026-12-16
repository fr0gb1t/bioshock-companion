import { tr } from '../i18n';
import { categoryLabel } from '../i18n/labels';
import { Link } from 'react-router-dom';
import type { Collectible } from '../domain/types';
import { collectibleVisibility, maskedName } from '../engine/select';
import { useGame } from '../store/useGame';
import { Check, Chip, Reveal } from './kit';
import { isHeard, isPicked, lostIds } from './stats';
import type { View } from './useView';
import { useState } from 'react';

const tiers = () => [tr('Zona general', 'General area'), tr('Pista', 'Clue'), tr('Ubicación exacta', 'Exact location'), tr('Referencia visual', 'Visual reference')];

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
      <Check checked={picked} onChange={setPicked} label={tr(`${name}: obtenido`, `${name}: collected`)} />
      <div>
        <div className="t">{name}{vis === 'full' && c.nameEn !== c.nameEs && <span className="dim" style={{ fontSize: '0.8rem' }}> · {c.nameEn}</span>}</div>
        <div className="row" style={{ gap: '0.35rem', margin: '0.2rem 0' }}>
          <Chip>{categoryLabel(c.category)}</Chip>{lvl && !future && <Chip>{lvl.nameEs}</Chip>}
          {lostSet.has(c.id) && <Chip tone="bad">{tr('perdido: ya no puedes volver', 'lost: you cannot go back')}</Chip>}{c.missable && !lostSet.has(c.id) && <Chip tone="warn">{tr('perdible', 'missable')}</Chip>}{!c.recoverable && <Chip tone="bad">{tr('no recuperable', 'not recoverable')}</Chip>}
          {c.editions.length === 1 && c.editions[0] === 'legacy' && <Chip tone="good">{tr('solo Legacy', 'Legacy only')}</Chip>}
          {c.verification !== 'verified' && <Chip>{c.verification === 'probable' ? tr('sin contrastar', 'not cross-checked') : tr('no verificado', 'unverified')}</Chip>}
        </div>
        {(tier > 0 || picked) && <button type="button" className="btn ghost" aria-expanded={!collapsed} aria-label={collapsed ? tr(`Mostrar ayuda de ${name}`, `Show help for ${name}`) : tr(`Ocultar ayuda de ${name}`, `Hide help for ${name}`)} onClick={() => setCollapsed(c.id, !collapsed)}>{collapsed ? tr('Mostrar ayuda', 'Show help') : tr('Ocultar ayuda', 'Hide help')}</button>}
        {!(collapsed && (tier > 0 || picked)) && <>
            {c.missable && c.missableNote && !future && <div className="m">⚠ {c.missableNote}</div>}
            <div className="hintbar" role="group" aria-label={tr('Ayuda para encontrarlo', 'Help finding it')}>
              {tiers().slice(0, maxTier).map((label, i) => (
                <button key={label} className="btn ghost" disabled={tier > i ? false : tier !== i} onClick={() => tier === i && revealHint(c.id)} aria-pressed={tier > i}>{tier > i ? '✓ ' : ''}{label}</button>
              ))}
            </div>
            <Reveal open={tier > 0}>
              <div className="hint">
                {tier >= 1 && <div><b>{tr('Zona:', 'Area:')}</b> {c.hints.zone}</div>}
                {tier >= 2 && <div><b>{tr('Pista:', 'Clue:')}</b> {c.hints.hint}</div>}
                {tier >= 3 && <div><b>{tr('Exacto:', 'Exact:')}</b> {c.hints.exact}</div>}
                {tier >= 4 && c.hints.visual && <img src={c.hints.visual.src} alt={c.hints.visual.alt} loading="lazy" style={{ maxWidth: '100%' }} />}
              </div>
            </Reveal>
        </>}
        {isDiary && c.diary && (
          <>
            <div className="row" style={{ marginTop: '0.5rem', gap: '0.5rem' }}>
              <Check checked={heard} onChange={setHeard} label={tr(`${name}: escuchado`, `${name}: heard`)} /><span className="dim" style={{ fontSize: '0.8rem' }}>{tr('Escuchado', 'Heard')} {heard ? '' : tr('(desbloquea su contenido)', '(unlocks its content)')}</span>
              {heard && <button className="btn ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? tr('Ocultar', 'Hide') : tr('Leer resumen', 'Read summary')}</button>}
            </div>
            <Reveal open={heard && open}>
              <div className="stack" style={{ marginTop: '0.6rem', paddingLeft: '0.7rem', borderLeft: '2px solid var(--brass)' }}>
                <div className="eyebrow">{tr('Grabado por', 'Recorded by')} {c.diary.authorId}</div>
                {c.diary.contextNote && <div className="dim">{c.diary.contextNote}</div>}
                <p className="voice">{c.diary.summary}</p>
                {c.diary.interpretationAtDiscovery && <div className="m"><b>{tr('Lo que entiendes ahora:', 'What you understand now:')}</b> {c.diary.interpretationAtDiscovery}</div>}
                {evs.length > 0 && <div className="m"><b>{tr('Revela:', 'Reveals:')}</b> {evs.map((e, i) => <span key={e!.id}>{i ? ' · ' : ''}<Link to={`/cronologia?e=${e!.id}`}>{e!.title}</Link></span>)}</div>}
                {c.achievements.length > 0 && <div className="m"><Link to="/logros">{tr('Cuenta para el logro «Historiador»', 'Counts towards the “Historian” achievement')}</Link></div>}
              </div>
            </Reveal>
          </>
        )}
      </div>
      <span className="dim" style={{ fontSize: '0.7rem' }}>{c.order ? `#${c.order}` : ''}</span>
    </li>
  );
}
