import { create } from 'zustand';
import type { GameConfig, LogEntry, Save, SpoilerMode } from '../domain/types';
import { appendAction, redo, undo } from '../engine/actions';
import { deriveAll, type Catalog } from '../engine/derive';
import { exportSave, importSave, saveStore, SCHEMA_VERSION } from './persistence';
import type { FullCatalog } from '../data/catalog';
import type { ViewCtx } from '../engine/select';

export const DEFAULT_CONFIG: GameConfig = {
  edition: 'legacy', difficulty: 'hard', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: false,
  noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true,
};

interface GameState {
  ready: boolean;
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
  revealHint: (id: string) => void;
  undo: () => void;
  redo: () => void;
  exportActive: () => string | null;
  importJson: (json: string) => Promise<void>;
  shiftUnlock: () => void;
}

const persist = (s: Save) => { void saveStore.put(s); };
let backupTimer: ReturnType<typeof setTimeout> | undefined;
const scheduleBackup = (s: Save) => {
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => void saveStore.backup(s), 30_000);
};

export const useGame = create<GameState>((set, get) => {
  const replace = (next: Save, queue?: GameState['unlockQueue']) => {
    persist(next); scheduleBackup(next);
    set((st) => ({ saves: st.saves.map((x) => (x.id === next.id ? next : x)), unlockQueue: queue ? [...st.unlockQueue, ...queue] : st.unlockQueue }));
  };
  const diffUnlocks = (before: Save, after: Save, cat: Catalog) => {
    const a = deriveAll(before, cat).achievements; const b = deriveAll(after, cat).achievements;
    const out: GameState['unlockQueue'] = [];
    for (const [id, p] of b) {
      const prev = a.get(id)?.state;
      if (p.state === 'confirmed' && prev !== 'confirmed') out.push({ id, kind: 'confirmed' });
      else if (p.state === 'requirements-met' && prev !== 'requirements-met') out.push({ id, kind: 'met' });
    }
    return out;
  };
  return {
    ready: false, catalog: null, saves: [], activeId: null, unlockQueue: [],
    async init() {
      const [{ catalog }, saves] = await Promise.all([import('../data/catalog'), saveStore.list()]);
      const last = localStorage.getItem('bioshock:active');
      set({ catalog, saves, activeId: saves.find((s) => s.id === last)?.id ?? saves[0]?.id ?? null, ready: true });
    },
    active: () => get().saves.find((s) => s.id === get().activeId) ?? null,
    async createSave(name, config) {
      const now = Date.now();
      const save: Save = { id: crypto.randomUUID(), name: name.trim() || 'Partida', schemaVersion: SCHEMA_VERSION, createdAt: now, updatedAt: now, config, log: [], cursor: 0, currentLevelId: config.startedFresh ? 'welcome-to-rapture' : null, achievementDates: {}, hints: {} };
      await saveStore.put(save);
      localStorage.setItem('bioshock:active', save.id);
      set((st) => ({ saves: [save, ...st.saves], activeId: save.id }));
      return save.id;
    },
    selectSave(id) { localStorage.setItem('bioshock:active', id); set({ activeId: id }); },
    async deleteSave(id) {
      await saveStore.remove(id);
      set((st) => { const saves = st.saves.filter((s) => s.id !== id); return { saves, activeId: st.activeId === id ? saves[0]?.id ?? null : st.activeId }; });
    },
    async resetProgress() {
      const s = get().active(); if (!s) return;
      await saveStore.backup(s); // copia antes de borrar
      replace({ ...s, log: [], cursor: 0, achievementDates: {}, hints: {}, updatedAt: Date.now() });
    },
    setConfig(patch) { const s = get().active(); if (s) replace({ ...s, config: { ...s.config, ...patch }, updatedAt: Date.now() }); },
    setSpoilers(m) { get().setConfig({ spoilers: m }); }, // no toca el log: el progreso real no cambia
    setCurrentLevel(id) { const s = get().active(); if (s) replace({ ...s, currentLevelId: id, updatedAt: Date.now() }); },
    toggle(kind, id, on) {
      const s = get().active(); const cat = get().catalog; if (!s || !cat) return;
      const next = appendAction(s, kind, id, on ? 'set' : 'unset');
      const dates = { ...next.achievementDates };
      if (kind === 'achievement-confirmed') { if (on) dates[id] = Date.now(); else delete dates[id]; }
      const finalSave = { ...next, achievementDates: dates };
      replace(finalSave, diffUnlocks(s, finalSave, cat));
    },
    revealHint(id) { const s = get().active(); if (!s) return; const cur = s.hints?.[id] ?? 0; if (cur >= 4) return; replace({ ...s, hints: { ...s.hints, [id]: cur + 1 }, updatedAt: Date.now() }); },
    undo() { const s = get().active(); if (s) replace(undo(s)); },
    redo() { const s = get().active(); if (s) replace(redo(s)); },
    exportActive() { const s = get().active(); return s ? exportSave(s) : null; },
    async importJson(json) {
      const imported = importSave(json, new Set(get().saves.map((x) => x.id)));
      await saveStore.put(imported);
      set((st) => ({ saves: [imported, ...st.saves], activeId: imported.id }));
    },
    shiftUnlock() { set((st) => ({ unlockQueue: st.unlockQueue.slice(1) })); },
  };
});

/** Contexto de visibilidad derivado de la partida activa. */
export function buildViewCtx(save: Save, cat: FullCatalog): { ctx: ViewCtx; derived: ReturnType<typeof deriveAll> } {
  const derived = deriveAll(save, cat);
  const lvl = cat.levels.findIndex((l) => l.id === save.currentLevelId) + 1;
  const phase = Math.max(derived.reachedPhase, lvl, 0);
  return { derived, ctx: { mode: save.config.spoilers, phase, done: derived.done, knowledge: derived.knowledge } };
}
