# Actualizar contenido

El catálogo (`src/data/*.json`) **se genera**; no se edita a mano. La fuente de verdad editable está en `research/` y en `scripts/`.

## Flujo general

1. Editar la fuente: `research/01-logros.json` (logros), `02-coleccionables.json`, `03-historia.json`, `04-resumenes-*.json` (resúmenes de diarios) o los textos seguros en `scripts/safe-text.mjs`.
2. `pnpm catalog` → regenera `src/data/*.json` y valida integridad (referencias, niveles, fases).
3. `pnpm exec vitest run` → los tests de catálogo comprueban totales, integridad y la barrida anti-spoilers.
4. `pnpm docs:gen` si cambiaron fuentes o conflictos.
5. `pnpm build` y desplegar (ver [DEPLOY.md](./DEPLOY.md)).

## Casos frecuentes

- **Nuevo logro / cambio en Steam:** añadirlo en `01-logros.json` con `appid`, nombre, descripción, `hidden`, hashes de ícono (`iconLocked/iconUnlocked` de la CDN de Steam), ediciones y requisitos. Ajustar el total esperado en `src/data/__tests__/catalog.test.ts`.
- **Corregir ubicación de un coleccionable:** editar su entrada en `02-coleccionables.json` y **añadir la fuente** (`verified_sources`). Si dos fuentes discrepan, registrar un conflicto en `conflicts` y marcar la certeza.
- **Nuevo evento histórico:** añadirlo en `03-historia.json` con `safePhase`; añadir su título neutro en `SAFE_EVENT_TITLE` (`safe-text.mjs`). El test impide revelarlo antes de su fase.
- **Nueva edición o DLC:** ampliar `Edition` en `types.ts`, marcar elementos con `editions` y revisar `evaluatePlan`.
- **Dato dudoso:** nunca rellenar por intuición. Marcar `[NO VERIFICADO]` y listarlo en UNCERTAINTIES.

## Reglas editoriales

- Todo texto visible antes de la fase 9 debe ser seguro: sin identidad real de Atlas/Fontaine, sin el condicionamiento de Jack, sin finales.
- Los resúmenes de diarios son paráfrasis breves; no copiar texto de las wikis.
- Cada cambio debe poder rastrearse a una fuente del registro.
