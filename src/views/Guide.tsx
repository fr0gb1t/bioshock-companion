import { tr } from '../i18n';
import { categoryLabel } from '../i18n/labels';
import { Fragment } from 'react';
import { checkpointsFor } from '../engine/checkpoints';
import { AlertSwitch, InlineGate, StopAlerts } from '../ui/StopAlerts';
import { useBrake } from '../ui/useBrake';
import { LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Objective } from '../domain/types';
import { collectibleVisibility, eventTitle, maskedName } from '../engine/select';
import { ItemRow } from '../ui/ItemRow';
import { Check, Chip, Meter, Plate, Reveal } from '../ui/kit';
import { currentLevel, levelItems, levelObjectives, levelProgress, lostIds } from '../ui/stats';
import { useView } from '../ui/useView';

const pad = (n: number) => String(n).padStart(2, '0');

function ObjRow({ o, done, hideSideDetail, onMark }: { o: Objective; done: boolean; hideSideDetail: boolean; onMark: (id: string, on: boolean) => void }) {
  return (
    <motion.li layout className={`item ${done ? 'done' : ''}`} style={{ listStyle: 'none' }}>
      <Check checked={done} onChange={(on) => onMark(o.id, on)} label={o.title} />
      <div><div className="t">{o.title}</div>{o.detail && o.detail !== o.title && (o.kind !== 'side' || !hideSideDetail) && <div className="m">{o.detail}</div>}</div>
      <Chip tone={o.kind === 'side' ? '' : o.kind === 'warning' ? 'warn' : 'good'}>{{ main: tr('principal', 'main'), side: tr('secundario', 'side'), warning: tr('aviso', 'warning'), decision: tr('decisión', 'decision') }[o.kind]}</Chip>
    </motion.li>
  );
}

