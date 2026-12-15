# Arquitectura

## Stack

React 19 + TypeScript + Vite · Zustand (estado) · IndexedDB vía `idb-keyval` · Motion (`motion/react`) para animación de interfaz · zod (validación de guardados) · Vitest + Testing Library + `fake-indexeddb`. Despliegue estático en Cloudflare Pages.

## Capas

```
research/*.json  ──(scripts/build-catalog.mjs + safe-text.mjs)──▶  src/data/*.json   (catálogo estático, versionado)
                                                                        │
src/domain/types.ts   entidades y contratos                             ▼
src/engine/           derive · actions · select · plan · validate · spoilers   (puro, sin React)
src/store/            persistence (IndexedDB, zod, backups) · useGame (zustand)
src/ui, src/views     presentación; solo consume selectores del motor
```

El motor no importa React: toda la lógica de negocio es una función pura sobre `(catálogo, guardado)` y por eso se prueba sin interfaz.

## Estado derivado (event sourcing)

Una partida (`Save`) guarda **solo** un registro append-only `log: LogEntry[]` y un `cursor`. Cada acción del usuario (recoger un coleccionable, marcar un diario como escuchado, completar un objetivo, confirmar un logro) es una entrada.

- **Deshacer / rehacer** mueven el `cursor`; al registrar una acción nueva se descarta lo deshecho.
- Todo lo visible se deriva reproduciendo `log.slice(0, cursor)`: `done` (claves `tipo:id`), conocimiento de cada evento, estado de cada logro, cronología y fase alcanzada. No hay estado duplicado que pueda desincronizarse.
- `deriveCached` memoriza por identidad del `Save`, así que cada cambio deriva una sola vez aunque lo consuman varias vistas.

## Dos cronologías

- **Descubrimiento** (`discoveryOrder`): orden en que el jugador aprende cada evento.
- **Histórica**: orden real. Se construye progresivamente: cada evento descubierto se inserta en su sitio (animación de layout en `Timeline`).
- **Conocimiento** por evento: `unknown → partial → interpreted → expanded → reinterpreted → confirmed → understood`. Las interpretaciones se encadenan con `supersedes`; un hito (`milestone-Pxx`) puede *reinterpretar* lo que el jugador creía. Deshacer retira las revelaciones porque el estado se recalcula.

## Capa anti-spoilers

Toda visibilidad pasa por `src/engine/select.ts`; ninguna vista decide por su cuenta.

- Diarios sin recoger se muestran enmascarados («Diario de audio n.º 12»); su resumen solo se revela al marcarlo como *escuchado* (no al recogerlo).
- Los eventos tienen un título neutro y un `fullTitle` que solo se muestra una vez reinterpretado/entendido o en modo sin restricciones.
- Personajes: rol seguro siempre; hechos que son spoilers, con puerta de fase.
- Un test de regresión recorre el catálogo y falla si algún texto de fase < 9 contiene el giro, y si alguna fuente revela un evento antes de su `safePhase`.
- La fase del jugador es el máximo entre los hitos cumplidos y el nivel actual.

## Logros y planificador

Estados: `locked · in-progress · requirements-met · confirmed · at-risk · compromised · not-applicable`. «Requisitos cumplidos» **no** equivale a «confirmado»: el desbloqueo lo confirma el jugador en Steam. `evaluatePlan` toma edición, dificultad y restricciones (sin Vita-Cámaras, solo llave…) y calcula qué logros siguen alcanzables y cuántas partidas hacen falta. Las acciones que comprometen una partida generan avisos previos.

## Persistencia

IndexedDB, guardado con debounce de 250 ms y volcado forzado en `pagehide`. Esquema versionado (`schemaVersion`) con tabla de migraciones; los datos corruptos se ponen en cuarentena (`corrupt:`) en vez de perderse; 5 copias rotativas por partida. Importar valida con zod, limita a 5 MB y **nunca sobrescribe** una partida existente. Los errores de almacenamiento se muestran al usuario.

## Rendimiento

Rutas con `React.lazy`; el catálogo se importa dinámicamente; listas largas con `content-visibility: auto`; derivación memoizada.

## Movimiento y accesibilidad

Motion para transiciones de interfaz (inserción en cronología, entrada del sello, marcas). **GSAP** solo donde una línea de tiempo secuenciada lo justifica: el sello de logro (abanico de 16 rayos art déco que parte del ícono oficial + texto escalonado). Se importa de forma diferida (paquete aparte de ~27 kB comprimidos) y nunca se carga con movimiento reducido ni con «Efectos: ninguno». El selector «Efectos» (completos / reducidos / ninguno) y `prefers-reduced-motion` desactivan animaciones y partículas. Foco visible, roles ARIA en búsqueda (combobox/listbox), checks de 30 px, diseño a ancho completo del viewport.
