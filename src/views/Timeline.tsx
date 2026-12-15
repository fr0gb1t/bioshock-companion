import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { HistoricalEvent } from '../domain/types';
import { eventTitle, visibleCharacters, visibleEvents } from '../engine/select';
import { Chip, Plate, Reveal } from '../ui/kit';
import { useView, type View } from '../ui/useView';

const LEVEL_ES: Record<string, string> = { unknown: 'Desconocido', partial: 'Parcialmente descubierto', interpreted: 'Interpretación inicial', expanded: 'Ampliado', reinterpreted: 'Reinterpretado', confirmed: 'Confirmado', understood: 'Completamente comprendido' };
const CERT: Record<string, string> = { exact: 'Fecha exacta', approximate: 'Aproximada', interval: 'Intervalo', relative: 'Orden relativo', unknown: 'Sin fecha' };

export function EventCard({ e, v, open, onToggle }: { e: HistoricalEvent; v: View; open: boolean; onToggle: () => void }) {
  const k = v.ctx.knowledge.get(e.id); const unrestricted = v.ctx.mode === 'unrestricted';
  const cur = e.interpretations.find((i) => i.id === k?.activeInterpretationId);
  const prev = e.interpretations.find((i) => i.id === k?.previousInterpretationId);
  const sources = [...v.cat.collectibles.filter((c) => c.reveals.some((r) => r.eventId === e.id)), ...v.cat.objectives.filter((o) => o.reveals.some((r) => r.eventId === e.id))];
  const found = sources.filter((s) => ('diary' in s || 'category' in s) ? v.ctx.done.has(('category' in s && s.category === 'audio-diary') ? `diary-heard:${s.id}` : `collectible:${s.id}`) : v.ctx.done.has(`objective:${s.id}`));
  const seen = new Set(visibleCharacters(v.cat.characters, v.ctx).map((c) => c.id));
  const chars = e.characters.filter((id) => seen.has(id)).map((id) => v.cat.characters.find((c) => c.id === id)).filter(Boolean);
  return (
    <Plate className="node" flat>
      <button onClick={onToggle} aria-expanded={open} className="plain-btn">
        <div className="row" style={{ justifyContent: 'space-between' }}><span className="eyebrow">{e.date.display}</span>{k ? <Chip tone={k.level === 'reinterpreted' ? 'bad' : k.complete ? 'good' : ''}>{LEVEL_ES[k.level]}</Chip> : <Chip>No descubierto</Chip>}</div>
        <h3>{eventTitle(e, v.ctx)}</h3>
      </button>
      <Reveal open={open}>
        <div className="stack" style={{ marginTop: '0.6rem' }}>
          <div className="row" style={{ gap: '0.35rem' }}><Chip>{CERT[e.date.certainty]}</Chip>{e.place && <Chip>{e.place}</Chip>}{e.verification !== 'verified' && <Chip tone="warn">{e.verification === 'probable' ? 'fuente única / probable' : 'no verificado'}</Chip>}{e.offGame && <Chip>fuera del juego</Chip>}</div>
          {cur && <p className="voice"><b>{cur.title}.</b> {cur.text}</p>}
          {prev && cur && (<><div className="before"><span className="eyebrow">Lo que creías antes</span><div>{prev.text}</div></div>{cur.whatChanged && <div className="diff"><span className="eyebrow">Qué cambió</span><div>{cur.whatChanged}</div></div>}</>)}
          {!cur && !k && unrestricted && <p className="dim">Aún no lo has descubierto en tu partida.</p>}
          {chars.length > 0 && <div className="m"><b>Personajes:</b> {chars.map((c, i) => <span key={c!.id}>{i ? ' · ' : ''}<Link to={`/personajes?c=${c!.id}`}>{c!.nameEs}</Link></span>)}</div>}
          {found.length > 0 && <div className="m"><b>Descubierto mediante:</b> {found.map((s, i) => <span key={s.id}>{i ? ' · ' : ''}{'nameEs' in s ? s.nameEs : s.title}</span>)}</div>}
          {e.note && <div className="m dim">Nota de fuentes: {e.note}</div>}
        </div>
      </Reveal>
    </Plate>
  );
}

export function Timeline() {
  const v = useView(); const [sp, setSp] = useSearchParams(); const sel = sp.get('e'); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sel) ref.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [sel]);
  if (!v) return null;
  const list = visibleEvents(v.cat.events, v.ctx).sort((a, b) => a.chronoOrder - b.chronoOrder);
  const known = list.filter((e) => v.ctx.knowledge.has(e.id)).length;
  return (
    <>
      <h1>Cronología histórica</h1>
      <p className="lede">La historia real de Rapture, ordenada por cuándo ocurrió, no por cuándo la descubriste. Cada fragmento que encuentras se inserta en su lugar. Reconstruidos: <b>{known}</b> de {v.cat.events.length}.</p>
      {list.length === 0 && <Plate><p className="voice">Todavía no sabes nada del pasado de Rapture. Escucha un diario y márcalo como escuchado: la historia empezará a reconstruirse aquí.</p></Plate>}
      <LayoutGroup>
        <div className="tl">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((e) => {
              const hot = v.ctx.knowledge.get(e.id)?.level === 'reinterpreted';
              return (
                <motion.div key={e.id} layout ref={sel === e.id ? ref : undefined} className={`node ${hot ? 'hot' : ''}`}
                  initial={{ opacity: 0, x: -24, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -24, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
                  <EventCard e={e} v={v} open={sel === e.id} onToggle={() => { const n = new URLSearchParams(sp); if (sel === e.id) n.delete('e'); else n.set('e', e.id); setSp(n, { replace: true }); }} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </>
  );
}
