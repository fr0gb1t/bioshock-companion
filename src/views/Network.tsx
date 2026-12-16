import { tr } from '../i18n';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { visibleCharacters, visibleRelations } from '../engine/select';
import { Chip, Plate } from '../ui/kit';
import { NARROW, NO_HOVER, useMedia } from '../ui/useMedia';
import { useView } from '../ui/useView';

/** Red de relaciones: disposición determinista en anillo (orden de fase) con nodos que aparecen al descubrirse. */
export function Network() {
  const v = useView(); const nav = useNavigate(); const calm = typeof document !== 'undefined' && (document.documentElement.dataset.fx === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches); const [hover, setHover] = useState<string | null>(null);
  const narrow = useMedia(NARROW); const noHover = useMedia(NO_HOVER); const touch = narrow || noHover; const [open, setOpen] = useState<string | null>(null);
  const chars = useMemo(() => (v ? visibleCharacters(v.cat.characters, v.ctx) : []), [v]);
  const rels = useMemo(() => (v ? visibleRelations(v.cat.relations, new Set(chars.map((c) => c.id)), v.ctx) : []), [v, chars]);
  if (!v) return null;
  if (touch && chars.length > 0) {
    const byId = new Map(chars.map((c) => [c.id, c]));
    return (
      <>
        <h1>{tr('Red de relaciones', 'Relationship web')}</h1>
        <p className="lede">{tr('Toca un personaje para ver con quién se relaciona. La red se construye con tu partida y respeta el modo de spoilers.', 'Tap a character to see who they are linked to. The web is built from your playthrough and respects the spoiler mode.')}</p>
        <ul className="net-list" style={{ padding: 0, margin: 0, listStyle: 'none' }}>
          {[...chars].sort((a, b) => a.safePhase - b.safePhase).map((c) => {
            const mine = rels.filter((r) => r.from === c.id || r.to === c.id); const isOpen = open === c.id;
            return (
              <li key={c.id} className="net-item">
                <button type="button" className="net-head" aria-expanded={isOpen} aria-controls={`net-${c.id}`} onClick={() => setOpen(isOpen ? null : c.id)}>
                  <span>{c.nameEs}</span><Chip>{mine.length} {mine.length === 1 ? tr('vínculo', 'link') : tr('vínculos', 'links')}</Chip>
                </button>
                {isOpen && (
                  <div id={`net-${c.id}`} className="net-body stack">
                    {mine.length === 0 ? <p className="dim" style={{ margin: 0 }}>{tr('Aún no se conocen vínculos.', 'No known links yet.')}</p> : (
                      <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>{mine.map((r) => { const other = byId.get(r.from === c.id ? r.to : r.from); return <li key={r.id}>{r.label}{other ? <> — <b>{other.nameEs}</b></> : null}</li>; })}</ul>)}
                    <Link className="btn" to={`/personajes?c=${c.id}`}>{tr('Ver ficha', 'View profile')}</Link>
                  </div>)}
              </li>);
          })}
        </ul>
      </>
    );
  }
  const W = 1000, H = 640, cx = W / 2, cy = H / 2;
  const sorted = [...chars].sort((a, b) => a.safePhase - b.safePhase);
  const pos = new Map(sorted.map((c, i) => { const ring = i % 2 === 0 ? 1 : 0.68; const ang = (i / Math.max(sorted.length, 1)) * Math.PI * 2 - Math.PI / 2; return [c.id, { x: cx + Math.cos(ang) * 400 * ring, y: cy + Math.sin(ang) * 250 * ring }]; }));
  return (
    <>
      <h1>{tr('Red de relaciones', 'Relationship web')}</h1>
      <p className="lede">{tr('Personajes y vínculos descubiertos hasta ahora. La red se construye con tu partida y respeta el modo de spoilers.', 'Characters and links discovered so far. The web is built from your playthrough and respects the spoiler mode.')}</p>
      {chars.length === 0 ? <Plate><p className="voice">{tr('La red está vacía. Descubre personajes para que aparezcan.', 'The web is empty. Discover characters to make them appear.')}</p></Plate> : (
        <Plate flat className="cover">
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={tr('Red de relaciones entre personajes', 'Web of relationships between characters')} style={{ width: '100%', height: 'auto', maxHeight: '70vh' }}>
            <AnimatePresence>
              {rels.map((r) => { const a = pos.get(r.from)!, b = pos.get(r.to)!; const on = hover === r.from || hover === r.to; return (
                <motion.g key={r.id} initial={{ opacity: 0 }} animate={{ opacity: hover && !on ? 0.12 : 0.9 }} exit={{ opacity: 0 }}>
                  <motion.line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c9a24b" strokeWidth={on ? 2 : 1} initial={{ pathLength: calm ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: calm ? 0 : 0.8 }} />
                  {on && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} fill="#efe3c2" fontSize="13" textAnchor="middle">{r.label}</text>}
                </motion.g>); })}
              {sorted.map((c) => { const p = pos.get(c.id)!; return (
                <motion.g key={c.id} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: hover && hover !== c.id ? 0.5 : 1, scale: 1, x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} tabIndex={0} role="button" aria-label={c.nameEs}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(c.id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(c.id)} onBlur={() => setHover(null)} onClick={() => nav(`/personajes?c=${c.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/personajes?c=${c.id}`)} style={{ cursor: 'pointer' }}>
                  <rect x={-9} y={-9} width={18} height={18} transform="rotate(45)" fill="#071820" stroke="#f0d78c" strokeWidth={1.5} />
                  <text y={26} textAnchor="middle" fill="#efe3c2" fontSize="14" fontFamily="Josefin Sans">{c.nameEs}</text>
                </motion.g>); })}
            </AnimatePresence>
          </svg>
        </Plate>
      )}
    </>
  );
}
