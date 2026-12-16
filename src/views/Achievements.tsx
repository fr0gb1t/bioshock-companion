import { tr } from '../i18n';
import { editionLabel, formatDate } from '../i18n/labels';
import { LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Achievement, AchievementState } from '../domain/types';
import { achievementRevealed, collectibleVisibility, maskedName } from '../engine/select';
import { evaluatePlan } from '../engine/plan';
import { useGame } from '../store/useGame';
import { Check, Chip, Meter, Plate, Reveal } from '../ui/kit';
import { useView, type View } from '../ui/useView';

type Tone = '' | 'warn' | 'bad' | 'good';
const states = (): Record<AchievementState, [string, Tone]> => ({
  locked: [tr('Bloqueado', 'Locked'), ''], 'in-progress': [tr('En progreso', 'In progress'), ''], 'requirements-met': [tr('Requisitos cumplidos (confírmalo)', 'Requirements met (confirm it)'), 'good'], confirmed: [tr('Confirmado en Steam', 'Confirmed on Steam'), 'good'],
  'at-risk': [tr('En riesgo', 'At risk'), 'warn'], compromised: [tr('Comprometido en esta partida', 'Compromised in this playthrough'), 'bad'], 'not-applicable': [tr('No aplicable a tu edición', 'Not applicable to your edition'), ''],
});
const categories = (): Record<string, string> => ({ story: tr('Historia', 'Story'), cumulative: tr('Acumulativos', 'Cumulative'), collection: tr('Coleccionables', 'Collectibles'), difficulty: tr('Dificultad', 'Difficulty'), combat: tr('Combate', 'Combat'), research: tr('Investigación', 'Research'), secret: tr('Secretos', 'Secrets'), decision: tr('Decisiones', 'Decisions'), restriction: tr('Restricciones', 'Restrictions'), 'edition-exclusive': tr('Exclusivos Legacy', 'Legacy exclusives') });

function Icon({ a, locked, hide }: { a: Achievement; locked: boolean; hide: boolean }) {
  const src = hide ? undefined : locked ? a.iconLocked : a.iconUnlocked;
  return src ? <img className={`ach-ico ${locked ? 'locked' : ''}`} src={src} alt="" width={56} height={56} loading="lazy" referrerPolicy="no-referrer" /> : <div className="ach-ico ph" aria-hidden="true">{hide ? '?' : '✦'}</div>;
}

function Row({ a, v }: { a: Achievement; v: View }) {
  const toggle = useGame((s) => s.toggle); const [open, setOpen] = useState(false);
  const p = v.derived.achievements.get(a.id)!; const confirmed = p.state === 'confirmed';
  const shown = achievementRevealed(a, v.ctx, confirmed);
  const date = v.save.achievementDates[a.id];
  const incompat = a.incompatibleWith.map((id) => v.cat.achievements.find((x) => x.id === id)).filter(Boolean);
  const [label, tone] = states()[p.state];
  return (
    <motion.li layout style={{ listStyle: 'none' }}>
      <Plate flat>
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <Icon a={a} locked={!confirmed} hide={!shown} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="plain-btn">
              <h3>{shown ? a.nameEs : tr('Logro secreto', 'Secret achievement')}</h3>
              {shown && a.nameEs !== a.nameEn && <p className="dim" style={{ fontSize: '0.8rem', margin: 0 }}>{tr('En Steam:', 'On Steam:')} {a.nameEn}</p>}
              <div className="dim" style={{ fontSize: '0.88rem' }}>{shown ? a.descriptionEs : tr('Descúbrelo jugando, o cambia el modo de spoilers para verlo.', 'Discover it by playing, or change the spoiler mode to see it.')}</div>
            </button>
            <div className="row" style={{ gap: '0.35rem', margin: '0.4rem 0' }}>
              <Chip tone={tone}>{label}</Chip><Chip>{categories()[a.category] ?? a.category}</Chip>{a.missable && <Chip tone="warn">{tr('perdible', 'missable')}</Chip>}
              {a.editions.length === 1 && <Chip tone="good">{tr('solo Legacy', 'Legacy only')}</Chip>}{a.globalPercent != null && shown && <Chip>{a.globalPercent}% {tr('jugadores', 'of players')}</Chip>}
            </div>
            {shown && p.target > 0 && p.state !== 'not-applicable' && <div className="row"><div style={{ flex: 1 }}><Meter value={p.current} max={p.target} label={tr(`Progreso de ${a.nameEs}`, `Progress of ${a.nameEs}`)} /></div><span className="dim" style={{ fontSize: '0.8rem' }}>{p.current}/{p.target}</span></div>}
            <Reveal open={open && shown}>
              <div className="stack" style={{ marginTop: '0.6rem' }}>
                <div><span className="eyebrow">{tr('Cómo conseguirlo', 'How to get it')}</span><p>{a.howTo}</p></div>
                {a.bestMoment && <div className="m"><b>{tr('Momento recomendado:', 'Recommended moment:')}</b> {a.bestMoment}</div>}
                {a.restrictions.length > 0 && <div><span className="eyebrow">{tr('Restricciones', 'Restrictions')}</span><ul>{a.restrictions.map((r) => <li key={r.id}>{r.label}</li>)}</ul></div>}
                {incompat.length > 0 && <div className="m"><b>{tr('No compatible en la misma partida con:', 'Not compatible in the same playthrough with:')}</b> {incompat.map((x) => x!.nameEs).join(', ')}.</div>}
                {p.missingIds.length > 0 && p.missingIds.length <= 8 && <div className="m"><b>{tr('Pendiente:', 'Pending:')}</b> {p.missingIds.map((id) => { if (id.startsWith('manual:')) return <span key={id}>{tr('confirmación manual', 'manual confirmation')}</span>; const c = v.cat.collectibles.find((x) => x.id === id); const label = c ? (collectibleVisibility(c, v.ctx, false) === 'full' ? c.nameEs : maskedName(c)) : id; return <Link key={id} to={`/coleccionables?q=${encodeURIComponent(label)}`} style={{ marginRight: '0.5rem' }}>{label}</Link>; })}</div>}
                {p.missingIds.length > 8 && <div className="m"><Link to="/coleccionables?st=pending">{tr(`Ver ${p.missingIds.length} elementos pendientes`, `View ${p.missingIds.length} pending items`)}</Link></div>}
                {a.note && <div className="m dim">{a.note}</div>}
                <div className="m dim">{tr('Fuentes:', 'Sources:')}{' '}{a.sources.map((s) => v.cat.sources.find((x) => x.id === s)).filter(Boolean).slice(0, 4).map((s, i) => <a key={s!.id} href={s!.url} target="_blank" rel="noreferrer">{i ? ', ' : ''}{new URL(s!.url).hostname}</a>)}</div>
              </div>
            </Reveal>
          </div>
          {p.state !== 'not-applicable' && (
            <label className="row" style={{ flexDirection: 'column', gap: '0.2rem', fontSize: '0.65rem' }}>
              <Check checked={confirmed} onChange={(on) => toggle('achievement-confirmed', a.id, on)} label={tr(`Confirmar ${shown ? a.nameEs : 'logro'} como obtenido en Steam`, `Confirm ${shown ? a.nameEs : 'achievement'} as earned on Steam`)} />
              <span className="dim">{confirmed && date ? formatDate(date) : tr('Obtenido', 'Earned')}</span>
            </label>
          )}
        </div>
      </Plate>
    </motion.li>
  );
}

