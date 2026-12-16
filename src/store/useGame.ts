import { create } from 'zustand';
import type { GameConfig, LogEntry, Save, SpoilerMode } from '../domain/types';
import { appendAction, redo, undo } from '../engine/actions';
import { deriveAll, type Catalog } from '../engine/derive';
import { exportSave, importSave, saveStore, SCHEMA_VERSION } from './persistence';
import type { FullCatalog } from '../data/catalog';
import { getLang, setLang, tr, type Lang } from '../i18n';
import type { ViewCtx } from '../engine/select';

export const DEFAULT_CONFIG: GameConfig = {
  edition: 'legacy', difficulty: 'survivor', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: false,
  noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true,
};

interface GameState {
  ready: boolean;
  lang: Lang;
  setLanguage: (lang: Lang) => void;
  error: string | null;
  catalog: FullCatalog | null;
  saves: Save[];
  activeId: string | null;
  /** Logros recién confirmados/cumplidos para animar. */
  unlockQueue: { id: string; kind: 'met' | 'confirmed' }[];
  init: () => Promise<void>;
  active: () => Save | null;
  createSave: (name: string, config: GameConfig) => Promise<string>;
  selectSave: (id: string) => void;
  deleteSave: (id: string) => Promise<void>;
  resetProgress: () => Promise<void>;
  setConfig: (patch: Partial<GameConfig>) => void;
  setSpoilers: (m: SpoilerMode) => void;
  setCurrentLevel: (id: string | null) => void;
  toggle: (kind: LogEntry['kind'], id: string, on: boolean) => void;
  toggleMany: (entries: { kind: LogEntry['kind']; id: string; on: boolean }[]) => void;
  dismissError: () => void;
  revealHint: (id: string) => void;
  /** null vuelve al comportamiento automático. */
  setCollapsed: (id: string, collapsed: boolean | null) => void;
  undo: () => void;
  redo: () => void;
  exportActive: () => string | null;
  importJson: (json: string) => Promise<void>;
  shiftUnlock: () => void;
}

/** Derivación compartida por identidad de Save: se calcula una vez por cambio, no una por consumidor. */
let derivedCache = new WeakMap<Save, ReturnType<typeof deriveAll>>();
export function deriveCached(save: Save, cat: Catalog): ReturnType<typeof deriveAll> {
  let d = derivedCache.get(save);
  if (!d) { d = deriveAll(save, cat); derivedCache.set(save, d); }
  return d;
}

/** Escritura con debounce por partida; los errores se exponen al usuario, nunca se tragan. */
const pending = new Map<string, Save>();
/** Último aviso de guardado fallido, para retirarlo cuando vuelva a funcionar. */
let saveError: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> = Promise.resolve();
const flush = () => (flushing = flushing.then(runFlush).catch(() => undefined));
const runFlush = async () => {
  const batch = [...pending.values()]; pending.clear();
  for (const sv of batch) {
    try { await saveStore.put(sv); if (saveError && useGame.getState().error === saveError) useGame.setState({ error: null }); }
    catch (e) {
      const reason = (e as Error).message;
      saveError = tr(`No se pudo guardar la partida (¿almacenamiento lleno?): ${reason}. Exporta tu partida como copia.`, `Could not save your game (storage full?): ${reason}. Export your save as a backup.`);
      useGame.setState({ error: saveError });
    }
  }
};
const persist = (s: Save) => { pending.set(s.id, s); clearTimeout(flushTimer); flushTimer = setTimeout(() => void flush(), 250); };
if (typeof addEventListener === 'function') {
  addEventListener('pagehide', () => void flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flush(); });
}
const backupTimers = new Map<string, ReturnType<typeof setTimeout>>();
const scheduleBackup = (s: Save) => {
  clearTimeout(backupTimers.get(s.id));
  backupTimers.set(s.id, setTimeout(() => void saveStore.backup(s).catch(() => undefined), 30_000));
};

/** Catálogo sin traducir: cada cambio de idioma parte de aquí. */
let baseCatalog: FullCatalog | null = null;
let translate: ((lang: Lang) => FullCatalog) | null = null;

