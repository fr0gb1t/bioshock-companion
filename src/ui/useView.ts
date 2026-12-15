import { useMemo } from 'react';
import { buildViewCtx, useGame } from '../store/useGame';

/** Estado derivado de la partida activa. Se recalcula solo cuando cambia log/cursor/config/nivel. */
export function useView() {
  const cat = useGame((s) => s.catalog);
  const save = useGame((s) => s.saves.find((x) => x.id === s.activeId) ?? null);
  return useMemo(() => {
    if (!cat || !save) return null;
    return { cat, save, ...buildViewCtx(save, cat) };
  }, [cat, save]);
}
export type View = NonNullable<ReturnType<typeof useView>>;
