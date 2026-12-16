import { tr } from '../i18n';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store/useGame';
import { achievementRevealed } from '../engine/select';
import { useView } from './useView';

const RAYS = 16;

/** ¿Hay que omitir la secuencia? (preferencia del sistema, o «Efectos» distinto de «Completos») */
const motionOff = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx !== 'full';

/** Secuencia GSAP del sello: abanico de rayos art déco desde el icono + texto escalonado. GSAP se carga bajo demanda. */
function useSealSequence(ref: React.RefObject<HTMLDivElement | null>, key: string, rendered: boolean) {
  useEffect(() => {
    // Sin sello activo (cola vacía) o aún sin nodo renderizado no hay nada que animar: el nodo que sale no se vuelve a animar.
    if (!key || !rendered) return;
    const el = ref.current; if (!el || motionOff()) return;
    let dead = false; let kill: (() => void) | undefined;
    void import('gsap').then(({ gsap }) => {
      if (dead) return;
      const rays = el.querySelectorAll('.ray'); const lines = el.querySelectorAll('[data-seq]');
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(rays, { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 0.9, duration: 0.45, transformOrigin: '50% 0%', stagger: { each: 0.02, from: 'center' } }, 0.1)
        .to(rays, { opacity: 0, scaleY: 1.5, duration: 0.9, ease: 'power2.in' }, 0.55)
        .fromTo(lines, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.12 }, 0.4);
      kill = () => { tl.kill(); gsap.set([rays, lines], { clearProps: 'all' }); };
    });
    return () => { dead = true; kill?.(); };
  }, [ref, key, rendered]);
}

/** Sello de logro: usa el icono oficial de Steam; sin confeti. */
export function SealLayer() {
  const queue = useGame((s) => s.unlockQueue); const shift = useGame((s) => s.shiftUnlock);
  const view = useView(); const head = queue[0];
  const sealRef = useRef<HTMLDivElement>(null); const [hold, setHold] = useState(false);
  // Cierre automático a los 5 s, en pausa mientras el puntero o el foco estén sobre el sello (WCAG 2.2.1).
  useEffect(() => { if (!head || hold) return; const t = setTimeout(shift, 5000); return () => clearTimeout(t); }, [head, hold, shift]);
  useEffect(() => { if (!head) setHold(false); }, [head]);
  const a = head && view?.cat.achievements.find((x) => x.id === head.id);
  useSealSequence(sealRef, head ? head.id + head.kind : '', !!a);
  const shown = a && view ? achievementRevealed(a, view.ctx, head.kind === 'confirmed') : false;
  return (
    <div className="toast-layer" aria-live="polite">
      <AnimatePresence>
        {head && a && (
          <motion.div ref={sealRef} key={head.id + head.kind} className="seal plate-like" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)} tabIndex={-1}
            initial={{ opacity: 0, scale: 0.6, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, y: 30, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}>
            <span className="rays" aria-hidden="true">{Array.from({ length: RAYS }, (_, i) => <span key={i} className="ray-wrap" style={{ transform: `rotate(${(360 / RAYS) * i}deg)` }}><span className="ray" /></span>)}</span>
            <motion.span className="ring" initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: [0, 1, 0.5], scale: 1 }} transition={{ duration: 1.1 }} />
            <motion.div initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              {a.iconUnlocked && shown ? <img src={a.iconUnlocked} alt="" width={96} height={96} referrerPolicy="no-referrer" /> : <div className="ach-ico ph" style={{ width: 96, height: 96 }}>✦</div>}
            </motion.div>
            <span data-seq className="eyebrow">{head.kind === 'confirmed' ? tr('Logro confirmado', 'Achievement confirmed') : tr('Requisitos cumplidos', 'Requirements met')}</span>
            <h2 data-seq>{shown ? a.nameEs : tr('Logro secreto', 'Secret achievement')}</h2>
            {head.kind === 'met' && <span data-seq className="dim">{tr('Confírmalo en Steam y márcalo como obtenido.', 'Confirm it on Steam and mark it as earned.')}</span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
