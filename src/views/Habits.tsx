import { tr } from '../i18n';
import { LayoutGroup } from 'motion/react';
import { Link } from 'react-router-dom';
import { HABITS, counterTick, stepTick, type Habit } from '../data/habits';
import { categoryItems, counterValue, habitApplies, habitProgress, stepDone } from '../engine/habits';
import { collectibleVisibility, maskedName } from '../engine/select';
import { useGame } from '../store/useGame';
import { Check, Chip, Meter, Plate } from '../ui/kit';
import { isPicked } from '../ui/stats';
import { useView, type View } from '../ui/useView';

const progressOf = (v: View, h: Habit) => habitProgress(h, v.ctx.done, v.cat.collectibles, v.save.config.edition, (c) => isPicked(v, c));

/** Rutinas aplicables a la edición, con su avance; las incompletas primero. */
export function habitsFor(v: View) {
  return HABITS.filter((h) => habitApplies(h, v.cat.achievements, v.save.config.edition))
    .map((h) => ({ h, p: progressOf(v, h) }))
    .sort((a, b) => Number(a.p.complete) - Number(b.p.complete));
}

function Achs({ v, h }: { v: View; h: Habit }) {
  const unrestricted = v.save.config.spoilers === 'unrestricted';
  const list = h.achievementIds.map((id) => v.cat.achievements.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a && a.editions.includes(v.save.config.edition));
  return <div className="row" style={{ gap: '0.35rem' }}>{list.map((a) => <Chip key={a.id}>{a.spoilerLevel === 0 || unrestricted ? a.nameEs : tr('Logro oculto', 'Hidden achievement')}</Chip>)}</div>;
}

function Counter({ v, h, target, unit }: { v: View; h: Habit; target: number; unit: string }) {
  const { toggleMany } = useGame.getState();
  const n = counterValue(v.ctx.done, h.id, target);
  const add = (by: number) => toggleMany(Array.from({ length: Math.min(by, target - n) }, (_, i) => ({ kind: 'habit' as const, id: counterTick(h.id, n + 1 + i), on: true })));
  const remove = () => n > 0 && toggleMany([{ kind: 'habit', id: counterTick(h.id, n), on: false }]);
  return (
    <div className="row" style={{ alignItems: 'center', gap: '0.5rem' }}>
      <button className="btn ghost" onClick={remove} disabled={n === 0} aria-label={tr(`Restar uno a ${h.title}`, `Subtract one from ${h.title}`)}>−1</button>
      <b aria-live="polite" style={{ minWidth: '5.5ch', textAlign: 'center' }}>{n} / {target}</b>
      <button className="btn" onClick={() => add(1)} disabled={n >= target} aria-label={tr(`Sumar uno a ${h.title}`, `Add one to ${h.title}`)}>+1</button>
      <button className="btn ghost" onClick={() => add(5)} disabled={n >= target} aria-label={tr(`Sumar cinco a ${h.title}`, `Add five to ${h.title}`)}>+5</button>
      <span className="dim">{unit}</span>
    </div>
  );
}

function Body({ v, h }: { v: View; h: Habit }) {
  const { toggle } = useGame.getState(); const t = h.tracker;
  if (t.type === 'counter') return <Counter v={v} h={h} target={t.target} unit={t.unit} />;
  if (t.type === 'steps') return <ul style={{ padding: 0, margin: 0, listStyle: 'none' }}>{t.steps.map((s) => (
    <li key={s.id} className="row" style={{ gap: '0.5rem' }}><Check checked={stepDone(v.ctx.done, h.id, s.id)} onChange={(on) => toggle('habit', stepTick(h.id, s.id), on)} label={`${h.title}: ${s.label}`} /><span>{s.label}</span></li>))}</ul>;
  if (t.type === 'per-collectible') return <ul style={{ padding: 0, margin: 0, listStyle: 'none' }}>{categoryItems(v.cat.collectibles, t.category, v.save.config.edition)
    .filter((c) => collectibleVisibility(c, v.ctx, false) !== 'hidden').map((c) => { const name = collectibleVisibility(c, v.ctx, false) === 'masked' ? maskedName(c) : c.nameEs; return (
      <li key={c.id} className="row" style={{ gap: '0.5rem' }}><Check checked={stepDone(v.ctx.done, h.id, c.id)} onChange={(on) => toggle('habit', stepTick(h.id, c.id), on)} label={`${name}: ${t.stepLabel}`} /><span>{name}</span></li>); })}</ul>;
  return <p className="dim" style={{ margin: 0 }}>{tr('Se actualiza al marcar los coleccionables en el', 'It updates when you mark collectibles in the')} <Link to={`/coleccionables?cat=${t.category}`}>{tr('archivo', 'archive')}</Link>.</p>;
}

export function Habits() {
  const v = useView(); if (!v) return null;
  const rows = habitsFor(v);
  return (
    <>
      <h1>{tr('Rutinas', 'Routines')}</h1>
      <p className="lede">{tr('Tareas que conviene ir haciendo durante toda la partida para ciertos logros. Marca aquí el avance de cada una; se puede deshacer.', 'Tasks worth doing throughout the whole playthrough for certain achievements. Track each one here; you can undo.')}</p>
      <LayoutGroup><div className="grid">{rows.map(({ h, p }) => (
        <Plate key={h.id}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}><h2 style={{ margin: 0 }}>{h.title}</h2>{p.complete && <Chip tone="good">{tr('completa', 'complete')}</Chip>}</div>
          <p className="dim" style={{ margin: '0.4rem 0' }}>{h.reminder}</p>
          <Meter value={p.done} max={Math.max(p.total, 1)} label={tr(`Progreso de ${h.title}`, `Progress of ${h.title}`)} /><span className="dim" style={{ fontSize: '0.8rem' }}>{p.done}/{p.total}</span>
          <div style={{ margin: '0.6rem 0' }}><Body v={v} h={h} /></div>
          <Achs v={v} h={h} />
        </Plate>))}</div></LayoutGroup>
    </>
  );
}