export const useGame = create<GameState>((set, get) => {
  const replace = (next: Save, queue?: GameState['unlockQueue']) => {
    persist(next); scheduleBackup(next);
    set((st) => ({ saves: st.saves.map((x) => (x.id === next.id ? next : x)), unlockQueue: queue ? [...st.unlockQueue, ...queue] : st.unlockQueue }));
  };
  const diffUnlocks = (before: Save, after: Save, cat: Catalog) => {
    const a = deriveCached(before, cat).achievements; const b = deriveCached(after, cat).achievements;
    const out: GameState['unlockQueue'] = [];
    for (const [id, p] of b) {
      const prev = a.get(id)?.state;
      if (p.state === 'confirmed' && prev !== 'confirmed') out.push({ id, kind: 'confirmed' });
      else if (p.state === 'requirements-met' && prev !== 'requirements-met') out.push({ id, kind: 'met' });
    }
    return out;
  };
  return {
    lang: getLang(),
    setLanguage(lang) {
      setLang(lang);
      derivedCache = new WeakMap(); // los textos derivados cambian con el idioma
      set({ lang, ...(translate ? { catalog: translate(lang) } : {}) });
    },
    ready: false, error: null, catalog: null, saves: [], activeId: null, unlockQueue: [],
    async init() {
      try {
        const [{ catalog: base }, i18n, saves] = await Promise.all([import('../data/catalog'), import('../i18n/catalog'), saveStore.list()]);
        baseCatalog = base;
        translate = (lang) => i18n.localizeCatalog(baseCatalog!, lang, i18n.overlaysFor(lang));
        const catalog = translate(getLang());
        const last = localStorage.getItem('bioshock:active');
        set({ catalog, saves, activeId: saves.find((x) => x.id === last)?.id ?? saves[0]?.id ?? null, ready: true });
      } catch (e) {
        set({ ready: true, error: tr(`No se pudo abrir el almacenamiento local: ${(e as Error).message}. Prueba otro navegador o desactiva el modo privado.`, `Could not open local storage: ${(e as Error).message}. Try another browser or turn off private mode.`) });
      }
    },
    active: () => get().saves.find((s) => s.id === get().activeId) ?? null,
    async createSave(name, config) {
      const now = Date.now();
      const save: Save = { id: crypto.randomUUID(), name: name.trim() || tr('Partida', 'Playthrough'), schemaVersion: SCHEMA_VERSION, createdAt: now, updatedAt: now, config, log: [], cursor: 0, currentLevelId: config.startedFresh ? 'welcome-to-rapture' : null, achievementDates: {}, hints: {} };
      await saveStore.put(save);
      localStorage.setItem('bioshock:active', save.id);
      set((st) => ({ saves: [save, ...st.saves], activeId: save.id }));
      return save.id;
    },
    selectSave(id) { localStorage.setItem('bioshock:active', id); set({ activeId: id }); },
    async deleteSave(id) {
      // Cancelar escrituras y copias pendientes ANTES de borrar, o la partida resucita.
      pending.delete(id); clearTimeout(backupTimers.get(id)); backupTimers.delete(id);
      await flushing;
      await saveStore.remove(id);
      await saveStore.removeBackups(id).catch(() => undefined);
      if (localStorage.getItem('bioshock:active') === id) localStorage.removeItem('bioshock:active');
      set((st) => { const saves = st.saves.filter((s) => s.id !== id); return { saves, activeId: st.activeId === id ? saves[0]?.id ?? null : st.activeId }; });
    },
    async resetProgress() {
      const s = get().active(); if (!s) return;
      await saveStore.backup(s); // copia antes de borrar
      replace({ ...s, log: [], cursor: 0, achievementDates: {}, hints: {}, collapsed: {}, updatedAt: Date.now() });
      set({ unlockQueue: [] });
    },
    setConfig(patch) { const s = get().active(); if (s) replace({ ...s, config: { ...s.config, ...patch }, updatedAt: Date.now() }); },
    setSpoilers(m) { get().setConfig({ spoilers: m }); }, // no toca el log: el progreso real no cambia
    setCurrentLevel(id) { const s = get().active(); if (s) replace({ ...s, currentLevelId: id, updatedAt: Date.now() }); },
    toggle(kind, id, on) { get().toggleMany([{ kind, id, on }]); },
    toggleMany(entries) {
      const s = get().active(); const cat = get().catalog; if (!s || !cat) return;
      let next = s; const dates = { ...s.achievementDates };
      for (const { kind, id, on } of entries) {
        next = appendAction(next, kind, id, on ? 'set' : 'unset');
        if (kind === 'achievement-confirmed') { if (on) dates[id] = Date.now(); else delete dates[id]; }
      }
      const finalSave = { ...next, achievementDates: dates };
      // Solo se celebran logros al MARCAR; desmarcar nunca dispara sellos.
      replace(finalSave, entries.some((e) => e.on) ? diffUnlocks(s, finalSave, cat) : []);
    },
    dismissError() { set({ error: null }); },
    setCollapsed(id, collapsed) {
      const s = get().active(); if (!s) return;
      const rest = Object.fromEntries(Object.entries(s.collapsed ?? {}).filter(([k]) => k !== id));
      replace({ ...s, collapsed: collapsed === null ? rest : { ...rest, [id]: collapsed }, updatedAt: Date.now() });
    },
    revealHint(id) { const s = get().active(); if (!s) return; const cur = s.hints?.[id] ?? 0; if (cur >= 4) return; replace({ ...s, hints: { ...s.hints, [id]: cur + 1 }, updatedAt: Date.now() }); },
    undo() { const s = get().active(); if (s) { replace(undo(s)); set({ unlockQueue: [] }); } },
    redo() { const s = get().active(); if (s) { replace(redo(s)); set({ unlockQueue: [] }); } },
    exportActive() { const s = get().active(); return s ? exportSave(s) : null; },
    async importJson(json) {
      const imported = importSave(json, new Set(get().saves.map((x) => x.id)));
      await saveStore.put(imported);
      localStorage.setItem('bioshock:active', imported.id);
      set((st) => ({ saves: [imported, ...st.saves], activeId: imported.id }));
    },
    shiftUnlock() { set((st) => ({ unlockQueue: st.unlockQueue.slice(1) })); },
  };
});

/** Contexto de visibilidad derivado de la partida activa. */
export function buildViewCtx(save: Save, cat: FullCatalog): { ctx: ViewCtx; derived: ReturnType<typeof deriveAll> } {
  const derived = deriveCached(save, cat);
  const lvl = cat.levels.findIndex((l) => l.id === save.currentLevelId) + 1;
  const phase = Math.max(derived.reachedPhase, lvl, 0);
  return { derived, ctx: { mode: save.config.spoilers, phase, done: derived.done, knowledge: derived.knowledge } };
}
