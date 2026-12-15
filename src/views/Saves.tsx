import { useRef, useState } from 'react';
import { exportSave, saveStore } from '../store/persistence';
import { useGame } from '../store/useGame';
import { Chip, Plate, Reveal } from '../ui/kit';
import { useView } from '../ui/useView';
import { ConfigForm, PlanPanel, Setup } from './Setup';
import type { Save } from '../domain/types';

const download = (name: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

export function Saves() {
  const g = useGame(); const v = useView(); const file = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false); const [msg, setMsg] = useState(''); const [confirmReset, setConfirmReset] = useState(false);
  const [backups, setBackups] = useState<{ key: string; save: Save }[]>([]);
  const imp = async (f: File | undefined) => { if (!f) return; try { await g.importJson(await f.text()); setMsg('Partida importada.'); } catch (e) { setMsg(`No se pudo importar: ${(e as Error).message}`); } };
  if (creating || g.saves.length === 0) return <Setup onDone={() => setCreating(false)} />;
  const s = v?.save;
  return (
    <>
      <h1>Partidas</h1>
      <p className="lede">Todo se guarda en tu navegador. Exporta un archivo para llevarlo a otro dispositivo o dominio.</p>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn" onClick={() => setCreating(true)}>Nueva partida</button>
        <button className="btn ghost" onClick={() => file.current?.click()}>Importar JSON</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void imp(e.target.files?.[0]); e.target.value = ''; }} />
        {msg && <span role="status" className="dim">{msg}</span>}
      </div>
      <div className="grid">
        {g.saves.map((x) => (
          <Plate key={x.id} fan={x.id === g.activeId}>
            <h2>{x.name}</h2><div className="row" style={{ gap: '0.3rem', margin: '0.4rem 0' }}><Chip>{x.config.edition}</Chip><Chip>{x.config.difficulty}</Chip>{x.id === g.activeId && <Chip tone="good">activa</Chip>}</div>
            <p className="dim" style={{ fontSize: '0.8rem' }}>{x.log.slice(0, x.cursor).length} acciones · actualizada {new Date(x.updatedAt).toLocaleString()}</p>
            <div className="row"><button className="btn" onClick={() => g.selectSave(x.id)} disabled={x.id === g.activeId}>Usar</button>
              <button className="btn ghost" onClick={() => download(`bioshock-${x.name.replace(/\W+/g, '_')}.json`, exportSave(x))}>Exportar</button>
              <button className="btn danger" onClick={() => { if (confirm(`¿Eliminar «${x.name}»? Esta acción no se puede deshacer.`)) void g.deleteSave(x.id); }}>Eliminar</button></div>
          </Plate>))}
      </div>
      {s && (
        <>
          <hr className="sep" /><h2>Configuración de «{s.name}»</h2>
          <div className="split" style={{ marginTop: '1rem' }}>
            <Plate flat><ConfigForm cfg={s.config} onChange={g.setConfig} /></Plate>
            <div className="stack"><PlanPanel cfg={s.config} />
              <Plate flat><h3>Copias de seguridad e historial</h3>
                <div className="row" style={{ margin: '0.5rem 0' }}><button className="btn ghost" onClick={async () => { await saveStore.backup(s); setBackups(await saveStore.listBackups(s.id)); }}>Crear copia ahora</button><button className="btn ghost" onClick={async () => setBackups(await saveStore.listBackups(s.id))}>Ver copias</button></div>
                <Reveal open={backups.length > 0}><ul>{backups.map((b) => <li key={b.key}>{new Date(b.save.updatedAt).toLocaleString()} · {b.save.log.length} acciones <button className="btn ghost" onClick={async () => { try { await g.importJson(JSON.stringify({ app: 'bioshock-companion', exportVersion: 1, save: { ...b.save, id: crypto.randomUUID(), name: `${b.save.name} (copia)` } })); setMsg('Copia restaurada como partida nueva.'); } catch (e) { setMsg(`No se pudo restaurar: ${(e as Error).message}`); } }}>Restaurar como nueva</button></li>)}</ul></Reveal>
                <p className="eyebrow" style={{ marginTop: '0.8rem' }}>Últimas acciones</p>
                <ol className="dim" style={{ fontSize: '0.8rem', maxHeight: 160, overflowY: 'auto' }}>{s.log.slice(0, s.cursor).slice(-12).reverse().map((e) => <li key={e.seq}>{e.op === 'set' ? 'Marcado' : 'Desmarcado'} {e.kind} · {e.targetId}</li>)}</ol>
              </Plate>
              <Plate flat><h3>Reiniciar progreso</h3><p className="dim">Borra las acciones de esta partida. Se guarda antes una copia de seguridad.</p>
                {!confirmReset ? <button className="btn danger" onClick={() => setConfirmReset(true)}>Reiniciar…</button> : <div className="row"><span>¿Seguro?</span><button className="btn danger" onClick={() => { void g.resetProgress(); setConfirmReset(false); }}>Sí, reiniciar</button><button className="btn ghost" onClick={() => setConfirmReset(false)}>Cancelar</button></div>}
              </Plate>
            </div>
          </div>
        </>
      )}
    </>
  );
}
