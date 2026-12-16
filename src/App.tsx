import { lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { tr } from './i18n';
import { useGame } from './store/useGame';
import { Shell } from './ui/Shell';
const Home = lazy(() => import('./views/Home').then((m) => ({ default: m.Home })));
const Guide = lazy(() => import('./views/Guide').then((m) => ({ default: m.Guide })));
const Collectibles = lazy(() => import('./views/Collectibles').then((m) => ({ default: m.Collectibles })));
const Habits = lazy(() => import('./views/Habits').then((m) => ({ default: m.Habits })));
const Achievements = lazy(() => import('./views/Achievements').then((m) => ({ default: m.Achievements })));
const Timeline = lazy(() => import('./views/Timeline').then((m) => ({ default: m.Timeline })));
const Discovery = lazy(() => import('./views/Discovery').then((m) => ({ default: m.Discovery })));
const Characters = lazy(() => import('./views/Characters').then((m) => ({ default: m.Characters })));
const Network = lazy(() => import('./views/Network').then((m) => ({ default: m.Network })));
const Saves = lazy(() => import('./views/Saves').then((m) => ({ default: m.Saves })));
const Compact = lazy(() => import('./views/Compact').then((m) => ({ default: m.Compact })));
const Setup = lazy(() => import('./views/Setup').then((m) => ({ default: m.Setup })));

function Ready({ children }: { children: React.ReactNode }) {
  const ready = useGame((s) => s.ready);
  return ready ? <>{children}</> : <p className="dim" style={{ padding: '2rem' }} role="status">{tr('Descendiendo a Rapture…', 'Descending to Rapture…')}</p>;
}

function Gate({ children }: { children: React.ReactNode }) {
  const save = useGame((s) => s.activeId); const ready = useGame((s) => s.ready);
  if (!ready) return <p className="dim" style={{ padding: '2rem' }} role="status">{tr('Descendiendo a Rapture…', 'Descending to Rapture…')}</p>;
  if (!save) return <Setup />;
  return <>{children}</>;
}

export default function App() {
  useEffect(() => { void useGame.getState().init(); }, []);
  // Cambiar de idioma vuelve a montar la interfaz: así cada texto se lee de nuevo.
  const lang = useGame((s) => s.lang);
  return (
    <BrowserRouter key={lang}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Gate><Home /></Gate>} />
          <Route path="guia" element={<Gate><Guide /></Gate>} />
          <Route path="cronologia" element={<Gate><Timeline /></Gate>} />
          <Route path="descubrimiento" element={<Gate><Discovery /></Gate>} />
          <Route path="coleccionables" element={<Gate><Collectibles /></Gate>} />
          <Route path="rutinas" element={<Gate><Habits /></Gate>} />
          <Route path="logros" element={<Gate><Achievements /></Gate>} />
          <Route path="personajes" element={<Gate><Characters /></Gate>} />
          <Route path="relaciones" element={<Gate><Network /></Gate>} />
          <Route path="compacto" element={<Gate><Compact /></Gate>} />
          <Route path="partidas" element={<Ready><Saves /></Ready>} />
          <Route path="*" element={<Gate><Home /></Gate>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
