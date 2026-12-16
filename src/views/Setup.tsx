import { getLang, tr } from '../i18n';
import { difficultyLabel, editionLabel } from '../i18n/labels';
import { LangSwitch } from '../ui/LangSwitch';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameConfig } from '../domain/types';
import { evaluatePlan, profileConfig, PROFILES } from '../engine/plan';
import { useGame, DEFAULT_CONFIG } from '../store/useGame';
import { ImportSave } from '../ui/ImportSave';
import { Chip, Plate, Seg, Toggle } from '../ui/kit';

export function PlanPanel({ cfg }: { cfg: GameConfig }) {
  const cat = useGame((s) => s.catalog); const plan = useMemo(() => (cat ? evaluatePlan(cat.achievements, cfg) : null), [cat, cfg]);
  if (!cat || !plan) return null;
  const by = (r: string) => plan.items.filter((i) => i.reach === r);
  const name = (id: string) => cat.achievements.find((a) => a.id === id)!;
  const safe = (id: string) => (name(id).spoilerLevel === 0 ? name(id).nameEs : tr('Logro secreto', 'Secret achievement'));
  return (
    <Plate fan>
      <span className="eyebrow">{tr('Con esta configuración', 'With this setup')}</span>
      <motion.h2 key={plan.runsNeeded} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{plan.runsNeeded > 1 ? tr(`${plan.runsNeeded} partidas para cubrir todos los logros`, `${plan.runsNeeded} playthroughs to cover every achievement`) : tr(`${plan.runsNeeded} partida para cubrir todos los logros`, `${plan.runsNeeded} playthrough to cover every achievement`)}</motion.h2>
      <div className="row" style={{ gap: '0.4rem', margin: '0.5rem 0' }}><Chip tone="good">{by('reachable').length} {tr('alcanzables', 'reachable')}</Chip><Chip tone="warn">{by('needs-action').length} {by('needs-action').length === 1 ? tr('requiere acción', 'needs action') : tr('requieren acción', 'need action')}</Chip><Chip tone="bad">{by('excluded').length} {by('excluded').length === 1 ? tr('excluido', 'excluded') : tr('excluidos', 'excluded')}</Chip></div>
      {[...by('excluded'), ...by('needs-action')].slice(0, 8).map((i) => <p key={i.id} className="m" style={{ margin: '0.2rem 0' }}><b>{safe(i.id)}:</b> {i.reason}</p>)}
      {plan.notes.map((n) => <p key={n} className="dim" style={{ fontSize: '0.8rem', margin: '0.3rem 0' }}>• {n}</p>)}
    </Plate>
  );
}

export function ConfigForm({ cfg, onChange }: { cfg: GameConfig; onChange: (p: Partial<GameConfig>) => void }) {
  return (
    <div className="stack">
      <div><span className="eyebrow">{tr('Edición', 'Edition')}</span><br /><Seg label={tr('Edición', 'Edition')} value={cfg.edition} onChange={(edition) => onChange({ edition, ...(edition === 'original' && cfg.difficulty === 'survivor' ? { difficulty: 'hard' as const } : {}) })} options={(['original', 'remastered', 'legacy'] as const).map((id) => ({ id, label: editionLabel(id) }))} /><p className="dim" style={{ fontSize: '0.8rem' }}>{tr('El original de 2007 no tiene logros de Steam; Remastered pasó a llamarse Legacy.', 'The 2007 original has no Steam achievements; Remastered was renamed Legacy.')}</p></div>
      <div><span className="eyebrow">{tr('Dificultad', 'Difficulty')}</span><br /><Seg label={tr('Dificultad', 'Difficulty')} value={cfg.difficulty} onChange={(difficulty) => onChange({ difficulty })} options={(['easy', 'medium', 'hard', 'survivor'] as const).filter((d) => d !== 'survivor' || cfg.edition !== 'original').map((id) => ({ id, label: difficultyLabel(id) }))} />{cfg.edition === 'original' && <p className="dim" style={{ fontSize: '0.8rem' }}>{tr('Superviviente solo existe en Remastered y Legacy.', 'Survivor only exists in Remastered and Legacy.')}</p>}</div>
      <label className="row"><Toggle checked={cfg.disableVitaChambers} onChange={(disableVitaChambers) => onChange({ disableVitaChambers })} label={tr('Vita-Cámaras desactivadas', 'Vita-Chambers disabled')} /> {tr('Vita-Cámaras desactivadas', 'Vita-Chambers disabled')}</label>
      <label className="row"><Toggle checked={cfg.wrenchOnly} onChange={(wrenchOnly) => onChange({ wrenchOnly })} label={tr('Solo llave inglesa', 'Wrench only')} /> {tr('Solo llave, plásmidos y torretas pirateadas', 'Wrench, plasmids and hacked turrets only')}</label>
      <div><span className="eyebrow">Little Sisters</span><br /><Seg label="Little Sisters" value={cfg.littleSisters} onChange={(littleSisters) => onChange({ littleSisters })} options={[{ id: 'rescue', label: tr('Rescatar a todas', 'Rescue all') }, { id: 'harvest', label: tr('Cosechar', 'Harvest') }, { id: 'mixed', label: tr('Mixto', 'Mixed') }]} /></div>
      <div><span className="eyebrow">{tr('Protección contra spoilers', 'Spoiler protection')}</span><br /><Seg label={tr('Spoilers', 'Spoiler mode')} value={cfg.spoilers} onChange={(spoilers) => onChange({ spoilers })} options={[{ id: 'discovery', label: tr('Descubrimiento', 'Discovery') }, { id: 'completionist', label: tr('Completista', 'Completionist') }, { id: 'unrestricted', label: tr('Sin restricciones', 'Unrestricted') }]} /></div>
      <div><span className="eyebrow">{tr('Partida', 'Playthrough')}</span><br /><Seg label={tr('Inicio', 'Start')} value={cfg.startedFresh ? 'new' : 'ongoing'} onChange={(x) => onChange({ startedFresh: x === 'new' })} options={[{ id: 'new', label: tr('Nueva', 'New') }, { id: 'ongoing', label: tr('Ya iniciada', 'Already started') }]} /></div>
    </div>
  );
}

