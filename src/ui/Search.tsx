import { AnimatePresence, motion } from 'motion/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sourceKeyOf } from '../engine/derive';
import { achievementRevealed, collectibleVisibility, eventTitle, maskedName, visibleEvents } from '../engine/select';
import { useView } from './useView';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Búsqueda global (Ctrl/⌘+K). Respeta el modo de spoilers: nunca indexa nombres ocultos. */
export function Search({ open, onClose }: { open: boolean; onClose: () => void }) {
  const view = useView(); const nav = useNavigate(); const [q, setQ] = useState(''); const dq = useDeferredValue(q);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => inp.current?.focus(), 30); } }, [open]);
  const results = useMemo(() => {
    if (!view || dq.trim().length < 2) return [];
    const n = norm(dq); const { cat, ctx } = view; const out: { id: string; label: string; kind: string; to: string }[] = [];
    for (const c of cat.collectibles) {
      const vis = collectibleVisibility(c, ctx, ctx.done.has(sourceKeyOf(c)) || ctx.done.has(`collectible:${c.id}`));
      if (vis === 'hidden') continue;
      const label = vis === 'masked' ? maskedName(c) : c.nameEs;
      if (norm(label + (vis === 'full' ? c.nameEn : '')).includes(n)) out.push({ id: c.id, label, kind: c.category, to: `/coleccionables?q=${encodeURIComponent(label)}` });
    }
    for (const a of cat.achievements) if (achievementRevealed(a, ctx, ctx.done.has(`achievement-confirmed:${a.id}`)) && norm(a.nameEn).includes(n)) out.push({ id: a.id, label: a.nameEn, kind: 'logro', to: `/logros?q=${encodeURIComponent(a.nameEn)}` });
    for (const e of visibleEvents(cat.events, ctx)) if (norm(eventTitle(e, ctx)).includes(n)) out.push({ id: e.id, label: eventTitle(e, ctx), kind: 'evento', to: `/cronologia?e=${e.id}` });
    return out.slice(0, 40);
  }, [view, dq]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Búsqueda" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgb(4 13 18 / 0.8)', display: 'grid', alignItems: 'start', justifyItems: 'center', paddingTop: '12vh' }} onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
          <motion.div className="plate" style={{ width: 'min(680px, 92vw)' }} initial={{ y: -20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()}>
            <input ref={inp} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar diarios, plásmidos, logros, eventos…" aria-label="Buscar" style={{ width: '100%' }} />
            <ul style={{ listStyle: 'none', padding: 0, margin: '0.6rem 0 0', maxHeight: '50vh', overflowY: 'auto' }}>
              {results.map((r) => (<li key={r.kind + r.id}><button className="nav" style={{ display: 'flex', width: '100%', justifyContent: 'space-between', fontSize: '0.9rem', textTransform: 'none', letterSpacing: 0, padding: '0.5rem' }} onClick={() => { nav(r.to); onClose(); }}><span>{r.label}</span><span className="chip">{r.kind}</span></button></li>))}
              {dq.trim().length >= 2 && results.length === 0 && <li className="dim" style={{ padding: '0.5rem' }}>Sin resultados entre lo que ya puedes ver.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
