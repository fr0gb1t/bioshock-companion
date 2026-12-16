import { tr } from '../i18n';
import { LayoutGroup, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { eventTitle } from '../engine/select';
import { Chip, Meter, Plate } from '../ui/kit';
import { atRiskItems, exitRisk, lostNow, currentLevel, levelObjectives, levelProgress, nextObjectives, overall, recent } from '../ui/stats';
import { useView } from '../ui/useView';
import { collectibleVisibility, maskedName } from '../engine/select';
import { evaluatePlan } from '../engine/plan';
import { habitsFor } from './Habits';
import { useBrake } from '../ui/useBrake';
import { StopAlerts } from '../ui/StopAlerts';

export function Home() {
  const v = useView(); const { mark, goTo, brake } = useBrake(v);
  if (!v) return null;
  const lvl = currentLevel(v); const prog = levelProgress(v, lvl.id); const o = overall(v);
  const next = nextObjectives(v, 4); const risk = atRiskItems(v); const habits = habitsFor(v).filter((x) => !x.p.complete).slice(0, 4); const leaving = exitRisk(v); const lost = lostNow(v); const rec = recent(v, 5);
  const plan = evaluatePlan(v.cat.achievements, v.save.config);
  const excluded = plan.items.filter((i) => i.reach === 'excluded').length;
  const noReturn = levelObjectives(v, lvl.id).filter((x) => x.kind === 'warning' && x.noReturn);
  return (
    <LayoutGroup>
      <h1>{tr('Centro de operaciones', 'Operations hub')}</h1>
      <p className="lede">{tr('Todo lo que necesitas saber ahora mismo, sin adelantarte a lo que Rapture todavía no te ha mostrado.', 'Everything you need to know right now, without getting ahead of what Rapture has not shown you yet.')}</p>
      <StopAlerts />
      <div className="grid">
        <Plate fan>
          <span className="eyebrow">{tr('¿Dónde estoy?', 'Where am I?')}</span>
          <h2>{lvl.nameEs}</h2>
          <label className="row" style={{ marginTop: '0.6rem' }}><span className="dim">{tr('Cambiar nivel', 'Change level')}</span>
            <select value={lvl.id} onChange={(e) => goTo(e.target.value)} aria-label={tr('Nivel actual', 'Current level')}>
              {v.cat.levels.filter((l) => v.ctx.mode === 'unrestricted' || l.order <= Math.max(v.ctx.phase, 1) + 1 || l.id === lvl.id).map((l) => <option key={l.id} value={l.id}>{l.order}. {l.nameEs}</option>)}
            </select></label>
          <p className="dim" style={{ marginTop: '0.6rem' }}>{lvl.returnable === 'no' ? tr('No se puede volver tras completarlo.', 'You cannot return after completing it.') : tr('Se puede volver más adelante.', 'You can return later.')}</p>
        </Plate>
        <Plate>
          <span className="eyebrow">{tr('¿Qué debería hacer ahora?', 'What should I do now?')}</span>
          {next.length === 0 ? <p className="dim">{tr('No hay objetivos principales pendientes aquí. Revisa la', 'No main objectives pending here. Check the')} <Link to="/guia">{tr('guía', 'guide')}</Link>.</p> :
            <div className="stack" style={{ marginTop: '0.5rem' }}>{next.map((x) => (
              <motion.div layout key={x.id} className="row" style={{ alignItems: 'flex-start' }}>
                <button className="btn" onClick={() => mark(x.id, true)}>{tr('Hecho', 'Done')}</button><span style={{ flex: 1 }}>{x.title}</span></motion.div>))}</div>}
        </Plate>
        <Plate>
          <span className="eyebrow">{tr('¿Qué me falta en esta zona?', 'What am I missing in this area?')}</span>
          <Meter value={prog.picked} max={prog.total} label={tr('Progreso del nivel', 'Level progress')} />
          <p style={{ marginTop: '0.5rem' }}><b>{prog.total - prog.picked}</b> {tr(`elementos pendientes de ${prog.total}.`, `items pending out of ${prog.total}.`)}</p>
          <Link className="btn" to="/coleccionables">{tr('Ver archivo', 'Open archive')}</Link>
        </Plate>
        <Plate>
          <span className="eyebrow" style={{ color: risk.length || noReturn.length ? 'var(--amber)' : undefined }}>{tr('¿Hay algo que pueda perder?', 'Is there anything I can miss?')}</span>
          {noReturn.map((w) => <p key={w.id} style={{ marginTop: '0.5rem' }}><Chip tone="bad">{tr('sin retorno', 'no return')}</Chip> {w.detail}</p>)}
          {risk.length === 0 && noReturn.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>{tr('Nada perdible pendiente en este nivel.', 'Nothing missable pending in this level.')}</p> :
            risk.map((c) => <p key={c.id} style={{ margin: '0.4rem 0 0' }}><Chip tone="warn">{tr('perdible', 'missable')}</Chip> {collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}{c.missableNote ? <span className="dim"> — {c.missableNote}</span> : null}</p>)}
                {leaving.length > 0 && <div role="alert" className="stack" style={{ marginTop: '0.8rem' }}>
          <p style={{ margin: 0 }}><Chip tone="bad">{tr('antes de salir', 'before leaving')}</Chip> {tr('Si dejas', 'If you leave')} <b>{lvl.nameEs}</b> {leaving.length === 1 ? tr('ahora, perderás este elemento', 'now, you will lose this item') : tr(`ahora, perderás estos ${leaving.length} elementos`, `now, you will lose these ${leaving.length} items`)}{lvl.returnable === 'no' ? tr(' (el nivel no tiene retorno)', ' (there is no way back to the level)') : tr(' (no se pueden recuperar)', ' (they cannot be recovered)')}:</p>
          <ul style={{ margin: 0 }}>{leaving.map((c) => <li key={c.id}>{collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}</li>)}</ul>
        </div>}
        {lost.length > 0 && <div className="stack" style={{ marginTop: '0.8rem' }}>
          <p style={{ margin: 0 }}><Chip tone="bad">{tr('ya perdidos', 'already lost')}</Chip> {lost.length} {tr('elemento(s) que dejaste atrás', 'item(s) you left behind')}{v.save.config.edition === 'original' ? '' : tr(' (podrías recuperarlos en Nueva Partida+)', ' (you may recover them in New Game+)')}. <Link to="/coleccionables?st=lost">{tr('Verlos', 'View them')}</Link></p>
        </div>}
        </Plate>
        <Plate>
          <span className="eyebrow">{tr('Rutinas pendientes', 'Pending routines')}</span>
          {habits.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>{tr('No tienes rutinas pendientes.', 'You have no pending routines.')}</p> :
            <div className="stack" style={{ marginTop: '0.5rem' }}>{habits.map(({ h, p }) => (
              <div key={h.id}><div className="row" style={{ justifyContent: 'space-between' }}><span>{h.title}</span><b>{p.done}/{p.total}</b></div><Meter value={p.done} max={Math.max(p.total, 1)} label={h.title} /></div>))}</div>}
          <Link className="btn" to="/rutinas" style={{ marginTop: '0.6rem' }}>{tr('Abrir rutinas', 'Open routines')}</Link>
        </Plate>
        <Plate>
          <span className="eyebrow">{tr('Mi objetivo del 100 %', 'My 100% goal')}</span>
          <div className="stack" style={{ marginTop: '0.5rem' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><span>{tr('Logros confirmados', 'Confirmed achievements')}</span><b>{o.ach.done}/{o.ach.total}</b></div><Meter value={o.ach.done} max={o.ach.total} />
            <div className="row" style={{ justifyContent: 'space-between' }}><span>{tr('Elementos obtenidos', 'Items collected')}</span><b>{o.items.done}/{o.items.total}</b></div><Meter value={o.items.done} max={o.items.total} />
            <p className="dim" style={{ fontSize: '0.85rem' }}>{o.ach.met > 0 ? tr(`${o.ach.met} logro(s) con requisitos cumplidos: confírmalos en Steam. `, `${o.ach.met} achievement(s) with requirements met: confirm them on Steam. `) : ''}{tr(`Con tu configuración: ${excluded} logro(s) excluido(s) y ${plan.runsNeeded} partida(s) necesaria(s) en total.`, `With your setup: ${excluded} achievement(s) excluded and ${plan.runsNeeded} playthrough(s) needed in total.`)}</p>
          </div>
        </Plate>
        <Plate>
          <span className="eyebrow">{tr('Descubierto recientemente', 'Recently discovered')}</span>
          {rec.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>{tr('Todavía no has descubierto nada. Escucha una entrada de diario y marca «escuchado».', 'You have not discovered anything yet. Listen to a diary and mark it as “heard”.')}</p> :
            <ul style={{ paddingLeft: '1.1rem' }}>{rec.map((r) => { const e = v.cat.events.find((x) => x.id === r.eventId)!; return <motion.li layout key={r.eventId}><Link to={`/cronologia?e=${e.id}`}>{eventTitle(e, v.ctx)}</Link></motion.li>; })}</ul>}
        </Plate>
      </div>
      {brake}
    </LayoutGroup>
  );
}
