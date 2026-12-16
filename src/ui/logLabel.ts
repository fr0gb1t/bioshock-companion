import { CHECKPOINTS } from '../data/checkpoints';
import { HABITS } from '../data/habits';
import type { ActionKind } from '../domain/types';
import { collectibleVisibility, maskedName } from '../engine/select';
import { tr } from '../i18n';
import type { View } from './useView';

export function kindLabel(kind: ActionKind): string {
  return {
    objective: tr('Objetivo', 'Objective'), collectible: tr('Elemento', 'Item'), 'diary-heard': tr('Entrada escuchada', 'Diary heard'),
    photo: tr('Foto', 'Photo'), 'achievement-confirmed': tr('Logro', 'Achievement'), phase: tr('Fase', 'Phase'),
    violation: tr('Restricción incumplida', 'Broken restriction'), habit: tr('Rutina', 'Routine'), checkpoint: tr('Punto sin retorno', 'Point of no return'),
  }[kind];
}

function collectibleName(v: View, id: string): string | undefined {
  const c = v.cat.collectibles.find((x) => x.id === id);
  if (!c) return undefined;
  const picked = v.ctx.done.has(`collectible:${c.id}`) || v.ctx.done.has(`diary-heard:${c.id}`);
  return picked || collectibleVisibility(c, v.ctx, false) === 'full' ? c.nameEs : maskedName(c);
}

/** Los ticks de rutina son `rutina#n` (contador) o `rutina:paso`. */
function habitName(v: View, targetId: string): string | undefined {
  const [habitId, stepId = ''] = targetId.split(/[#:]/);
  const habit = HABITS.find((h) => h.id === habitId);
  if (!habit) return undefined;
  if (targetId.includes('#')) return `${habit.title} (${stepId})`;
  const step = habit.tracker.type === 'steps' ? habit.tracker.steps.find((s) => s.id === stepId)?.label : collectibleName(v, stepId);
  return step ? `${habit.title}: ${step}` : habit.title;
}

/** Nombre legible del destino de una entrada del historial; si ya no existe, el id tal cual. */
export function targetName(v: View, kind: ActionKind, id: string): string {
  const name = {
    objective: () => v.cat.objectives.find((o) => o.id === id)?.title,
    collectible: () => collectibleName(v, id),
    'diary-heard': () => collectibleName(v, id),
    photo: () => collectibleName(v, id),
    'achievement-confirmed': () => v.cat.achievements.find((a) => a.id === id)?.nameEs,
    violation: () => v.cat.achievements.flatMap((a) => a.restrictions).find((r) => r.id === id)?.label,
    habit: () => habitName(v, id),
    checkpoint: () => CHECKPOINTS.find((c) => c.id === id)?.before,
    phase: () => undefined,
  }[kind]();
  return name ?? id;
}
