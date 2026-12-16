import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameConfig } from '../domain/types';
import { evaluatePlan, PROFILES } from '../engine/plan';
import { useGame, DEFAULT_CONFIG } from '../store/useGame';
import { ImportSave } from '../ui/ImportSave';
import { Chip, Plate, Seg, Toggle } from '../ui/kit';

export function PlanPanel({ cfg }: { cfg: GameConfig }) {
  const cat = useGame((s) => s.catalog); const plan = useMemo(() => (cat ? evaluatePlan(cat.achievements, cfg) : null), [cat, cfg]);
  if (!cat || !plan) return null;
  const by = (r: string) => plan.items.filter((i) => i.reach === r);
  const name = (id: string) => cat.achievements.find((a) => a.id === id)!;
  const safe = (id: string) => (name(id).spoilerLevel === 0 ? name(id).nameEn : 'Logro secreto');
  return (
    <Plate fan>
      <span className="eyebrow">Con esta configuración</span>
      <motion.h2 key={plan.runsNeeded} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{plan.runsNeeded} partida{plan.runsNeeded > 1 ? 's' : ''} para cubrir todos los logros</motion.h2>
      <div className="row" style={{ gap: '0.4rem', margin: '0.5rem 0' }}><Chip tone="good">{by('reachable').length} alcanzables</Chip><Chip tone="warn">{by('needs-action').length} requieren acción</Chip><Chip tone="bad">{by('excluded').length} excluidos</Chip></div>
      {[...by('excluded'), ...by('needs-action')].slice(0, 8).map((i) => <p key={i.id} className="m" style={{ margin: '0.2rem 0' }}><b>{safe(i.id)}:</b> {i.reason}</p>)}
      {plan.notes.map((n) => <p key={n} className="dim" style={{ fontSize: '0.8rem', margin: '0.3rem 0' }}>• {n}</p>)}
    </Plate>
  );
}

export function ConfigForm({ cfg, onChange }: { cfg: GameConfig; onChange: (p: Partial<GameConfig>) => void }) {
  return (
    <div className="stack">
      <div><span className="eyebrow">Edición</span><br /><Seg label="Edición" value={cfg.edition} onChange={(edition) => onChange({ edition, ...(edition === 'original' && cfg.difficulty === 'survivor' ? { difficulty: 'hard' as const } : {}) })} options={[{ id: 'original', label: 'Original 2007' }, { id: 'remastered', label: 'Remastered' }, { id: 'legacy', label: 'Legacy 2026' }]} /><p className="dim" style={{ fontSize: '0.8rem' }}>El original de 2007 no tiene logros de Steam; Remastered pasó a llamarse Legacy.</p></div>
      <div><span className="eyebrow">Dificultad</span><br /><Seg label="Dificultad" value={cfg.difficulty} onChange={(difficulty) => onChange({ difficulty })} options={[{ id: 'easy', label: 'Fácil' }, { id: 'medium', label: 'Medio' }, { id: 'hard', label: 'Difícil' }, ...(cfg.edition === 'original' ? [] : [{ id: 'survivor' as const, label: 'Survivor' }])]} />{cfg.edition === 'original' && <p className="dim" style={{ fontSize: '0.8rem' }}>Survivor solo existe en Remastered y Legacy.</p>}</div>
      <label className="row"><Toggle checked={cfg.disableVitaChambers} onChange={(disableVitaChambers) => onChange({ disableVitaChambers })} label="Vita-Cámaras desactivadas" /> Vita-Cámaras desactivadas</label>
      <label className="row"><Toggle checked={cfg.wrenchOnly} onChange={(wrenchOnly) => onChange({ wrenchOnly })} label="Solo llave inglesa" /> Solo llave, plásmidos y torretas hackeadas</label>
      <div><span className="eyebrow">Little Sisters</span><br /><Seg label="Little Sisters" value={cfg.littleSisters} onChange={(littleSisters) => onChange({ littleSisters })} options={[{ id: 'rescue', label: 'Rescatar a todas' }, { id: 'harvest', label: 'Cosechar' }, { id: 'mixed', label: 'Mixto' }]} /></div>
      <div><span className="eyebrow">Protección contra spoilers</span><br /><Seg label="Spoilers" value={cfg.spoilers} onChange={(spoilers) => onChange({ spoilers })} options={[{ id: 'discovery', label: 'Descubrimiento' }, { id: 'completionist', label: 'Completista' }, { id: 'unrestricted', label: 'Sin restricciones' }]} /></div>
      <div><span className="eyebrow">Partida</span><br /><Seg label="Inicio" value={cfg.startedFresh ? 'new' : 'ongoing'} onChange={(x) => onChange({ startedFresh: x === 'new' })} options={[{ id: 'new', label: 'Nueva' }, { id: 'ongoing', label: 'Ya iniciada' }]} /></div>
    </div>
  );
}

export function Setup({ onDone }: { onDone?: () => void }) {
  const create = useGame((s) => s.createSave); const nav = useNavigate();
  const [cfg, setCfg] = useState<GameConfig>(DEFAULT_CONFIG); const [name, setName] = useState('Mi partida'); const [profile, setProfile] = useState('max-efficiency');
  const [level, setLevel] = useState('welcome-to-rapture'); const [busy, setBusy] = useState(false); const cat = useGame((s) => s.catalog);
  const pick = (id: string) => { const { label: _l, description: _d, ...rest } = PROFILES[id]!; setProfile(id); setCfg((c) => ({ ...c, ...rest })); };
  const go = async () => { if (busy) return; setBusy(true); await create(name, cfg); if (!cfg.startedFresh) useGame.getState().setCurrentLevel(level); onDone?.(); nav('/'); };
  return (
    <div style={{ maxWidth: '100%' }}>
      <h1>Nueva partida</h1>
      <p className="lede">Elige cómo quieres jugar. Verás al instante qué logros siguen alcanzables. Puedes cambiarlo después sin perder progreso.</p>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <span className="dim">¿Ya tienes una partida guardada?</span>
        <ImportSave label="Importar partida" onImported={() => { onDone?.(); nav('/'); }} />
      </div>
      <div className="split">
        <div className="stack">
          <Plate flat><label className="stack"><span className="eyebrow">Nombre</span><input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label></Plate>
          <Plate flat><span className="eyebrow">Perfil</span><div className="stack" style={{ marginTop: '0.5rem' }}>{Object.entries(PROFILES).map(([id, p]) => (
            <button key={id} className={`btn ghost ${profile === id ? 'is-selected' : ''}`} style={{ textAlign: 'left' }} onClick={() => pick(id)} aria-pressed={profile === id}><b>{p.label}</b><br /><span style={{ textTransform: 'none', letterSpacing: 0 }}>{p.description}</span></button>))}</div></Plate>
          {!cfg.startedFresh && cat && <Plate flat><label className="stack"><span className="eyebrow">¿Dónde estás ahora?</span><select value={level} onChange={(e) => setLevel(e.target.value)}>{cat.levels.map((l) => <option key={l.id} value={l.id}>{l.order}. {l.nameEs}</option>)}</select><span className="dim" style={{ fontSize: '0.8rem' }}>No se marcará nada como obtenido sin tu confirmación.</span></label></Plate>}
        </div>
        <div className="stack"><Plate flat><ConfigForm cfg={cfg} onChange={(p) => { setProfile('custom'); setCfg((c) => ({ ...c, ...p })); }} /></Plate><PlanPanel cfg={cfg} /><button className="btn" onClick={go} disabled={busy}>Comenzar partida</button></div>
      </div>
    </div>
  );
}
