import { useRef, useState } from 'react';
import { useGame } from '../store/useGame';

/** Botón para cargar un JSON exportado. Lo usan la pantalla inicial y «Partidas». */
export function ImportSave({ label, onImported }: { label: string; onImported?: () => void }) {
  const importJson = useGame((s) => s.importJson);
  const file = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState('');
  const load = async (f: File | undefined) => {
    if (!f) return;
    try { await importJson(await f.text()); setMsg('Partida importada.'); onImported?.(); }
    catch (e) {
      // Los errores de formato y de esquema son técnicos: se traducen; los propios de la app ya vienen en español.
      const technical = !(e instanceof Error) || e.name === 'ZodError' || e.name === 'SyntaxError';
      setMsg(`No se pudo importar: ${technical ? 'el archivo no es una partida válida.' : e.message}`);
    }
  };
  return (
    <>
      <button type="button" className="btn ghost" onClick={() => file.current?.click()}>{label}</button>
      <input ref={file} type="file" accept="application/json,.json" aria-label="Archivo de partida" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} />
      {msg && <span role="status" className="dim">{msg}</span>}
    </>
  );
}
