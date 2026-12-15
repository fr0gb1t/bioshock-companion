# Modelo de datos

Definiciones completas en `src/domain/types.ts`. Aquí, lo esencial.

## Catálogo (estático)

| Entidad | Cantidad | Notas |
|---|---|---|
| Acts / Levels | 14 niveles | `order` define la fase mínima |
| Collectible | 261 | categorías: diario (122), plásmido, tónico, mejora (12), Little Sister (21), cámara, otros |
| Objective | 123 | `main / side / warning / decision`; los `milestone-Pxx` disparan revelaciones |
| HistoricalEvent | 45 | `safePhase`, `fullTitle`, `offGame`, fecha en el mundo |
| Character | 34 | rol seguro + hechos con puerta de fase |
| Relation | — | aristas entre personajes, con puerta de fase |
| Achievement | 68 | 65 base + 3 exclusivos de Legacy; requisitos (`all/any/count/restriction`) |
| Source / Conflict | 41 / 13 | ver SOURCES.md, UNCERTAINTIES.md |

Campos relevantes de `Collectible`: `phase`, `missable`, `missableNote`, `hints` (3 niveles + ubicación), `diary` (autor, resumen, `reveals`), `editions`.

`Requirement.count` acepta una categoría o varias (p. ej. *Tonic Collector* suma 53 tónicos de tres categorías).

## Guardado (`Save`)

```ts
{ id, name, schemaVersion: 1, createdAt, updatedAt,
  config: { edition, difficulty, noVitaChambers, wrenchOnly, littleSisters, spoilers, startedFresh, profile },
  log: LogEntry[], cursor: number,
  currentLevelId, achievementDates, hints }
```

`LogEntry = { seq, at, kind, id, op }` con `kind ∈ collectible | diary-heard | objective | achievement-confirmed | violation | …`.

Clave canónica de un elemento hecho: `kind:id` (`key()` en `engine/derive.ts`).

## Exportación

JSON `{ app: 'bioshock-companion', exportVersion: 1, save }`. La importación valida el esquema, migra si hace falta y crea una partida nueva (nunca pisa otra).
