import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { discoveryOrder } from '../engine/derive';
import { eventTitle } from '../engine/select';
import { Plate } from '../ui/kit';
import { useView } from '../ui/useView';

export function Discovery() {
  const v = useView(); if (!v) return null;
  const order = discoveryOrder(v.save, v.cat, v.save.config.edition);
  const nameOf = (key: string) => {
    const [kind, ...rest] = key.split(':'); const id = rest.join(':');
    if (kind === 'diary-heard') return `Diario: ${v.cat.collectibles.find((c) => c.id === id)?.nameEs ?? id}`;
    if (kind === 'objective') return v.cat.objectives.find((o) => o.id === id)?.title ?? id;
    if (kind === 'collectible') return v.cat.collectibles.find((c) => c.id === id)?.nameEs ?? id;
    return key;
  };
  return (
    <>
      <h1>Diario de descubrimiento</h1>
      <p className="lede">Lo que fuiste descubriendo, en el orden en que lo descubriste. Es tu propio diario de la partida.</p>
      {order.length === 0 && <Plate><p className="voice">Aún no hay entradas. Cada vez que descubras algo, quedará registrado aquí.</p></Plate>}
      <ol style={{ padding: 0, margin: 0, display: 'grid', gap: '0.8rem' }}>
        <AnimatePresence initial={false}>
          {order.map((d, i) => {
            const e = v.cat.events.find((x) => x.id === d.eventId); if (!e) return null;
            const link = [...v.cat.collectibles.flatMap((c) => c.reveals.map((r) => ({ ...r, src: c.id, key: c.category === 'audio-diary' ? `diary-heard:${c.id}` : `collectible:${c.id}` }))), ...v.cat.objectives.flatMap((o) => o.reveals.map((r) => ({ ...r, src: o.id, key: `objective:${o.id}` })))].find((r) => r.key === d.sourceKey && r.eventId === e.id);
            return (
              <motion.li key={d.eventId} layout style={{ listStyle: 'none' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}>
                <Plate flat>
                  <div className="row" style={{ justifyContent: 'space-between' }}><span className="eyebrow">Entrada {i + 1} · {nameOf(d.sourceKey)}</span><Link to={`/cronologia?e=${e.id}`} className="chip">{e.date.display}</Link></div>
                  <h3>{eventTitle(e, v.ctx)}</h3>
                  {link?.text && <p className="voice dim">{link.text}</p>}
                </Plate>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </>
  );
}
