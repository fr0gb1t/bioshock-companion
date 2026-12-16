import { tr } from '../i18n';
import { useGame } from '../store/useGame';
import { checkpointItems, checkpointsFor, isPassed, passedBy } from '../engine/checkpoints';
import { CHECKPOINTS, type Checkpoint } from '../data/checkpoints';
import type { Collectible } from '../domain/types';
import { Check, Chip, Plate, Toggle } from './kit';
import { currentLevel, exitRisk, isHeard, isPicked, levelProgress, lostIds } from './stats';
import { useView } from './useView';
import type { View } from './useView';

/** Lista para marcar sin salir de la tarjeta. Muestra nombre y ubicación exacta: el jugador activó los spoilers. */
const whereOf = (id: string): string | undefined => CHECKPOINTS.find((cp) => cp.where && id in cp.where)?.where?.[id];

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
            <Check checked={picked} onChange={(on) => setPicked(c, on)} label={tr(`${c.nameEs}: obtenido`, `${c.nameEs}: collected`)} />
            <span><b>{c.nameEs}</b>{!picked && <span className="dim"> {whereOf(c.id) ?? c.hints.exact}</span>}</span>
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
  const title = state === 'stop' ? tr(`STOP antes de ${cp.before}`, `STOP before ${cp.before}`) : state === 'lost' ? tr(`Perdido antes de ${cp.before}`, `Lost before ${cp.before}`) : tr(`✓ Antes de ${cp.before}`, `✓ Before ${cp.before}`);
  // Revertir retira todo lo que daba el punto por superado, incluidos los objetivos del otro lado.
  const revert = () => toggleMany(passedBy(v.cat, cp, v.ctx.done).map((m) => ({ ...m, on: false })));
  return (
    <section className={`stop-card ${state}`} aria-label={title}>
      <h3>{title}</h3>
      <div role="status">
      {state === 'clear' && <p>{tr('Lo tienes todo: puedes avanzar.', 'You have everything: you can move on.')}</p>}
      {state === 'stop' && <p>{missing.length === 1 ? tr('Te falta 1 elemento. Después no podrás volver.', 'You are missing 1 item. You will not be able to come back.') : tr(`Te faltan ${missing.length} elementos. Después no podrás volver.`, `You are missing ${missing.length} items. You will not be able to come back.`)}</p>}
      {state === 'lost' && <p>{tr('Quedaron atrás. Si tienes una partida guardada (o autoguardado) de antes de este punto, cárgala. Si no, tendrás que recogerlos en otra partida', 'They are behind you. If you have a save (or autosave) from before this point, load it. Otherwise you will have to get them in another playthrough')}{v.save.config.edition === 'original' ? '' : tr(' (Nueva Partida+ puede servir)', ' (New Game+ may help)')}.</p>}
      </div>
      <Pending items={items} v={v} />
      <p className="dim note">{cp.verification === 'probable' ? tr('Sin contrastar en el juego. ', 'Not cross-checked in game. ') : ''}{cp.note}</p>
      {passed
        ? <button type="button" className="btn ghost" onClick={revert}>{tr('Cargué una partida anterior', 'I loaded an earlier save')}</button>
        : <button type="button" className="btn ghost" onClick={() => toggle('checkpoint', cp.id, true)}>{tr('Ya pasé este punto', 'I already passed this point')}</button>}
    </section>
  );
}

export function AlertSwitch({ on }: { on: boolean }) {
  const setConfig = useGame((s) => s.setConfig);
  return (
    <div className="row">
      <Toggle checked={on} onChange={(alerts) => setConfig({ alerts })} label={tr('Alertas STOP (contiene spoilers)', 'STOP alerts (contains spoilers)')} />
      <b>{tr('Alertas STOP', 'STOP alerts')}</b> <Chip tone="warn">{tr('contiene spoilers', 'contains spoilers')}</Chip>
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
      {!on ? <p className="dim">{tr('Actívalas para ver qué recoger antes de cada punto sin retorno, con nombre y ubicación.', 'Turn them on to see what to pick up before each point of no return, with names and locations.')}</p> : (
        <>
          {here.map((cp) => <CheckpointCard key={cp.id} cp={cp} v={v} />)}
          {leaving.length > 0 && (
            <section className="stop-card stop" aria-label={tr(`STOP antes de salir de ${lvl.nameEs}`, `STOP before leaving ${lvl.nameEs}`)}>
              <h3>{tr(`STOP antes de salir de ${lvl.nameEs}`, `STOP before leaving ${lvl.nameEs}`)}</h3>
              <Pending items={leaving} v={v} />
            </section>
          )}
          {here.length === 0 && leaving.length === 0 && (
            <p className="dim">{tr(`No hay avisos que dar ahora en ${lvl.nameEs}: no tenemos puntos sin retorno documentados dentro del nivel. Pendientes aquí: ${pendingCount}.`, `Nothing to warn about in ${lvl.nameEs} right now: we have no documented points of no return inside this level. Still pending here: ${pendingCount}.`)}</p>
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
  if (isPassed(v.cat, cp, v.ctx.done)) return <p data-testid={`gate-${cp.id}`} className="dim">{missing === 1 ? tr('Punto superado: quedó 1 elemento atrás.', 'Point passed: 1 item was left behind.') : tr(`Punto superado: quedaron ${missing} elementos atrás.`, `Point passed: ${missing} items were left behind.`)}</p>;
  return (
    <div data-testid={`gate-${cp.id}`} className="stop-card stop">
      <h3>{tr('⚠ Cuidado: no sigas todavía', '⚠ Careful: do not move on yet')}</h3>
      <p>{missing === 1 ? tr('Más adelante hay un punto sin retorno y te falta 1 elemento de antes.', 'There is a point of no return ahead and you are still missing 1 item from before it.') : tr(`Más adelante hay un punto sin retorno y te faltan ${missing} elementos de antes.`, `There is a point of no return ahead and you are still missing ${missing} items from before it.`)}</p>
      <button type="button" className="btn" onClick={() => setConfig({ alerts: true })}>{tr('Ver cuáles (contiene spoilers)', 'Show which ones (contains spoilers)')}</button>
    </div>
  );
}
