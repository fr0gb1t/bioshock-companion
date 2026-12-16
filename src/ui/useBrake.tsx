import { tr } from '../i18n';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { brakeFor } from '../engine/checkpoints';
import type { Collectible } from '../domain/types';
import { useGame } from '../store/useGame';
import { Pending } from './StopAlerts';
import { currentLevel, exitRisk, isPicked } from './stats';
import type { View } from './useView';

/** Lo que el jugador intenta hacer y el estado previo a confirmarlo. */
interface Ask { kind: 'objective' | 'level'; id: string; itemIds: string[] }

function BrakeDialog({ v, ask, onBack, onInsist }: { v: View; ask: Ask; onBack: () => void; onInsist: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); const back = useRef<HTMLButtonElement>(null);
  const setConfig = useGame((s) => s.setConfig);
  // La lista se fija al abrir: lo que se marca sigue visible y el foco no se pierde.
  const items = ask.itemIds.flatMap((id) => v.cat.collectibles.filter((c) => c.id === id));
  const missing = items.filter((c) => !isPicked(v, c)).length;
  const alerts = v.save.config.alerts === true;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null; const d = ref.current!;
    // showModal deja el resto de la página inerte; sin soporte, al menos queda abierto.
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    return () => { if (typeof d.close === 'function') d.close(); opener?.focus(); };
  }, []);
  useEffect(() => { back.current?.focus(); }, [alerts]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack(); };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [onBack]);

  return (
    <dialog ref={ref} className="brake stop-card stop" role="alertdialog" aria-labelledby="brake-title" aria-describedby="brake-text" onCancel={(e) => { e.preventDefault(); onBack(); }}>
      <h3 id="brake-title">{tr('¡FRENA!', 'STOP!')}</h3>
      <p id="brake-text">{missing === 0 ? tr('Ya está todo recogido. Puedes seguir.', 'Everything is collected. You can go on.') : missing === 1 ? tr('Si sigues, pierdes 1 elemento que no podrás recoger después.', 'If you go on, you lose 1 item you cannot pick up later.') : tr(`Si sigues, pierdes ${missing} elementos que no podrás recoger después.`, `If you go on, you lose ${missing} items you cannot pick up later.`)}</p>
      {alerts ? <Pending items={items} v={v} /> : <button type="button" className="btn ghost" onClick={() => setConfig({ alerts: true })}>{tr('Ver cuáles (contiene spoilers)', 'Show which ones (contains spoilers)')}</button>}
      <div className="row">
        <button ref={back} type="button" className="btn" onClick={onBack}>{missing === 0 ? tr('Cancelar', 'Cancel') : tr('Volver a buscarlos', 'Go back for them')}</button>
        <button type="button" className="btn ghost" onClick={onInsist}>{missing === 0 ? tr('Seguir', 'Continue') : tr('Los doy por perdidos: seguir igual', 'I give them up: continue anyway')}</button>
      </div>
    </dialog>
  );
}

export interface Brake {
  mark: (objectiveId: string, on: boolean) => void;
  goTo: (levelId: string) => void;
  brake: ReactElement | null;
}

/** Avanzar dejando cosas atrás pide confirmación, sea marcando un objetivo o cambiando de nivel. */
export function useBrake(v: View | null): Brake {
  const [ask, setAsk] = useState<Ask | null>(null);
  const { toggle, setCurrentLevel } = useGame.getState();
  const ids = (items: Collectible[]) => items.map((c) => c.id);
  const apply = (kind: Ask['kind'], id: string) => { if (kind === 'level') setCurrentLevel(id); else toggle('objective', id, true); };
  const guard = (kind: Ask['kind'], id: string, items: Collectible[]) => { if (items.length > 0) setAsk({ kind, id, itemIds: ids(items) }); else apply(kind, id); };
  const mark = (id: string, on: boolean) => {
    if (!on || !v) { toggle('objective', id, on); return; }
    guard('objective', id, brakeFor(v.cat, id, v.ctx.done, (c) => isPicked(v, c), v.save.config.edition));
  };
  const goTo = (levelId: string) => {
    if (!v) return;
    const from = currentLevel(v); const to = v.cat.levels.find((l) => l.id === levelId);
    const leaving = from.returnable === 'no' && to !== undefined && to.order > from.order;
    guard('level', levelId, leaving ? exitRisk(v).filter((c) => !(c.category === 'plasmid' && !c.missable)) : []);
  };
  const brake = v && ask
    ? <BrakeDialog v={v} ask={ask} onBack={() => setAsk(null)} onInsist={() => { apply(ask.kind, ask.id); setAsk(null); }} />
    : null;
  return { mark, goTo, brake };
}
