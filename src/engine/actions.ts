import type { LogEntry, Save } from '../domain/types';

/** Añade una acción respetando el cursor: descarta el "futuro" deshecho y asigna seq creciente. */
export function appendAction(
  save: Save, kind: LogEntry['kind'], targetId: string, op: LogEntry['op'], now = Date.now(),
): Save {
  const kept = save.log.slice(0, save.cursor);
  const seq = (kept.at(-1)?.seq ?? 0) + 1;
  const log = [...kept, { seq, at: now, kind, targetId, op }];
  return { ...save, log, cursor: log.length, updatedAt: now };
}

export const canUndo = (s: Pick<Save, 'cursor'>): boolean => s.cursor > 0;
export const canRedo = (s: Pick<Save, 'log' | 'cursor'>): boolean => s.cursor < s.log.length;
export const undo = (s: Save): Save => (canUndo(s) ? { ...s, cursor: s.cursor - 1, updatedAt: Date.now() } : s);
export const redo = (s: Save): Save => (canRedo(s) ? { ...s, cursor: s.cursor + 1, updatedAt: Date.now() } : s);
