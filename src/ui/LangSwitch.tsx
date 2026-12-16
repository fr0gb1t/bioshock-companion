import { useGame } from '../store/useGame';
import { Seg } from './kit';

/** Cada idioma se nombra en sí mismo, para encontrarlo aunque no se entienda el actual. */
export function LangSwitch() {
  const lang = useGame((s) => s.lang); const setLanguage = useGame((s) => s.setLanguage);
  return <Seg label="Idioma / Language" value={lang} onChange={setLanguage} options={[{ id: 'es', label: 'ES' }, { id: 'en', label: 'EN' }]} />;
}
