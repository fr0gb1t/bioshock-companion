import type { Difficulty, EditionId } from '../domain/types';
import { getLang, tr } from '.';

/** Nombres visibles de valores internos. Son funciones: el idioma puede cambiar en cualquier momento. */
export const difficultyLabel = (d: Difficulty): string =>
  ({ easy: tr('Fácil', 'Easy'), medium: tr('Media', 'Medium'), hard: tr('Difícil', 'Hard'), survivor: tr('Superviviente', 'Survivor') })[d];

export const editionLabel = (e: EditionId): string => ({ original: 'Original 2007', remastered: 'Remastered', legacy: 'Legacy 2026' })[e];

export function categoryLabel(category: string): string {
  const names: Record<string, string> = {
    'audio-diary': tr('Entrada de diario', 'Audio diary'), plasmid: tr('Plásmido', 'Plasmid'), 'tonic-physical': tr('Tónico físico', 'Physical tonic'),
    'tonic-engineering': tr('Tónico ingeniería', 'Engineering tonic'), 'tonic-combat': tr('Tónico combate', 'Combat tonic'),
    'weapon-upgrade': tr('Mejora de arma', 'Weapon upgrade'), 'little-sister': 'Little Sister', 'research-photo': tr('Investigación', 'Research'),
    craftable: tr('Fabricable', 'Craftable'), secret: tr('Secreto', 'Secret'), other: tr('Otro', 'Other'),
  };
  return names[category] ?? category;
}

const locale = () => (getLang() === 'es' ? 'es-ES' : 'en-US');
export const formatDate = (at: number): string => new Date(at).toLocaleDateString(locale());
export const formatDateTime = (at: number): string => new Date(at).toLocaleString(locale());
