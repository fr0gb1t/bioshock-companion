import { useEffect, useRef } from 'react';

/** Partículas en suspensión. Se detiene con fx=off o prefers-reduced-motion y pausa si la pestaña no está visible. */
export function Ambient({ fx }: { fx: 'full' | 'low' | 'off' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!cv || fx !== 'full' || reduce) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let w = 0, h = 0, raf = 0, mx = 0, my = 0;
    const N = Math.min(70, Math.floor(innerWidth / 28));
    const ps = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.6, s: 0.00002 + Math.random() * 0.00006, d: Math.random() * 6.28 }));
    const resize = () => { const dpr = Math.min(devicePixelRatio, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const onMove = (e: PointerEvent) => { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); };
    const frame = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.s * 16; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const x = (p.x + Math.sin(t / 3000 + p.d) * 0.01) * w - mx * p.r * 14, y = p.y * h - my * p.r * 14;
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.28); ctx.fillStyle = `rgba(190,225,230,${0.15 + p.r * 0.12})`; ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); };
    resize(); vis();
    addEventListener('resize', resize); addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis); };
  }, [fx]);
  return <div className="ambient" aria-hidden="true"><div className="shafts" /><canvas ref={ref} /></div>;
}
