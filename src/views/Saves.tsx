import { tr } from '../i18n';
import { difficultyLabel, editionLabel, formatDateTime } from '../i18n/labels';
import { kindLabel, targetName } from '../ui/logLabel';
import { useState } from 'react';
import { exportSave, saveStore } from '../store/persistence';
import { useGame } from '../store/useGame';
import { ImportSave } from '../ui/ImportSave';
import { Chip, Plate, Reveal } from '../ui/kit';
import { useView } from '../ui/useView';
import { ConfigForm, PlanPanel, Setup, hasSetupDraft } from './Setup';
import type { Save } from '../domain/types';

const download = (name: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

export function Saves() {
  const g = useGame(); const v = useView();
  const [creating, setCreating] = useState(hasSetupDraft); const [msg, setMsg] = useState(''); const [confirmReset, setConfirmReset] = useState(false);
  const [backups, setBackups] = useState<{ key: string; save: Save }[]>([]);
  if (creating || g.saves.length === 0) return <Setup onDone={() => setCreating(false)} />;
  const s = v?.save;
  return (
    <>
      <h1>{tr('Partidas', 'Saves')}</h1>
      <p className="lede">{tr('Todo se guarda en tu navegador. Exporta un archivo para llevarlo a otro dispositivo o dominio.', 'Everything is stored in your browser. Export a file to move it to another device or domain.')}</p>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn" onClick={() => setCreating(true)}>{tr('Nueva partida', 'New save')}</button>
        <ImportSave label={tr('Importar JSON', 'Import JSON')} />
        {msg && <span role="status" className="dim">{msg}</span>}
      </div>
      <div className="grid">
        {g.saves.map((x) => (
          <Plate key={x.id} fan={x.id === g.activeId}>
            <h2>{x.name}</h2><div className="row" style={{ gap: '0.3rem', margin: '0.4rem 0' }}><Chip>{editionLabel(x.config.edition)}</Chip><Chip>{difficultyLabel(x.config.difficulty)}</Chip>{x.id === g.activeId && <Chip tone="good">{tr('activa', 'active')}</Chip>}</div>
            <p className="dim" style={{ fontSize: '0.8rem' }}>{x.log.slice(0, x.cursor).length} {x.log.slice(0, x.cursor).length === 1 ? tr('acción · actualizada', 'action · updated') : tr('acciones · actualizada', 'actions · updated')} {formatDateTime(x.updatedAt)}</p>
            <div className="row"><button className="btn" onClick={() => g.selectSave(x.id)} disabled={x.id === g.activeId}>{tr('Usar', 'Use')}</button>
              <button className="btn ghost" onClick={() => download(`bioshock-${x.name.replace(/\W+/g, '_')}.json`, exportSave(x))}>{tr('Exportar', 'Export')}</button>
              <button className="btn danger" onClick={() => { if (confirm(tr(`¿Eliminar «${x.name}»? Esta acción no se puede deshacer.`, `Delete “${x.name}”? This cannot be undone.`))) void g.deleteSave(x.id); }}>{tr('Eliminar', 'Delete')}</button></div>
          </Plate>))}
      </div>
      {s && (
        <>
          <hr className="sep" /><h2>{tr(`Configuración de «${s.name}»`, `Setup of “${s.name}”`)}</h2>
          <div className="split" style={{ marginTop: '1rem' }}>
            <Plate flat><ConfigForm cfg={s.config} onChange={g.setConfig} /></Plate>
            <div className="stack"><PlanPanel cfg={s.config} />
              <Plate flat><h3>{tr('Copias de seguridad e historial', 'Backups and history')}</h3>
                <div className="row" style={{ margin: '0.5rem 0' }}><button className="btn ghost" onClick={async () => { await saveStore.backup(s); setBackups(await saveStore.listBackups(s.id)); }}>{tr('Crear copia ahora', 'Back up now')}</button><button className="btn ghost" onClick={async () => setBackups(await saveStore.listBackups(s.id))}>{tr('Ver copias', 'View backups')}</button></div>
                <Reveal open={backups.length > 0}><ul>{backups.map((b) => <li key={b.key}>{formatDateTime(b.save.updatedAt)} · {b.save.log.length} {tr('acciones', 'actions')} <button className="btn ghost" onClick={async () => { try { await g.importJson(JSON.stringify({ app: 'bioshock-companion', exportVersion: 1, save: { ...b.save, id: crypto.randomUUID(), name: tr(`${b.save.name} (copia)`, `${b.save.name} (copy)`) } })); setMsg(tr('Copia restaurada como partida nueva.', 'Backup restored as a new save.')); } catch (e) { setMsg(tr(`No se pudo restaurar: ${(e as Error).message}`, `Could not restore: ${(e as Error).message}`)); } }}>{tr('Restaurar como nueva', 'Restore as new')}</button></li>)}</ul></Reveal>
                <p className="eyebrow" style={{ marginTop: '0.8rem' }}>{tr('Últimas acciones', 'Latest actions')}</p>
                <ol className="dim" style={{ fontSize: '0.8rem', maxHeight: 160, overflowY: 'auto' }}>{s.log.slice(0, s.cursor).slice(-12).reverse().map((e) => <li key={e.seq}>{e.op === 'set' ? tr('Marcado', 'Marked') : tr('Desmarcado', 'Unmarked')} · {kindLabel(e.kind)} · {v ? targetName(v, e.kind, e.targetId) : e.targetId}</li>)}</ol>
              </Plate>
              <Plate flat><h3>{tr('Reiniciar progreso', 'Reset progress')}</h3><p className="dim">{tr('Borra las acciones de esta partida. Se guarda antes una copia de seguridad.', 'Erases the actions of this save. A backup is stored first.')}</p>
                {!confirmReset ? <button className="btn danger" onClick={() => setConfirmReset(true)}>{tr('Reiniciar…', 'Reset…')}</button> : <div className="row"><span>{tr('¿Seguro?', 'Are you sure?')}</span><button className="btn danger" onClick={() => { void g.resetProgress(); setConfirmReset(false); }}>{tr('Sí, reiniciar', 'Yes, reset')}</button><button className="btn ghost" onClick={() => setConfirmReset(false)}>{tr('Cancelar', 'Cancel')}</button></div>}
              </Plate>
            </div>
          </div>
        </>
      )}
    </>
  );
}
