import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useGame } from '../store/useGame';
import { achievementRevealed } from '../engine/select';
import { useView } from './useView';

/** Sello de logro: usa el icono oficial de Steam; sin confeti. */
export function SealLayer() {
  const queue = useGame((s) => s.unlockQueue); const shift = useGame((s) => s.shiftUnlock);
  const view = useView(); const head = queue[0];
  useEffect(() => { if (!head) return; const t = setTimeout(shift, 3400); return () => clearTimeout(t); }, [head, shift]);
  const a = head && view?.cat.achievements.find((x) => x.id === head.id);
  const shown = a && view ? achievementRevealed(a, view.ctx, head.kind === 'confirmed') : false;
  return (
    <div className="toast-layer" aria-live="polite">
      <AnimatePresence>
        {head && a && (
          <motion.div key={head.id + head.kind} className="seal plate-like" role="status"
            initial={{ opacity: 0, scale: 0.6, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, y: 30, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}>
            <motion.span className="ring" initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: [0, 1, 0.5], scale: 1 }} transition={{ duration: 1.1 }} />
            <motion.div initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              {a.iconUnlocked && shown ? <img src={a.iconUnlocked} alt="" width={96} height={96} referrerPolicy="no-referrer" /> : <div className="ach-ico ph" style={{ width: 96, height: 96 }}>✦</div>}
            </motion.div>
            <span className="eyebrow">{head.kind === 'confirmed' ? 'Logro confirmado' : 'Requisitos cumplidos'}</span>
            <h2>{shown ? a.nameEn : 'Logro secreto'}</h2>
            {head.kind === 'met' && <span className="dim">Confírmalo en Steam y márcalo como obtenido.</span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
