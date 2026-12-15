import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useId } from 'react';

export function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className="check" onClick={() => onChange(!checked)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="toggle" onClick={() => onChange(!checked)}>
      <motion.i initial={false} animate={{ x: checked ? 22 : 0 }} transition={{ type: 'spring', stiffness: 520, damping: 32 }} />
    </button>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label} className="meter">
      <motion.i initial={false} animate={{ scaleX: pct }} transition={{ type: 'spring', stiffness: 120, damping: 22 }} />
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const gid = useId();
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {value === o.id && <motion.span layoutId={`pill-${gid}`} className="pill" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Plate({ children, className = '', flat = false, fan = false }: { children: ReactNode; className?: string; flat?: boolean; fan?: boolean }) {
  return <section className={`plate ${flat ? 'flat' : ''} ${className}`}>{fan && <span className="fan-clip" aria-hidden="true"><span className="fan" /></span>}{children}</section>;
}

export function Chip({ children, tone = '' }: { children: ReactNode; tone?: '' | 'warn' | 'bad' | 'good' }) {
  return <span className={`chip ${tone}`}>{children}</span>;
}

/** Expansión animada de altura, respeta prefers-reduced-motion. */
export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const ICONS: Record<string, string> = {
  home: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  guide: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM8 8h8M8 12h8',
  history: 'M12 3v18M6 7h6M12 12h6M6 17h6',
  discover: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 3',
  items: 'M4 8l8-4 8 4-8 4-8-4zM4 8v8l8 4 8-4V8',
  trophy: 'M8 4h8v5a4 4 0 01-8 0V4zM8 6H4v1a3 3 0 003 3M16 6h4v1a3 3 0 01-3 3M12 13v4M8 20h8',
  people: 'M12 4a3 3 0 100 6 3 3 0 000-6zM5 20a7 7 0 0114 0',
  net: 'M6 6a2 2 0 100 .01M18 6a2 2 0 100 .01M12 18a2 2 0 100 .01M7.5 7.5l3.5 9M16.5 7.5L13 16.5M8 6h8',
  saves: 'M5 4h12l2 2v14H5V4zM8 4v5h7V4M8 20v-6h8v6',
  compact: 'M7 4h10v16H7V4zM10 8h4M10 12h4',
};
export const Icon = ({ name }: { name: keyof typeof ICONS | string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name] ?? ICONS.home} strokeLinecap="round" strokeLinejoin="round" /></svg>
);
