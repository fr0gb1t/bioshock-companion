import { tr } from '../i18n';
import { useRef, useState } from 'react';
import { useGame } from '../store/useGame';

/** Botón para cargar un JSON exportado. Lo usan la pantalla inicial y «Partidas». */
export function ImportSave({ label, onImported }: { label: string; onImported?: () => void }) {
  const importJson = useGame((s) => s.importJson);
  const file = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState('');
  const load = async (f: File | undefined) => {
    if (!f) return;
    try { await importJson(await f.text()); setMsg(tr('Partida importada.', 'Save imported.')); onImported?.(); }
    catch (e) {
      // Los errores de formato y de esquema son técnicos: se sustituyen; los propios de la app ya vienen traducidos.
      const technical = !(e instanceof Error) || e.name === 'ZodError' || e.name === 'SyntaxError';
      const reason = technical ? tr('el archivo no es una partida válida.', 'the file is not a valid save.') : e.message;
      setMsg(tr(`No se pudo importar: ${reason}`, `Could not import: ${reason}`));
    }
  };
  return (
    <>
      <button type="button" className="btn ghost" onClick={() => file.current?.click()}>{label}</button>
      <input ref={file} type="file" accept="application/json,.json" aria-label={tr('Archivo de partida', 'Save file')} hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} />
      {msg && <span role="status" className="dim">{msg}</span>}
    </>
  );
}
