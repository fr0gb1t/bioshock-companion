import { MotionConfig, motion } from 'motion/react';
import { useEffect, useState, Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { canRedo, canUndo } from '../engine/actions';
import { useGame } from '../store/useGame';
import { Ambient } from './Ambient';
import { Search } from './Search';
import { SealLayer } from './Seal';
import { Icon, Seg } from './kit';
import { Bitacora } from './Bitacora';
import { NARROW, useMedia } from './useMedia';
import type { SpoilerMode } from '../domain/types';

const NAV = [
  ['/', 'Centro', 'home'], ['/guia', 'Guía', 'guide'], ['/cronologia', 'Historia', 'history'], ['/descubrimiento', 'Diario', 'discover'],
  ['/coleccionables', 'Archivo', 'items'], ['/logros', 'Logros', 'trophy'], ['/rutinas', 'Rutinas', 'discover'], ['/personajes', 'Personas', 'people'], ['/relaciones', 'Red', 'net'],
  ['/partidas', 'Partidas', 'saves'],
] as const;

/** Pestañas fijas de la barra inferior en móvil; el resto vive en «Más». */
const PRIMARY: readonly string[] = ['/', '/guia', '/coleccionables', '/rutinas'];

export function Shell() {
  const save = useGame((s) => s.saves.find((x) => x.id === s.activeId) ?? null);
  const { undo, redo, setSpoilers } = useGame.getState();
  const [search, setSearch] = useState(false); const narrow = useMedia(NARROW); const [more, setMore] = useState(false);
  const [fx, setFx] = useState<'full' | 'low' | 'off'>(() => { const x = localStorage.getItem('bioshock:fx'); return x === 'low' || x === 'off' ? x : 'full'; });
  const loc = useLocation(); const error = useGame((s) => s.error); const dismissError = useGame((s) => s.dismissError);
  useEffect(() => {
    const t = NAV.find(([to]) => to === loc.pathname)?.[1] ?? (loc.pathname === '/compacto' ? 'Compacto' : 'Archivo');
    document.title = `${t} · Rapture`; document.querySelector('.page')?.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => { setMore(false); }, [loc.pathname, narrow]);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false);
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [more]);
  useEffect(() => { document.documentElement.dataset.fx = fx; localStorage.setItem('bioshock:fx', fx); }, [fx]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey; const t = e.target as HTMLElement;
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch((v) => !v); }
      else if (mod && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); (e.shiftKey ? useGame.getState().redo : useGame.getState().undo)(); }
    };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }, []);
  const compact = loc.pathname === '/compacto';
  return (
    <MotionConfig reducedMotion={fx === 'off' ? 'always' : 'user'}>
    <div className={`app ${save ? 'has-log' : ''}`}>
      <Ambient fx={fx} />
      <nav className="rail" aria-label="Secciones">
        <div className="logo" aria-hidden="true">R</div>
        {NAV.filter(([to]) => !narrow || PRIMARY.includes(to)).map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav" aria-label={label}>
            {({ isActive }) => (<>{isActive && <motion.span layoutId="rail-bar" className="bar" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}<Icon name={icon} />{label}</>)}
          </NavLink>
        ))}
        {narrow
          ? <button type="button" className="nav" aria-label="Más secciones" aria-expanded={more} aria-controls="more-sheet" onClick={() => setMore((o) => !o)}><Icon name="compact" />Más</button>
          : <NavLink to="/compacto" className="nav" aria-label="Modo compacto"><Icon name="compact" />Compacto</NavLink>}
      </nav>
      <div className="main">
        {!compact && (
          <header className="topbar">
            <span className="eyebrow">{save ? save.name : 'Archivo de Rapture'}</span>
            <span className="grow" />
            {save && !narrow && <Seg<SpoilerMode> label="Protección contra spoilers" value={save.config.spoilers} onChange={setSpoilers} options={[{ id: 'discovery', label: 'Descubrimiento' }, { id: 'completionist', label: 'Completista' }, { id: 'unrestricted', label: 'Sin restricciones' }]} />}
            {save && <><button className="btn ghost" onClick={undo} disabled={!canUndo(save)} aria-label="Deshacer">↶</button><button className="btn ghost" onClick={redo} disabled={!canRedo(save)} aria-label="Rehacer">↷</button></>}
            <button className="btn ghost" onClick={() => setSearch(true)}>{narrow ? 'Buscar' : 'Buscar ⌘K'}</button>
            {!narrow && <label className="row dim" style={{ gap: '0.3rem', fontSize: '0.7rem' }}>Efectos
              <select value={fx} onChange={(e) => setFx(e.target.value as typeof fx)} aria-label="Efectos visuales"><option value="full">Completos</option><option value="low">Reducidos</option><option value="off">Ninguno</option></select>
            </label>}
          </header>
        )}
        {error && <div role="alert" className="banner-error"><span>{error}</span><button className="btn ghost" onClick={dismissError}>Cerrar</button></div>}
        <main className="page"><Suspense fallback={<p className="dim" style={{ padding: '2rem' }} role="status">Cargando…</p>}><Outlet /></Suspense></main>
      </div>
      {save && !compact && <aside className="bitacora" aria-label="Bitácora"><Bitacora /></aside>}
      {narrow && more && (
        <div className="sheet-backdrop" onClick={() => setMore(false)}>
          <div id="more-sheet" className="sheet plate-like" role="dialog" aria-modal="true" aria-label="Más secciones" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grid">
              {NAV.filter(([to]) => !PRIMARY.includes(to)).map(([to, label, icon]) => (
                <NavLink key={to} to={to} className="sheet-link" onClick={() => setMore(false)}><Icon name={icon} />{label}</NavLink>))}
              <NavLink to="/compacto" className="sheet-link" onClick={() => setMore(false)}><Icon name="compact" />Compacto</NavLink>
            </div>
            {save && <div className="stack" style={{ marginTop: '0.9rem' }}>
              <span className="eyebrow">Protección contra spoilers</span>
              <Seg<SpoilerMode> label="Protección contra spoilers" value={save.config.spoilers} onChange={setSpoilers} options={[{ id: 'discovery', label: 'Descubrimiento' }, { id: 'completionist', label: 'Completista' }, { id: 'unrestricted', label: 'Sin restricciones' }]} />
            </div>}
            <label className="stack" style={{ marginTop: '0.9rem' }}><span className="eyebrow">Efectos visuales</span>
              <select value={fx} onChange={(e) => setFx(e.target.value as typeof fx)} aria-label="Efectos visuales"><option value="full">Completos</option><option value="low">Reducidos</option><option value="off">Ninguno</option></select></label>
            <button type="button" className="btn ghost" style={{ marginTop: '0.9rem', width: '100%' }} onClick={() => setMore(false)}>Cerrar</button>
          </div>
        </div>)}
      <Search open={search} onClose={() => setSearch(false)} />
      <SealLayer />
    </div>
    </MotionConfig>
  );
}
