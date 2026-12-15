import { Link } from 'react-router-dom';
import { Chip, Meter } from './kit';
import { atRiskItems, currentLevel, levelProgress, nextObjectives, overall } from './stats';
import { useView } from './useView';
import { useGame } from '../store/useGame';
import { maskedName, collectibleVisibility } from '../engine/select';

/** Panel lateral: objetivo actual, pendientes, avisos y progreso (modo acompañante en pantallas anchas). */
export function Bitacora() {
  const v = useView(); const toggle = useGame((s) => s.toggle);
  if (!v) return null;
  const lvl = currentLevel(v); const prog = levelProgress(v, lvl.id); const next = nextObjectives(v, 3); const risk = atRiskItems(v); const o = overall(v);
  return (
    <div className="stack">
      <div><span className="eyebrow">Ahora</span><h2>{lvl.nameEs}</h2></div>
      <Meter value={prog.picked} max={prog.total} label="Progreso del nivel" />
      <span className="dim" style={{ fontSize: '0.8rem' }}>{prog.picked}/{prog.total} elementos de este nivel</span>
      <hr className="sep" />
      <span className="eyebrow">Objetivo</span>
      {next.length === 0 && <p className="dim">Nada pendiente en este nivel. Avanza en la <Link to="/guia">guía</Link>.</p>}
      {next.map((x) => (<div key={x.id} className="row" style={{ alignItems: 'flex-start' }}><button className="btn ghost" onClick={() => toggle('objective', x.id, true)} aria-label={`Completar ${x.title}`}>✓</button><span style={{ flex: 1, fontSize: '0.9rem' }}>{x.title}</span></div>))}
      {risk.length > 0 && (<><hr className="sep" /><span className="eyebrow" style={{ color: 'var(--amber)' }}>Puedes perderlo</span>
        {risk.slice(0, 6).map((c) => (<div key={c.id} className="row"><Chip tone="warn">perdible</Chip><span style={{ fontSize: '0.85rem' }}>{collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}</span></div>))}</>)}
      <hr className="sep" />
      <span className="eyebrow">Objetivo 100 %</span>
      <div className="row" style={{ justifyContent: 'space-between' }}><span>Logros</span><b>{o.ach.done}/{o.ach.total}</b></div><Meter value={o.ach.done} max={o.ach.total} />
      <div className="row" style={{ justifyContent: 'space-between' }}><span>Elementos</span><b>{o.items.done}/{o.items.total}</b></div><Meter value={o.items.done} max={o.items.total} />
    </div>
  );
}