interface Draft { cfg: GameConfig; name: string; profile: string; level: string }
/** Solo sobrevive al remontaje que provoca cambiar de idioma. */
let draft: Draft | null = null;
export const hasSetupDraft = (): boolean => draft !== null;

export function Setup({ onDone }: { onDone?: () => void }) {
  const create = useGame((s) => s.createSave); const nav = useNavigate();
  const [cfg, setCfg] = useState<GameConfig>(() => draft?.cfg ?? { ...DEFAULT_CONFIG, ...profileConfig('max-efficiency', DEFAULT_CONFIG.edition) });
  const [name, setName] = useState(() => draft?.name ?? tr('Mi partida', 'My playthrough')); const [profile, setProfile] = useState(() => draft?.profile ?? 'max-efficiency');
  const [level, setLevel] = useState(() => draft?.level ?? 'welcome-to-rapture');
  // El borrador se copia en cada cambio: el montaje nuevo lo lee antes de que se desmonte el anterior.
  useEffect(() => { draft = { cfg, name, profile, level }; });
  useEffect(() => {
    const mountedIn = getLang();
    return () => { if (getLang() === mountedIn) draft = null; };
  }, []);
const [busy, setBusy] = useState(false); const cat = useGame((s) => s.catalog);
  const pick = (id: string) => { setProfile(id); setCfg((c) => ({ ...c, ...profileConfig(id, c.edition) })); };
  // Cambiar de edición no abandona «máxima eficiencia»: su dificultad depende de la edición (Survivor no existe en 2007).
  const change = (p: Partial<GameConfig>) => {
    if (p.edition && profile === 'max-efficiency') {
      const { difficulty } = profileConfig(profile, p.edition);
      setCfg((c) => ({ ...c, ...p, difficulty: difficulty! }));
      return;
    }
    setProfile('custom'); setCfg((c) => ({ ...c, ...p }));
  };
  const go = async () => { if (busy) return; setBusy(true); await create(name, cfg); if (!cfg.startedFresh) useGame.getState().setCurrentLevel(level); onDone?.(); nav('/'); };
  return (
    <div style={{ maxWidth: '100%' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><h1>{tr('Nueva partida', 'New playthrough')}</h1><LangSwitch /></div>
      <p className="lede">{tr('Elige cómo quieres jugar. Verás al instante qué logros siguen alcanzables. Puedes cambiarlo después sin perder progreso.', 'Choose how you want to play. You will see right away which achievements are still reachable. You can change it later without losing progress.')}</p>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <span className="dim">{tr('¿Ya tienes una partida guardada?', 'Already have a saved game?')}</span>
        <ImportSave label={tr('Importar partida', 'Import save')} onImported={() => { onDone?.(); nav('/'); }} />
      </div>
      <div className="split">
        <div className="stack">
          <Plate flat><label className="stack"><span className="eyebrow">{tr('Nombre', 'Name')}</span><input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label></Plate>
          <Plate flat><span className="eyebrow">{tr('Perfil', 'Profile')}</span><div className="stack" style={{ marginTop: '0.5rem' }}>{Object.entries(PROFILES).map(([id, p]) => (
            <button key={id} className={`btn ghost ${profile === id ? 'is-selected' : ''}`} style={{ textAlign: 'left' }} onClick={() => pick(id)} aria-pressed={profile === id}><b>{p.label}</b><br /><span style={{ textTransform: 'none', letterSpacing: 0 }}>{p.description}</span></button>))}</div></Plate>
          {!cfg.startedFresh && cat && <Plate flat><label className="stack"><span className="eyebrow">{tr('¿Dónde estás ahora?', 'Where are you now?')}</span><select value={level} onChange={(e) => setLevel(e.target.value)}>{cat.levels.map((l) => <option key={l.id} value={l.id}>{l.order}. {l.nameEs}</option>)}</select><span className="dim" style={{ fontSize: '0.8rem' }}>{tr('No se marcará nada como obtenido sin tu confirmación.', 'Nothing will be marked as collected without your confirmation.')}</span></label></Plate>}
        </div>
        <div className="stack"><Plate flat><ConfigForm cfg={cfg} onChange={change} /></Plate><PlanPanel cfg={cfg} /><button className="btn" onClick={go} disabled={busy}>{tr('Comenzar partida', 'Start playthrough')}</button></div>
      </div>
    </div>
  );
}
