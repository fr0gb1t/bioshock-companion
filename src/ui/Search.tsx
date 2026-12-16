import { tr } from '../i18n';
import { categoryLabel } from '../i18n/labels';
import { AnimatePresence, motion } from 'motion/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sourceKeyOf } from '../engine/derive';
import { applicable } from './stats';
import { achievementRevealed, collectibleVisibility, eventTitle, maskedName, visibleEvents } from '../engine/select';
import { useView } from './useView';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Búsqueda global (Ctrl/⌘+K). Respeta el modo de spoilers: nunca indexa nombres ocultos. */
export function Search({ open, onClose }: { open: boolean; onClose: () => void }) {
  const view = useView(); const nav = useNavigate(); const [q, setQ] = useState(''); const dq = useDeferredValue(q);
  const inp = useRef<HTMLInputElement>(null); const opener = useRef<HTMLElement | null>(null); const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!open) return; opener.current = document.activeElement as HTMLElement; setQ(''); setIdx(0);
    const t = setTimeout(() => inp.current?.focus(), 30);
    return () => { clearTimeout(t); opener.current?.focus?.(); };
  }, [open]);
  useEffect(() => setIdx(0), [dq]);
  useEffect(() => { document.getElementById(`sr-${idx}`)?.scrollIntoView?.({ block: 'nearest' }); }, [idx]);
  const results = useMemo(() => {
    if (!view || dq.trim().length < 2) return [];
    const n = norm(dq); const { cat, ctx } = view; const out: { id: string; label: string; kind: string; to: string }[] = [];
    for (const c of applicable(view)) {
      const vis = collectibleVisibility(c, ctx, ctx.done.has(sourceKeyOf(c)) || ctx.done.has(`collectible:${c.id}`));
      if (vis === 'hidden') continue;
      const label = vis === 'masked' ? maskedName(c) : c.nameEs;
      if (norm(label + (vis === 'full' ? c.nameEn : '')).includes(n)) out.push({ id: c.id, label, kind: categoryLabel(c.category), to: `/coleccionables?q=${encodeURIComponent(label)}` });
    }
    for (const a of cat.achievements.filter((x) => x.editions.includes(view.save.config.edition))) if (achievementRevealed(a, ctx, ctx.done.has(`achievement-confirmed:${a.id}`)) && norm(`${a.nameEs} ${a.nameEn}`).includes(n)) out.push({ id: a.id, label: a.nameEs, kind: tr('logro', 'achievement'), to: `/logros?q=${encodeURIComponent(a.nameEs)}` });
    for (const e of visibleEvents(cat.events, ctx)) if (norm(eventTitle(e, ctx)).includes(n)) out.push({ id: e.id, label: eventTitle(e, ctx), kind: tr('evento', 'event'), to: `/cronologia?e=${e.id}` });
    return out.slice(0, 40);
  }, [view, dq]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label={tr('Búsqueda', 'Search panel')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgb(4 13 18 / 0.8)', display: 'grid', alignItems: 'start', justifyItems: 'center', paddingTop: '12vh' }} onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); } else if (e.key === 'Enter' && results[idx]) { nav(results[idx]!.to); onClose(); } else if (e.key === 'Tab') { e.preventDefault(); inp.current?.focus(); } }}>
          <motion.div className="plate" style={{ width: 'min(680px, 92vw)' }} initial={{ y: -20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()}>
            <input ref={inp} type="search" role="combobox" aria-expanded={results.length > 0} aria-controls="search-list" aria-activedescendant={results[idx] ? `sr-${idx}` : undefined} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Buscar entradas de diario, plásmidos, logros, eventos…', 'Search diaries, plasmids, achievements, events…')} aria-label={tr('Buscar', 'Search')} style={{ width: '100%' }} />
            <ul id="search-list" role="listbox" aria-label={tr('Resultados', 'Results')} style={{ listStyle: 'none', padding: 0, margin: '0.6rem 0 0', maxHeight: '50vh', overflowY: 'auto' }}>
              {results.map((r, i) => (<li key={r.kind + r.id} id={`sr-${i}`} role="option" aria-selected={i === idx}><button tabIndex={-1} className="nav" style={{ display: 'flex', width: '100%', justifyContent: 'space-between', fontSize: '0.9rem', textTransform: 'none', letterSpacing: 0, padding: '0.5rem', background: i === idx ? 'rgb(201 162 75 / 0.18)' : 'none' }} onClick={() => { nav(r.to); onClose(); }}><span>{r.label}</span><span className="chip">{r.kind}</span></button></li>))}
              {dq.trim().length >= 2 && results.length === 0 && <li className="dim" style={{ padding: '0.5rem' }}>{tr('Sin resultados entre lo que ya puedes ver.', 'No results among what you can already see.')}</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
