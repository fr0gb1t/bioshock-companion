import { LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Achievement, AchievementState } from '../domain/types';
import { achievementRevealed, collectibleVisibility, maskedName } from '../engine/select';
import { evaluatePlan } from '../engine/plan';
import { useGame } from '../store/useGame';
import { Check, Chip, Meter, Plate, Reveal } from '../ui/kit';
import { useView, type View } from '../ui/useView';

const STATE: Record<AchievementState, [string, '' | 'warn' | 'bad' | 'good']> = {
  locked: ['Bloqueado', ''], 'in-progress': ['En progreso', ''], 'requirements-met': ['Requisitos cumplidos (confírmalo)', 'good'], confirmed: ['Confirmado en Steam', 'good'],
  'at-risk': ['En riesgo', 'warn'], compromised: ['Comprometido en esta partida', 'bad'], 'not-applicable': ['No aplicable a tu edición', ''],
};
const CAT: Record<string, string> = { story: 'Historia', cumulative: 'Acumulativos', collection: 'Coleccionables', difficulty: 'Dificultad', combat: 'Combate', research: 'Investigación', secret: 'Secretos', decision: 'Decisiones', restriction: 'Restricciones', 'edition-exclusive': 'Exclusivos Legacy' };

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
  const [label, tone] = STATE[p.state];
  return (
    <motion.li layout style={{ listStyle: 'none' }}>
      <Plate flat>
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <Icon a={a} locked={!confirmed} hide={!shown} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="plain-btn">
              <h3>{shown ? a.nameEn : 'Logro secreto'}</h3>
              <div className="dim" style={{ fontSize: '0.88rem' }}>{shown ? a.descriptionEn : 'Descúbrelo jugando, o cambia el modo de spoilers para verlo.'}</div>
            </button>
            <div className="row" style={{ gap: '0.35rem', margin: '0.4rem 0' }}>
              <Chip tone={tone}>{label}</Chip><Chip>{CAT[a.category] ?? a.category}</Chip>{a.missable && <Chip tone="warn">perdible</Chip>}
              {a.editions.length === 1 && <Chip tone="good">solo Legacy</Chip>}{a.globalPercent != null && shown && <Chip>{a.globalPercent}% jugadores</Chip>}
            </div>
            {shown && p.target > 0 && p.state !== 'not-applicable' && <div className="row"><div style={{ flex: 1 }}><Meter value={p.current} max={p.target} label={`Progreso de ${a.nameEn}`} /></div><span className="dim" style={{ fontSize: '0.8rem' }}>{p.current}/{p.target}</span></div>}
            <Reveal open={open && shown}>
              <div className="stack" style={{ marginTop: '0.6rem' }}>
                <div><span className="eyebrow">Cómo conseguirlo</span><p>{a.howTo}</p></div>
                {a.bestMoment && <div className="m"><b>Momento recomendado:</b> {a.bestMoment}</div>}
                {a.restrictions.length > 0 && <div><span className="eyebrow">Restricciones</span><ul>{a.restrictions.map((r) => <li key={r.id}>{r.label}</li>)}</ul></div>}
                {incompat.length > 0 && <div className="m"><b>No compatible en la misma partida con:</b> {incompat.map((x) => x!.nameEn).join(', ')}. <span className="dim">(Distinta dificultad: no verificado si Survivor sin Vita-Cámaras también otorga Brass Balls.)</span></div>}
                {p.missingIds.length > 0 && p.missingIds.length <= 8 && <div className="m"><b>Pendiente:</b> {p.missingIds.map((id) => { const c = v.cat.collectibles.find((x) => x.id === id); const label = c ? (collectibleVisibility(c, v.ctx, false) === 'full' ? c.nameEs : maskedName(c)) : id; return <Link key={id} to={`/coleccionables?q=${encodeURIComponent(label)}`} style={{ marginRight: '0.5rem' }}>{label}</Link>; })}</div>}
                {p.missingIds.length > 8 && <div className="m"><Link to="/coleccionables?st=pending">Ver {p.missingIds.length} elementos pendientes</Link></div>}
                {a.note && <div className="m dim">{a.note}</div>}
                <div className="m dim">Fuentes: {a.sources.map((s) => v.cat.sources.find((x) => x.id === s)).filter(Boolean).slice(0, 4).map((s, i) => <a key={s!.id} href={s!.url} target="_blank" rel="noreferrer">{i ? ', ' : ''}{new URL(s!.url).hostname}</a>)}</div>
              </div>
            </Reveal>
          </div>
          {p.state !== 'not-applicable' && (
            <label className="row" style={{ flexDirection: 'column', gap: '0.2rem', fontSize: '0.65rem' }}>
              <Check checked={confirmed} onChange={(on) => toggle('achievement-confirmed', a.id, on)} label={`Confirmar ${shown ? a.nameEn : 'logro'} como obtenido en Steam`} />
              <span className="dim">{confirmed && date ? new Date(date).toLocaleDateString() : 'Obtenido'}</span>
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
    if (q && !(shown ? a.nameEn.toLowerCase().includes(q) : false)) return false;
    return true;
  });
  const plan = evaluatePlan(v.cat.achievements, v.save.config);
  const counts = [...v.derived.achievements.values()].reduce<Record<string, number>>((m, a) => ({ ...m, [a.state]: (m[a.state] ?? 0) + 1 }), {});
  const applicable = [...v.derived.achievements.values()].filter((a) => a.state !== 'not-applicable').length;
  return (
    <>
      <h1>Archivo de logros</h1>
      <p className="lede">Edición: <b>{{ original: 'Original 2007', remastered: 'Remastered', legacy: 'Legacy 2026' }[v.save.config.edition]}</b>. «Requisitos cumplidos» no es lo mismo que «confirmado»: confirma tú en Steam.</p>
      <div className="grid" style={{ marginBottom: '1rem' }}>
        <Plate fan><span className="eyebrow">Confirmados</span><h2>{counts.confirmed ?? 0} / {applicable}</h2><Meter value={counts.confirmed ?? 0} max={applicable} /></Plate>
        <Plate><span className="eyebrow">Plan con tu configuración</span><p style={{ margin: '0.4rem 0' }}><b>{plan.runsNeeded}</b> partida(s) · {plan.items.filter((i) => i.reach === 'excluded').length} excluidos · {plan.items.filter((i) => i.reach === 'needs-action').length} requieren acción</p><Link to="/partidas">Cambiar configuración</Link></Plate>
        <Plate><span className="eyebrow">Estados</span><div className="row" style={{ gap: '0.3rem' }}>{(Object.keys(STATE) as AchievementState[]).filter((s) => counts[s]).map((s) => <Chip key={s} tone={STATE[s][1]}>{counts[s]} {STATE[s][0].split(' (')[0].toLowerCase()}</Chip>)}</div></Plate>
      </div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <input type="search" placeholder="Buscar logro…" value={sp.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} aria-label="Buscar logro" />
        <select value={cat} onChange={(e) => set('cat', e.target.value)} aria-label="Categoría">{<option value="">Todas las categorías</option>}{Object.entries(CAT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select value={st} onChange={(e) => set('st', e.target.value)} aria-label="Estado"><option value="">Todos los estados</option>{(Object.keys(STATE) as AchievementState[]).map((s) => <option key={s} value={s}>{STATE[s][0]}</option>)}</select>
      </div>
      <LayoutGroup><ul className="grid" style={{ padding: 0, margin: 0 }}>{list.map((a) => <Row key={a.id} a={a} v={v} />)}</ul></LayoutGroup>
    </>
  );
}
