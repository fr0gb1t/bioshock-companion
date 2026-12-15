import { LayoutGroup } from 'motion/react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collectibleVisibility, maskedName } from '../engine/select';
import { ItemRow, categoryLabel } from '../ui/ItemRow';
import { Meter } from '../ui/kit';
import { byAppearance } from '../engine/lost';
import { applicable, isPicked, lostIds } from '../ui/stats';
import { useView } from '../ui/useView';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function Collectibles() {
  const v = useView(); const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? ''; const cat = sp.get('cat') ?? ''; const lvl = sp.get('lvl') ?? ''; const st = sp.get('st') ?? '';
  const set = (k: string, val: string) => { const n = new URLSearchParams(sp); if (val) n.set(k, val); else n.delete(k); setSp(n, { replace: true }); };
  const lost = useMemo(() => (v ? lostIds(v) : new Set<string>()), [v]);
  const list = useMemo(() => {
    if (!v) return [];
    return [...applicable(v)].sort(byAppearance(v.cat)).filter((c) => {
      const picked = isPicked(v, c);
      const vis = collectibleVisibility(c, v.ctx, picked);
      if (vis === 'hidden') return false;
      if (cat && c.category !== cat) return false;
      if (lvl && c.levelId !== lvl) return false;
      if (st === 'pending' && picked) return false;
      if (st === 'done' && !picked) return false;
      if (st === 'missable' && !(c.missable && !picked)) return false;
      if (st === 'lost' && !lost.has(c.id)) return false;
      if (q && !norm(vis === 'masked' ? maskedName(c) : `${c.nameEs} ${c.nameEn}`).includes(norm(q))) return false;
      return true;
    });
  }, [v, q, cat, lvl, st, lost]);
  if (!v) return null;
  const all = applicable(v); const pickedN = all.filter((c) => isPicked(v, c)).length;
  const cats = [...new Set(all.map((c) => c.category))];
  return (
    <>
      <h1>Archivo de coleccionables</h1>
      <p className="lede">Ordenados por aparición: nivel en orden de recorrido y, dentro de cada nivel, por categoría y número de recogida de la guía. Las ubicaciones están escritas pero ocultas. Revela la ayuda paso a paso: zona, pista, ubicación exacta. Revelar no marca nada como obtenido.</p>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <div style={{ flex: '1 1 260px' }}><Meter value={pickedN} max={all.length} label="Coleccionables obtenidos" /><span className="dim" style={{ fontSize: '0.8rem' }}>{pickedN}/{all.length} obtenidos · {list.length} mostrados</span></div>
        <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Filtrar…" aria-label="Filtrar por nombre" />
        <select value={cat} onChange={(e) => set('cat', e.target.value)} aria-label="Categoría"><option value="">Todas las categorías</option>{cats.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}</select>
        <select value={lvl} onChange={(e) => set('lvl', e.target.value)} aria-label="Nivel"><option value="">Todos los niveles</option>{v.cat.levels.filter((l) => l.order <= Math.max(v.ctx.phase, 1) || v.save.config.spoilers === 'unrestricted').map((l) => <option key={l.id} value={l.id}>{l.nameEs}</option>)}</select>
        <select value={st} onChange={(e) => set('st', e.target.value)} aria-label="Estado"><option value="">Todos</option><option value="pending">Pendientes</option><option value="done">Obtenidos</option><option value="missable">Perdibles pendientes</option><option value="lost">Ya perdidos</option></select>
      </div>
      <LayoutGroup><ul style={{ padding: 0, margin: 0 }}>{list.map((c) => <ItemRow key={c.id} c={c} v={v} />)}</ul></LayoutGroup>
      {list.length === 0 && <p className="dim">Nada que mostrar con estos filtros. En modo descubrimiento solo aparecen los niveles que ya alcanzaste.</p>}
    </>
  );
}
