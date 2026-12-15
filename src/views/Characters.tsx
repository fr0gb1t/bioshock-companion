import { LayoutGroup, motion } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import { visibleCharacters, visibleFacts, visibleRelations } from '../engine/select';
import { Chip, Plate } from '../ui/kit';
import { useView } from '../ui/useView';

export function Characters() {
  const v = useView(); const [sp] = useSearchParams(); if (!v) return null;
  const chars = visibleCharacters(v.cat.characters, v.ctx); const set = new Set(chars.map((c) => c.id));
  const rels = visibleRelations(v.cat.relations, set, v.ctx); const sel = sp.get('c');
  return (
    <>
      <h1>Archivo de personajes</h1>
      <p className="lede">Las fichas crecen a medida que descubres información. Solo ves lo que tu partida ha revelado.</p>
      {chars.length === 0 && <Plate><p className="voice">Aún no conoces a nadie. Los nombres aparecerán cuando los diarios y las voces de Rapture los mencionen.</p></Plate>}
      <LayoutGroup><div className="grid">
        {chars.map((c) => { const facts = visibleFacts(c, v.ctx); const mine = rels.filter((r) => r.from === c.id || r.to === c.id); return (
          <motion.div layout key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Plate fan className={sel === c.id ? 'sel' : ''}>
              <span className="eyebrow">{c.verification !== 'verified' ? 'ficha sin contrastar' : 'ficha'}</span><h2>{c.nameEs}</h2>
              <ul style={{ paddingLeft: '1.1rem' }}>{facts.map((f) => <motion.li layout key={f.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{f.text}{f.spoiler && <> <Chip tone="warn">revelación</Chip></>}</motion.li>)}</ul>
              {mine.length > 0 && <div className="m dim"><b>Relaciones:</b> {mine.map((r) => { const o = v.cat.characters.find((x) => x.id === (r.from === c.id ? r.to : r.from)); return `${r.from === c.id ? '' : '← '}${r.label}${r.from === c.id ? ' →' : ''} ${o?.nameEs}`; }).join(' · ')}</div>}
              <Link to="/relaciones">Ver en la red</Link>
            </Plate>
          </motion.div>); })}
      </div></LayoutGroup>
    </>
  );
}