export function Achievements() {
  const v = useView(); const [sp, setSp] = useSearchParams();
  if (!v) return null;
  const cat = sp.get('cat') ?? ''; const q = (sp.get('q') ?? '').toLowerCase(); const st = sp.get('st') ?? '';
  const set = (k: string, val: string) => { const n = new URLSearchParams(sp); if (val) n.set(k, val); else n.delete(k); setSp(n, { replace: true }); };
  const list = v.cat.achievements.filter((a) => {
    const p = v.derived.achievements.get(a.id)!; const shown = achievementRevealed(a, v.ctx, p.state === 'confirmed');
    if (cat && a.category !== cat) return false;
    if (st && p.state !== st) return false;
    if (q && !(shown ? `${a.nameEs} ${a.nameEn}`.toLowerCase().includes(q) : false)) return false;
    return true;
  });
  const plan = evaluatePlan(v.cat.achievements, v.save.config);
  const counts = [...v.derived.achievements.values()].reduce<Record<string, number>>((m, a) => ({ ...m, [a.state]: (m[a.state] ?? 0) + 1 }), {});
  const applicable = [...v.derived.achievements.values()].filter((a) => a.state !== 'not-applicable').length;
  return (
    <>
      <h1>{tr('Archivo de logros', 'Achievement archive')}</h1>
      <p className="lede">{tr('Edición:', 'Edition:')} <b>{editionLabel(v.save.config.edition)}</b>. {tr('«Requisitos cumplidos» no es lo mismo que «confirmado»: confirma tú en Steam.', '“Requirements met” is not the same as “confirmed”: confirm it yourself on Steam.')}</p>
      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Plate fan><span className="eyebrow">{tr('Confirmados', 'Confirmed')}</span><h2>{counts.confirmed ?? 0} / {applicable}</h2><Meter value={counts.confirmed ?? 0} max={applicable} /></Plate>
        <Plate><span className="eyebrow">{tr('Plan con tu configuración', 'Plan for your setup')}</span><p style={{ margin: '0.4rem 0' }}><b>{plan.runsNeeded}</b> {tr('partida(s)', 'playthrough(s)')} · {plan.items.filter((i) => i.reach === 'excluded').length} {plan.items.filter((i) => i.reach === 'excluded').length === 1 ? tr('excluido', 'excluded') : tr('excluidos', 'excluded')} · {plan.items.filter((i) => i.reach === 'needs-action').length} {plan.items.filter((i) => i.reach === 'needs-action').length === 1 ? tr('requiere acción', 'needs action') : tr('requieren acción', 'need action')}</p><Link to="/partidas">{tr('Cambiar configuración', 'Change setup')}</Link></Plate>
        <Plate><span className="eyebrow">{tr('Estados', 'States')}</span><div className="row" style={{ gap: '0.3rem' }}>{(Object.keys(states()) as AchievementState[]).filter((s) => counts[s]).map((s) => <Chip key={s} tone={states()[s][1]}>{states()[s][0].split(' (')[0]}: {counts[s]}</Chip>)}</div></Plate>
      </div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <input type="search" placeholder={tr('Buscar logro…', 'Search achievement…')} value={sp.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} aria-label={tr('Buscar logro', 'Search achievement')} />
        <select value={cat} onChange={(e) => set('cat', e.target.value)} aria-label={tr('Categoría', 'Category')}>{<option value="">{tr('Todas las categorías', 'All categories')}</option>}{Object.entries(categories()).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select value={st} onChange={(e) => set('st', e.target.value)} aria-label={tr('Estado', 'Status')}><option value="">{tr('Todos los estados', 'All states')}</option>{(Object.keys(states()) as AchievementState[]).map((s) => <option key={s} value={s}>{states()[s][0]}</option>)}</select>
      </div>
      <LayoutGroup><ul className="grid" style={{ padding: 0, margin: 0 }}>{list.map((a) => <Row key={a.id} a={a} v={v} />)}</ul></LayoutGroup>
    </>
  );
}
