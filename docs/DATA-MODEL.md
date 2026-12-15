# Modelo de datos

Definiciones completas en `src/domain/types.ts`. Aquí, lo esencial.

## Catálogo (estático)

| Entidad | Cantidad | Notas |
|---|---|---|
| Acts / Levels | 5 actos / 14 niveles | `order` define la fase mínima |
| Collectible | 261 | `audio-diary` 122, `plasmid` 11, tónicos 58 (`tonic-combat` 20 / `tonic-engineering` 18 / `tonic-physical` 20), `weapon-upgrade` 12, `little-sister` 21, `research-photo` 11, `secret` 16, `other` 10 |
| Objective | 111 | `main` 94 · `side` 10 · `warning` 7 (el tipo admite `decision`); los `milestone-Pxx` disparan revelaciones |
| HistoricalEvent | 45 | `safePhase`, `fullTitle`, `offGame`, fecha en el mundo |
| Character | 34 | rol seguro + hechos con puerta de fase |
| Relation | 27 | aristas entre personajes, con puerta de fase |
| Achievement | 68 | 65 base + 3 exclusivos de Legacy; requisitos (`all/any/count/restriction`) |
| Source / Conflict | 41 / 13 | ver SOURCES.md, UNCERTAINTIES.md |

Campos relevantes de `Collectible`: `phase`, `missable`, `missableNote`, `hints` (3 niveles + ubicación), `diary` (autor, resumen, `reveals`), `editions`.

`Requirement.count` acepta una categoría o varias (p. ej. *Tonic Collector* suma 53 tónicos de tres categorías).

## Guardado (`Save`)

```ts
{ id, name, schemaVersion: 1, createdAt, updatedAt,
  config: { edition, difficulty, goal, disableVitaChambers, wrenchOnly, noPlasmids, littleSisters, spoilers, startedFresh },
  log: LogEntry[], cursor: number,
  currentLevelId, achievementDates, hints? }
```

`LogEntry = { seq, at, kind, targetId, op }` con `kind ∈ objective | collectible | diary-heard | photo | achievement-confirmed | phase | violation` y `op ∈ set | unset`.

Clave canónica de un elemento hecho: `kind:id` (`key()` en `engine/derive.ts`).

## Exportación

JSON `{ app: 'bioshock-companion', exportVersion: 1, save }`. La importación valida el esquema, migra si hace falta y crea una partida nueva (nunca pisa otra).
