import { useGame } from '../store/useGame';
import { checkpointItems, checkpointsFor, isPassed, passedBy } from '../engine/checkpoints';
import { CHECKPOINTS, type Checkpoint } from '../data/checkpoints';
import type { Collectible } from '../domain/types';
import { Check, Chip, Plate, Toggle } from './kit';
import { currentLevel, exitRisk, isHeard, isPicked, levelProgress, lostIds } from './stats';
import { useView } from './useView';
import type { View } from './useView';

/** Lista para marcar sin salir de la tarjeta. Muestra nombre y ubicación exacta: el jugador activó los spoilers. */
const WHERE: Readonly<Record<string, string>> = Object.assign({}, ...CHECKPOINTS.map((cp) => cp.where));

export function Pending({ items, v }: { items: Collectible[]; v: View }) {
  const toggleMany = useGame((s) => s.toggleMany); const setCollapsed = useGame((s) => s.setCollapsed);
  // Desmarcar no puede dejar un diario «escuchado» huérfano.
  const setPicked = (c: Collectible, on: boolean) => {
    setCollapsed(c.id, null);
    toggleMany([{ kind: 'collectible', id: c.id, on }, ...(!on && isHeard(v, c) ? [{ kind: 'diary-heard' as const, id: c.id, on: false }] : [])]);
  };
  return (
    <ul className="stop-list">
      {items.map((c) => {
        const picked = isPicked(v, c);
        return (
          <li key={c.id} className={picked ? 'done' : ''}>
            <Check checked={picked} onChange={(on) => setPicked(c, on)} label={`${c.nameEs}: obtenido`} />
            <span><b>{c.nameEs}</b>{!picked && <span className="dim"> {WHERE[c.id] ?? c.hints.exact}</span>}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function CheckpointCard({ cp, v }: { cp: Checkpoint; v: View }) {
  const toggleMany = useGame((s) => s.toggleMany); const toggle = useGame((s) => s.toggle);
  const items = checkpointItems(v.cat, cp, v.save.config.edition);
  const missing = items.filter((c) => !isPicked(v, c));
  if (items.length === 0) return null;
  const passed = isPassed(v.cat, cp, v.ctx.done);
  const state = missing.length === 0 ? 'clear' : passed ? 'lost' : 'stop';
  const title = state === 'stop' ? `STOP antes de ${cp.before}` : state === 'lost' ? `Perdido antes de ${cp.before}` : `✓ Antes de ${cp.before}`;
  // Revertir retira todo lo que daba el punto por superado, incluidos los objetivos del otro lado.
  const revert = () => toggleMany(passedBy(v.cat, cp, v.ctx.done).map((m) => ({ ...m, on: false })));
  return (
    <section className={`stop-card ${state}`} aria-label={title}>
      <h3>{title}</h3>
      <div role="status">
      {state === 'clear' && <p>Lo tienes todo: puedes avanzar.</p>}
      {state === 'stop' && <p>Te {missing.length === 1 ? 'falta 1 elemento' : `faltan ${missing.length} elementos`}. Después no podrás volver.</p>}
      {state === 'lost' && <p>Quedaron atrás. Si tienes una partida guardada (o autoguardado) de antes de este punto, cárgala. Si no, tendrás que recogerlos en otra partida{v.save.config.edition === 'original' ? '' : ' (Nueva Partida+ puede servir)'}.</p>}
      </div>
      <Pending items={items} v={v} />
      <p className="dim note">{cp.verification === 'probable' ? 'Sin contrastar en el juego. ' : ''}{cp.note}</p>
      {passed
        ? <button type="button" className="btn ghost" onClick={revert}>Cargué una partida anterior</button>
        : <button type="button" className="btn ghost" onClick={() => toggle('checkpoint', cp.id, true)}>Ya pasé este punto</button>}
    </section>
  );
}

export function AlertSwitch({ on }: { on: boolean }) {
  const setConfig = useGame((s) => s.setConfig);
  return (
    <div className="row">
      <Toggle checked={on} onChange={(alerts) => setConfig({ alerts })} label="Alertas STOP (contiene spoilers)" />
      <b>Alertas STOP</b> <Chip tone="warn">contiene spoilers</Chip>
    </div>
  );
}

/** Puntos sin retorno del nivel actual. Opcional porque nombra objetos y lugares antes de tiempo. */
export function StopAlerts() {
  const v = useView();
  if (!v) return null;
  const on = v.save.config.alerts === true;
  const lvl = currentLevel(v);
  const here = checkpointsFor(lvl.id);
  const inCheckpoint = new Set(here.flatMap((cp) => cp.itemIds));
  const lost = lostIds(v);
  const leaving = exitRisk(v).filter((c) => !inCheckpoint.has(c.id) && !lost.has(c.id)
    // Los plásmidos de la historia se entregan solos: no hay nada que comprobar.
    && !(c.category === 'plasmid' && !c.missable));
  const pendingCount = levelProgress(v, lvl.id).pending.length;
  return (
    <Plate flat className="stop-alerts">
      <AlertSwitch on={on} />
      {!on ? <p className="dim">Actívalas para ver qué recoger antes de cada punto sin retorno, con nombre y ubicación.</p> : (
        <>
          {here.map((cp) => <CheckpointCard key={cp.id} cp={cp} v={v} />)}
          {leaving.length > 0 && (
            <section className="stop-card stop" aria-label={`STOP antes de salir de ${lvl.nameEs}`}>
              <h3>STOP antes de salir de {lvl.nameEs}</h3>
              <Pending items={leaving} v={v} />
            </section>
          )}
          {here.length === 0 && leaving.length === 0 && (
            <p className="dim">No hay avisos que dar ahora en {lvl.nameEs}: no tenemos puntos sin retorno documentados dentro del nivel. Pendientes aquí: {pendingCount}.</p>
          )}
        </>
      )}
    </Plate>
  );
}

/** Aviso dentro del recorrido de la guía. Sin alertas activas advierte sin nombrar nada. */
export function InlineGate({ cp, v }: { cp: Checkpoint; v: View }) {
  const setConfig = useGame((s) => s.setConfig);
  const missing = checkpointItems(v.cat, cp, v.save.config.edition).filter((c) => !isPicked(v, c)).length;
  if (v.save.config.alerts) return <div data-testid={`gate-${cp.id}`}><CheckpointCard cp={cp} v={v} /></div>;
  if (missing === 0) return null;
  if (isPassed(v.cat, cp, v.ctx.done)) return <p data-testid={`gate-${cp.id}`} className="dim">Punto superado: {missing === 1 ? 'quedó 1 elemento' : `quedaron ${missing} elementos`} atrás.</p>;
  return (
    <div data-testid={`gate-${cp.id}`} className="stop-card stop">
      <h3>⚠ Cuidado: no sigas todavía</h3>
      <p>Más adelante hay un punto sin retorno y te {missing === 1 ? 'falta 1 elemento' : `faltan ${missing} elementos`} de antes.</p>
      <button type="button" className="btn" onClick={() => setConfig({ alerts: true })}>Ver cuáles (contiene spoilers)</button>
    </div>
  );
}
