import { LayoutGroup, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { eventTitle } from '../engine/select';
import { useGame } from '../store/useGame';
import { Chip, Meter, Plate } from '../ui/kit';
import { atRiskItems, exitRisk, lostNow, currentLevel, levelObjectives, levelProgress, nextObjectives, overall, recent } from '../ui/stats';
import { useView } from '../ui/useView';
import { collectibleVisibility, maskedName } from '../engine/select';
import { evaluatePlan } from '../engine/plan';
import { habitsFor } from './Habits';
import { StopAlerts } from '../ui/StopAlerts';

export function Home() {
  const v = useView(); const { setCurrentLevel, toggle } = useGame.getState();
  if (!v) return null;
  const lvl = currentLevel(v); const prog = levelProgress(v, lvl.id); const o = overall(v);
  const next = nextObjectives(v, 4); const risk = atRiskItems(v); const habits = habitsFor(v).filter((x) => !x.p.complete).slice(0, 4); const leaving = exitRisk(v); const lost = lostNow(v); const rec = recent(v, 5);
  const plan = evaluatePlan(v.cat.achievements, v.save.config);
  const excluded = plan.items.filter((i) => i.reach === 'excluded').length;
  const noReturn = levelObjectives(v, lvl.id).filter((x) => x.kind === 'warning' && x.noReturn);
  return (
    <LayoutGroup>
      <h1>Centro de operaciones</h1>
      <p className="lede">Todo lo que necesitas saber ahora mismo, sin adelantarte a lo que Rapture todavía no te ha mostrado.</p>
      <StopAlerts />
      <div className="grid">
        <Plate fan>
          <span className="eyebrow">¿Dónde estoy?</span>
          <h2>{lvl.nameEs}</h2>
          <label className="row" style={{ marginTop: '0.6rem' }}><span className="dim">Cambiar nivel</span>
            <select value={lvl.id} onChange={(e) => setCurrentLevel(e.target.value)} aria-label="Nivel actual">
              {v.cat.levels.filter((l) => v.ctx.mode === 'unrestricted' || l.order <= Math.max(v.ctx.phase, 1) + 1 || l.id === lvl.id).map((l) => <option key={l.id} value={l.id}>{l.order}. {l.nameEs}</option>)}
            </select></label>
          <p className="dim" style={{ marginTop: '0.6rem' }}>{lvl.returnable === 'no' ? 'No se puede volver tras completarlo.' : 'Se puede volver más adelante.'}</p>
        </Plate>
        <Plate>
          <span className="eyebrow">¿Qué debería hacer ahora?</span>
          {next.length === 0 ? <p className="dim">No hay objetivos principales pendientes aquí. Revisa la <Link to="/guia">guía</Link>.</p> :
            <div className="stack" style={{ marginTop: '0.5rem' }}>{next.map((x) => (
              <motion.div layout key={x.id} className="row" style={{ alignItems: 'flex-start' }}>
                <button className="btn" onClick={() => toggle('objective', x.id, true)}>Hecho</button><span style={{ flex: 1 }}>{x.title}</span></motion.div>))}</div>}
        </Plate>
        <Plate>
          <span className="eyebrow">¿Qué me falta en esta zona?</span>
          <Meter value={prog.picked} max={prog.total} label="Progreso del nivel" />
          <p style={{ marginTop: '0.5rem' }}><b>{prog.total - prog.picked}</b> elementos pendientes de {prog.total}.</p>
          <Link className="btn" to="/coleccionables">Ver archivo</Link>
        </Plate>
        <Plate>
          <span className="eyebrow" style={{ color: risk.length || noReturn.length ? 'var(--amber)' : undefined }}>¿Hay algo que pueda perder?</span>
          {noReturn.map((w) => <p key={w.id} style={{ marginTop: '0.5rem' }}><Chip tone="bad">sin retorno</Chip> {w.detail}</p>)}
          {risk.length === 0 && noReturn.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>Nada perdible pendiente en este nivel.</p> :
            risk.map((c) => <p key={c.id} style={{ margin: '0.4rem 0 0' }}><Chip tone="warn">perdible</Chip> {collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}{c.missableNote ? <span className="dim"> — {c.missableNote}</span> : null}</p>)}
                {leaving.length > 0 && <div role="alert" className="stack" style={{ marginTop: '0.8rem' }}>
          <p style={{ margin: 0 }}><Chip tone="bad">antes de salir</Chip> Si dejas <b>{lvl.nameEs}</b> ahora, perderás {leaving.length === 1 ? 'este elemento' : `estos ${leaving.length} elementos`}{lvl.returnable === 'no' ? ' (el nivel no tiene retorno)' : ' (no se pueden recuperar)'}:</p>
          <ul style={{ margin: 0 }}>{leaving.map((c) => <li key={c.id}>{collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs}</li>)}</ul>
        </div>}
        {lost.length > 0 && <div className="stack" style={{ marginTop: '0.8rem' }}>
          <p style={{ margin: 0 }}><Chip tone="bad">ya perdidos</Chip> {lost.length} elemento(s) que dejaste atrás{v.save.config.edition === 'original' ? '' : ' (podrías recuperarlos en Nueva Partida+)'}. <Link to="/coleccionables?st=lost">Verlos</Link></p>
        </div>}
        </Plate>
        <Plate>
          <span className="eyebrow">Rutinas pendientes</span>
          {habits.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>No tienes rutinas pendientes.</p> :
            <div className="stack" style={{ marginTop: '0.5rem' }}>{habits.map(({ h, p }) => (
              <div key={h.id}><div className="row" style={{ justifyContent: 'space-between' }}><span>{h.title}</span><b>{p.done}/{p.total}</b></div><Meter value={p.done} max={Math.max(p.total, 1)} label={h.title} /></div>))}</div>}
          <Link className="btn" to="/rutinas" style={{ marginTop: '0.6rem' }}>Abrir rutinas</Link>
        </Plate>
        <Plate>
          <span className="eyebrow">Mi objetivo del 100 %</span>
          <div className="stack" style={{ marginTop: '0.5rem' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><span>Logros confirmados</span><b>{o.ach.done}/{o.ach.total}</b></div><Meter value={o.ach.done} max={o.ach.total} />
            <div className="row" style={{ justifyContent: 'space-between' }}><span>Elementos obtenidos</span><b>{o.items.done}/{o.items.total}</b></div><Meter value={o.items.done} max={o.items.total} />
            <p className="dim" style={{ fontSize: '0.85rem' }}>{o.ach.met > 0 ? `${o.ach.met} logro(s) con requisitos cumplidos: confírmalos en Steam. ` : ''}Con tu configuración: {excluded} logro(s) excluido(s) y {plan.runsNeeded} partida(s) necesaria(s) en total.</p>
          </div>
        </Plate>
        <Plate>
          <span className="eyebrow">Descubierto recientemente</span>
          {rec.length === 0 ? <p className="dim" style={{ marginTop: '0.5rem' }}>Todavía no has descubierto nada. Escucha un diario y marca «escuchado».</p> :
            <ul style={{ paddingLeft: '1.1rem' }}>{rec.map((r) => { const e = v.cat.events.find((x) => x.id === r.eventId)!; return <motion.li layout key={r.eventId}><Link to={`/cronologia?e=${e.id}`}>{eventTitle(e, v.ctx)}</Link></motion.li>; })}</ul>}
        </Plate>
      </div>
    </LayoutGroup>
  );
}
