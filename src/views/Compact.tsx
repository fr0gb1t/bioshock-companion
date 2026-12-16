import { tr } from '../i18n';
import { LangSwitch } from '../ui/LangSwitch';
import { LayoutGroup } from 'motion/react';
import { Link } from 'react-router-dom';
import { ItemRow } from '../ui/ItemRow';
import { Chip, Meter } from '../ui/kit';
import { useBrake } from '../ui/useBrake';
import { StopAlerts } from '../ui/StopAlerts';
import { atRiskItems, currentLevel, levelProgress, nextObjectives, overall } from '../ui/stats';
import { useView } from '../ui/useView';

/** Modo acompañante para segundo monitor/móvil: objetivo, próximos coleccionables, avisos y progreso. */
export function Compact() {
  const v = useView(); const { mark, brake } = useBrake(v); if (!v) return null;
  const lvl = currentLevel(v); const prog = levelProgress(v, lvl.id); const o = overall(v); const risk = atRiskItems(v);
  const items = prog.pending.slice(0, 6);
  return (
    <div className="stack compact">
      <div className="row" style={{ justifyContent: 'space-between' }}><div><span className="eyebrow">{tr('Nivel actual', 'Current level')}</span><h1 style={{ fontSize: "1.6rem" }}>{lvl.nameEs}</h1></div><div className="row"><LangSwitch /><Link className="btn ghost" to="/guia">{tr('Guía', 'Guide')}</Link></div></div>
      <StopAlerts />
      <Meter value={prog.picked} max={prog.total} label={tr('Progreso del nivel', 'Level progress')} /><span className="dim">{prog.picked}/{prog.total} · {tr('logros', 'achievements')} {o.ach.done}/{o.ach.total}</span>
      {nextObjectives(v, 2).map((x) => <div key={x.id} className="row"><button className="btn" onClick={() => mark(x.id, true)} aria-label={tr(`Completar ${x.title}`, `Complete ${x.title}`)}>✓</button><span style={{ flex: 1 }}>{x.title}</span></div>)}
      {risk.length > 0 && <div className="row">{risk.slice(0, 4).map((c) => <Chip key={c.id} tone="warn">⚠ {c.category === 'audio-diary' ? tr(`Entrada ${c.order ?? ''}`, `Diary ${c.order ?? ''}`) : c.nameEs}</Chip>)}</div>}
      <LayoutGroup><ul style={{ padding: 0, margin: 0 }}>{items.map((c) => <ItemRow key={c.id} c={c} v={v} />)}</ul></LayoutGroup>
      {brake}
    </div>
  );
}