export function Guide() {
  const v = useView(); 
  const [sel, setSel] = useState<string | null>(null);
  const { mark, goTo, brake } = useBrake(v);
  if (!v) return null;
  const reach = Math.max(v.ctx.phase, 1);
  const unrestricted = v.save.config.spoilers === 'unrestricted';
  const lvl = v.cat.levels.find((l) => l.id === (sel ?? v.save.currentLevelId)) ?? currentLevel(v);
  const visibleLevels = v.cat.levels.filter((l) => unrestricted || l.order <= reach);
  const objs = levelObjectives(v, lvl.id).filter((o) => unrestricted || o.phase <= reach);
  const milestone = v.cat.objectives.find((o) => o.id.startsWith(`milestone-P${pad(lvl.order)}`));
  const warnings = objs.filter((o) => o.kind === 'warning');
  const mains = objs.filter((o) => o.kind !== 'warning' && !o.id.startsWith('milestone-'));
  const prog = levelProgress(v, lvl.id); const items = levelItems(v, lvl.id);
  const pending = prog.pending; const lost = lostIds(v); const missable = pending.filter((c) => c.missable && !lost.has(c.id));
  const done = milestone ? v.ctx.done.has(`objective:${milestone.id}`) : false;
  const known = v.cat.events.filter((e) => v.derived.knowledge.has(e.id) && e.safePhase < lvl.order).slice(-4);
  const newHere = v.cat.events.filter((e) => v.derived.knowledge.has(e.id) && e.safePhase === lvl.order);
  const reinterp = v.cat.events.map((e) => ({ e, k: v.derived.knowledge.get(e.id) })).filter(({ e, k }) => k?.previousInterpretationId && e.interpretations.find((i) => i.id === k.activeInterpretationId)?.requiresAny.some((s) => s === `objective:${milestone?.id}`));
  // Solo riesgos accionables: configuración sin comprometer (at-risk) o violación ya registrada. Los de otra dificultad pertenecen a otra partida.
  const violated = new Set([...v.ctx.done].filter((k) => k.startsWith('violation:')).map((k) => k.slice(10)));
  const relevantAch = v.cat.achievements.filter((a) => { const p = v.derived.achievements.get(a.id); return p && (p.state === 'at-risk' || (p.state === 'compromised' && a.restrictions.some((r) => violated.has(r.id)))); });
  return (
    <div className="split">
      <nav aria-label={tr('Niveles', 'Levels')} className="stack">
        {v.cat.acts.map((act) => { const ls = visibleLevels.filter((l) => l.actId === act.id); if (!ls.length) return null; return (
          <div key={act.id}><div className="eyebrow">{tr('Acto', 'Act')} {act.order}{unrestricted || act.revealPhase <= reach ? ` · ${act.title}` : ''}</div>
            {ls.map((l) => { const p = levelProgress(v, l.id); return (
              <button key={l.id} className="nav" style={{ display: 'grid', gridTemplateColumns: '1fr auto', justifyItems: 'start', width: '100%', fontSize: '0.85rem', textTransform: 'none', letterSpacing: 0, padding: '0.5rem 0.6rem', border: 0, background: l.id === lvl.id ? 'rgb(201 162 75 / 0.14)' : 'none' }} aria-current={l.id === lvl.id ? 'page' : undefined} onClick={() => setSel(l.id)}>
                <span>{l.order}. {l.nameEs}</span><span className="dim">{p.picked}/{p.total}</span><div style={{ gridColumn: '1 / -1', width: '100%' }}><Meter value={p.picked} max={p.total} label={tr(`Progreso de ${l.nameEs}`, `Progress of ${l.nameEs}`)} /></div></button>); })}
          </div>); })}
      </nav>
      <div className="stack" key={lvl.id}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><span className="eyebrow">{tr('Nivel', 'Level')} {lvl.order}</span><h1>{lvl.nameEs}</h1></div>
          <button className="btn" disabled={v.save.currentLevelId === lvl.id} onClick={() => goTo(lvl.id)}>{v.save.currentLevelId === lvl.id ? tr('Estás aquí', 'You are here') : tr('Estoy aquí', 'I am here')}</button>
        </div>
        {checkpointsFor(lvl.id).length > 0 ? <AlertSwitch on={v.save.config.alerts === true} /> : v.save.currentLevelId === lvl.id && <StopAlerts />}
        <Plate fan>
          <h2>{tr('Antes de comenzar', 'Before you start')}</h2>
          <p className="dim">{lvl.returnable === 'no' ? '⚠ ' + (lvl.noReturnNote ?? tr('No se puede volver tras completarlo.', 'You cannot return after completing it.')) : tr('Podrás volver a este nivel más adelante.', 'You will be able to return to this level later.')}</p>
          {known.length > 0 && <><div className="eyebrow">{tr('Lo que sabes hasta ahora', 'What you know so far')}</div><ul>{known.map((e) => <li key={e.id}><Link to={`/cronologia?e=${e.id}`}>{eventTitle(e, v.ctx)}</Link></li>)}</ul></>}
          {warnings.map((w) => <p key={w.id}><Chip tone="warn">{tr('aviso', 'warning')}</Chip> {w.detail}</p>)}
          {relevantAch.length > 0 && <><div className="eyebrow">{tr('Logros en riesgo con tu configuración', 'Achievements at risk with your setup')}</div><ul>{relevantAch.slice(0, 5).map((a) => <li key={a.id}><Link to="/logros">{a.spoilerLevel === 0 || unrestricted ? a.nameEs : tr('Logro secreto', 'Secret achievement')}</Link> — {v.derived.achievements.get(a.id)?.state === 'compromised' ? tr('comprometido', 'compromised') : tr('en riesgo', 'at risk')}</li>)}</ul></>}
        </Plate>
        <Plate flat>
          <h2>{tr('Durante el nivel', 'During the level')}</h2>
          <LayoutGroup><ul style={{ padding: 0, margin: 0 }}>{mains.map((o) => (
            <Fragment key={o.id}>
              {checkpointsFor(lvl.id).filter((cp) => cp.beforeObjective === o.id).map((cp) => <li key={cp.id} style={{ listStyle: 'none', margin: '0.6rem 0' }}><InlineGate cp={cp} v={v} /></li>)}
              <ObjRow onMark={mark} hideSideDetail={v.ctx.mode === 'discovery'} o={o} done={v.ctx.done.has(`objective:${o.id}`)} />
            </Fragment>
          ))}
          {checkpointsFor(lvl.id).filter((cp) => !mains.some((o) => o.id === cp.beforeObjective)).map((cp) => <li key={cp.id} style={{ listStyle: 'none', margin: '0.6rem 0' }}><InlineGate cp={cp} v={v} /></li>)}</ul></LayoutGroup>
          {items.length > 0 && <><div className="eyebrow" style={{ marginTop: '1rem' }}>{tr('Coleccionables y acciones', 'Collectibles and actions')} ({prog.picked}/{prog.total})</div>
            <LayoutGroup><ul style={{ padding: 0, margin: 0 }}>{items.map((c) => <ItemRow key={c.id} c={c} v={v} />)}</ul></LayoutGroup></>}
        </Plate>
        <Plate>
          <h2>{tr('Antes de abandonar el nivel', 'Before leaving the level')}</h2>
          {pending.length === 0 ? <p>{tr('Todo lo de este nivel está registrado. ✓', 'Everything in this level is recorded. ✓')}</p> : <>
            <p>{tr('Quedan', 'Still')} <b>{pending.length}</b> {tr('elementos sin marcar:', 'unmarked items:')} {Object.entries(pending.reduce<Record<string, number>>((m, c) => ({ ...m, [c.category]: (m[c.category] ?? 0) + 1 }), {})).map(([k, n]) => `${categoryLabel(k)}: ${n}`).join(', ')}.</p>
            {missable.length > 0 && <p><Chip tone="bad">{tr('perdibles', 'missable')}</Chip> {missable.map((c) => (collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs)).join(', ')}</p>}
            <p className="dim">{lvl.returnable === 'no' ? tr('Sin retorno: lo que falte aquí se pierde (hasta una nueva partida).', 'No return: whatever you miss here is lost (until a new game).') : tr('Se puede volver: lo no perdible podrá recuperarse más tarde.', 'You can return: anything not missable can be picked up later.')}</p></>}
          {warnings.filter((w) => w.noReturn).map((w) => <p key={w.id}><Chip tone="bad">{tr('sin retorno', 'no return')}</Chip> {w.detail}</p>)}
        </Plate>
        {milestone && (
          <Plate flat>
            <h2>{tr('Al completar el nivel', 'On completing the level')}</h2>
            <div className="row"><Check checked={done} onChange={(on) => mark(milestone.id, on)} label={tr('Nivel completado', 'Level completed')} /><span>{done ? tr('Nivel completado', 'Level completed') : tr('Marcar nivel como completado', 'Mark level as completed')}</span></div>
            <p className="dim" style={{ fontSize: '0.85rem' }}>{tr('Completar el nivel no marca sus coleccionables como obtenidos.', 'Completing the level does not mark its collectibles as collected.')}</p>
            <Reveal open={done}>
              <div className="stack">
                <div className="eyebrow">{tr('Nuevos acontecimientos en la cronología', 'New events in the timeline')}</div>
                {newHere.length === 0 ? <p className="dim">{tr('Ninguno todavía: escucha las entradas de diario para descubrirlos.', 'None yet: listen to the diaries to discover them.')}</p> : <ul>{newHere.map((e) => <li key={e.id}>{eventTitle(e, v.ctx)}</li>)}</ul>}
                {reinterp.length > 0 && <><div className="eyebrow">{tr('Reinterpretaciones', 'Reinterpretations')}</div>{reinterp.map(({ e }) => <div key={e.id} className="diff">{eventTitle(e, v.ctx)}: {tr('cambió lo que creías.', 'what you believed has changed.')} <Link to={`/cronologia?e=${e.id}`}>{tr('Ver', 'View')}</Link></div>)}</>}
              </div>
            </Reveal>
          </Plate>
        )}
      </div>
      {brake}
    </div>
  );
}
