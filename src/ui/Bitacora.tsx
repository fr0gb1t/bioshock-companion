import { tr } from '../i18n';
import { Link } from 'react-router-dom';
import { Chip, Meter } from './kit';
import { atRiskItems, currentLevel, levelProgress, nextObjectives, overall } from './stats';
import { useView } from './useView';
import { useBrake } from './useBrake';
import { maskedName, collectibleVisibility } from '../engine/select';

/** Panel lateral: objetivo actual, pendientes, avisos y progreso (modo acompañante en pantallas anchas). */
export function Bitacora() {
  const v = useView(); const { mark, brake } = useBrake(v);
  if (!v) return null;
  const lvl = currentLevel(v); const prog = levelProgress(v, lvl.id); const next = nextObjectives(v, 3); const risk = atRiskItems(v); const o = overall(v);
  return (
    <div className="stack">
      <div><span className="eyebrow">{tr('Ahora', 'Now')}</span><h2>{lvl.nameEs}</h2></div>
      <Meter value={prog.picked} max={prog.total} label={tr('Progreso del nivel', 'Level progress')} />
      <span className="dim" style={{ fontSize: '0.8rem' }}>{prog.picked}/{prog.total} {tr('elementos de este nivel', 'items in this level')}</span>
      <hr className="sep" />
      <span className="eyebrow">{tr('Objetivo', 'Objective')}</span>
      {next.length === 0 && <p className="dim">{tr('Nada pendiente en este nivel. Avanza en la', 'Nothing left in this level. Carry on in the')} <Link to="/guia">{tr('guía', 'guide')}</Link>.</p>}
      {next.map((x) => (<div key={x.id} className="row" style={{ alignItems: 'flex-start' }}><button className="btn ghost" onClick={() => mark(x.id, true)} aria-label={tr(`Completar ${x.title}`, `Complete ${x.title}`)}>✓</button><span style={{ flex: 1, fontSize: '0.9rem' }}>{x.title}</span></div>))}
      {risk.length > 0 && (<><hr className="sep" /><span className="eyebrow" style={{ color: 'var(--amber)' }}>{tr('Puedes perderlo', 'You can miss it')}</span>
        {risk.slice(0, 6).map((c) => (<div key={c.id} className="row"><Chip tone="warn">{tr('perdible', 'missable')}</Chip><span style={{ fontSize: '0.85rem' }}>{collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}</span></div>))}</>)}
      <hr className="sep" />
      <span className="eyebrow">{tr('Objetivo 100 %', '100% goal')}</span>
      <div className="row" style={{ justifyContent: 'space-between' }}><span>{tr('Logros', 'Achievements')}</span><b>{o.ach.done}/{o.ach.total}</b></div><Meter value={o.ach.done} max={o.ach.total} />
      <div className="row" style={{ justifyContent: 'space-between' }}><span>{tr('Elementos', 'Items')}</span><b>{o.items.done}/{o.items.total}</b></div><Meter value={o.items.done} max={o.items.total} />
      {brake}
    </div>
  );
}
