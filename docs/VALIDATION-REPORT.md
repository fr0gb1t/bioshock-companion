# Informe de validación

Fecha: 2026-12-15.

## Pruebas automáticas

`pnpm exec vitest run` → **153 pruebas en 10 archivos**, `pnpm exec tsc -b --noEmit` sin errores.

**Cobertura** (`pnpm coverage`, v8, sobre `src/engine`, `src/store`, `src/ui` y `src/views`): sentencias **82,8 %**, funciones **83,5 %**, líneas **91,9 %**, ramas **75,8 %** (la rama queda por debajo del objetivo de 80 %).

| Área | Qué se comprueba |
|---|---|
| Motor (`derive`, `actions`) | derivación del estado, deshacer/rehacer con cursor, descubrimiento fuera de orden, reinterpretación, estados de logros |
| Anti-spoilers (`select`) | enmascarado de diarios, `fullTitle`, hechos con puerta de fase, visibilidad por modo |
| Persistencia | esquema, migraciones, cuarentena, copias rotativas, importación sin sobrescritura |
| Catálogo | totales de diarios, mejoras, Little Sisters y logros (68, con 3 exclusivos de Legacy), integridad referencial, barrida anti-spoilers (fase < 9), ninguna fuente revela un evento antes de su `safePhase` |
| Interfaz (humo y barrida) | las 11 vistas renderizan en los 3 modos; en modo descubrimiento y completista ninguna pantalla expone, **ni en texto ni en atributos** (`aria-label`, `alt`, `href`…), el nombre real de los 122 diarios, ningún `fullTitle` ni «would you kindly»; controles positivos (en modo sin restricciones y con un diario escuchado la barrida sí detecta el nombre); búsqueda con teclado; el asistente guarda la configuración elegida |

La barrida se validó con una mutación: si `maskedName` devuelve el nombre real, fallan 14 pruebas, incluida la barrida en Home, Guía, Archivo, Compacto y Bitácora.
| Interfaz | enmascarado en archivo y guía, niveles futuros ocultos, escuchar → evento en cronología → deshacer lo retira, cambiar de modo no toca el progreso, pistas no marcan como obtenido, sellos pendientes se vacían al deshacer, borrar con escritura pendiente no resucita la partida, lote atómico |

## Revisión independiente

Cada tarea la revisó un subagente independiente (modelo Sonnet) y no se avanzó hasta su aprobación. Los informes de revisión no se guardan en el repositorio; el historial de commits (`fix:`) refleja los cambios resultantes.

- Motor y persistencia: 1 ronda de cambios → aprobado.
- Catálogo: varias rondas (fugas de spoilers en roles y títulos, niveles inválidos, incompatibilidades de logros) → aprobado.
- Interfaz: 3 rondas (fugas de nombres enmascarados, accesibilidad, robustez del almacenamiento, carrera al borrar) → aprobado.
- Documentación: esta misma revisión corrigió cifras y afirmaciones sobre el Anexo A.

## Pruebas end-to-end (Playwright, Chromium y Firefox)

`pnpm e2e` construye la app, la sirve en el puerto 4180 y ejecuta 12 pruebas en cada navegador (los 4 anchos de pantalla cuentan como 4 de ellas; **24 en total, todas en verde**):

- asistente → guía → escuchar un diario → la cronología lo inserta → deshacer lo retira;
- el progreso sobrevive a una recarga (IndexedDB);
- cambiar de modo de spoilers conserva el progreso;
- búsqueda con Ctrl+K sin revelar diarios sin recoger;
- sin desbordamiento horizontal y con la app a todo el ancho del viewport en 8 rutas a **390, 1280, 1920 y 2560 px**;
- teclado: espacio marca, Ctrl+Z deshace;
- movimiento: con efectos completos el sello carga GSAP bajo demanda y muestra los rayos; con `prefers-reduced-motion` o «Efectos: ninguno» el sello aparece sin cargar GSAP ni rayos (la ausencia se comprueba con una espera corta, no es determinista por naturaleza);
- cada prueba falla si hay errores de consola o de página.

Limitación conocida: la guarda de `Seal.tsx` que evita repetir la secuencia sobre el sello que está saliendo no es observable en jsdom (el nodo saliente se desmonta al instante); una mutación que la quita no hace fallar ninguna prueba. Queda protegida solo por el código y su comentario.

Hallazgo real de esta fase: el `Suspense` de la carga diferida envolvía todo el marco de la aplicación, así que al entrar directamente a una ruta React ocultaba menú y barra superior (`display: none !important`) mientras cargaba el módulo. Se movió a rodear solo el contenido de la página.

## Contraste WCAG (1.4.3, mínimo 4,5:1 para texto normal)

Defecto encontrado y corregido (2026-12-15): **texto claro sobre relleno latón en hover**. Causas:

1. `Setup.tsx` fijaba `color: var(--brass-hi)` **en línea** en el perfil seleccionado; el estilo en línea gana a cualquier `:hover`. Medido: `#f0d78c` sobre `#c9a24b` = **1,69:1**.
2. `.btn.ghost` (y `.btn.danger`) tienen la misma especificidad que `.btn:hover` y se declaran después, así que en hover conservaban su color claro. Medido: `.btn.ghost` = **1,08:1**; `.btn.danger` = 3,03:1.

Arreglo: el estado seleccionado es la clase `.is-selected` (sin color en línea) y las variantes definen su color de hover (`ink` sobre latón, blanco sobre óxido: 7,2:1 y 5,4:1).

Otros pares medidos (sobre fondo de tarjeta ≈ `#0b2a36` o `--abyss-0`):

| Par | Contraste |
|---|---|
| `paper` sobre `abyss-0` | 15,3 |
| `paper-dim` (texto secundario, `.dim`, `.lede`, `.nav`) | 6,7–8,8 |
| `brass` (`.eyebrow`) | 6,3–8,2 |
| `brass-hi` | 10,6–13,8 |
| `amber` / `verdigris` / `#f2b4ae` (chips) | 5,9–8,5 |
| `ink` sobre `brass` (botón en hover, selector activo) | 7,2 |
| `--brass-lo` como texto | **2,6–3,4 (no usar para texto)**: solo se usa en bordes y relleno; el glifo del marcador de ícono pasó a `--brass` |
| `--sea` como texto | 4,0 (no se usa para texto) |
| `::placeholder` (gris por defecto del navegador, #757575) | 3,9–4,3 → ahora `paper-dim` con opacidad 1: 8,1 |
| `::selection` | definido `ink` sobre `brass`: 7,2 |

Pruebas permanentes (`e2e/contrast.spec.ts`, Chromium y Firefox): contraste en hover de todos los `.btn` habilitados (hasta 12) en `/`, `/guia`, `/coleccionables`, `/logros` y `/partidas`, y de los perfiles del asistente; y auditoría **axe `color-contrast`** en reposo en las 10 rutas, en el asistente (cada perfil seleccionado) y en el buscador abierto (con placeholder y con un resultado seleccionado). La medición de hover solo se acepta cuando `:hover` y el relleno están realmente aplicados; si el botón no tiene relleno propio usa el fondo opaco del ancestro. Comprobado por mutación: con el CSS y `Setup.tsx` originales las pruebas de hover fallan con 1,69:1 y 1,08:1.

Alcance: axe y las pruebas de hover cubren texto en reposo y hover de botones. No cubren contraste de componentes no textuales (1.4.11) ni el estado de foco; el anillo de foco (`--brass-hi` sobre fondo oscuro, >10:1) se revisó a mano.

## Comprobación manual en navegador (Chromium)

- Asistente de partida → centro → guía → marcar diario → cronología: funciona; el estado persiste al recargar.
- Consola: solo un aviso de «campo de formulario sin id/name» (no funcional) en la sesión de comprobación.
- Ancho completo sin franjas laterales ni desbordamiento horizontal a 500, 1920 y 2560 px.
- Despliegue público verificado: rutas internas de la SPA responden 200.

## No verificado / pendiente

- Safari/WebKit: no se probó. Playwright puede ejecutar WebKit, pero en la máquina de desarrollo faltan librerías del sistema que requieren permisos de administrador (`pnpm exec playwright install-deps`). Una vez instaladas, basta añadir el proyecto `webkit` (`devices['Desktop Safari']`) en `playwright.config.ts`.
- Cobertura de ramas ≥ 80 % (hoy 75,8 %).
- Auditoría de movimiento reducido y lector de pantalla hechas por revisión de código, no con tecnología asistiva real.
- El estado del dominio en el panel de Pages seguía en «pending» aunque el sitio ya respondía por HTTPS (ver [DEPLOY.md](./DEPLOY.md)).
- Datos con certeza limitada: ver [UNCERTAINTIES.md](./UNCERTAINTIES.md).

## Rutinas y coleccionables perdibles (diciembre 2026)

- **Rutinas** (`src/data/habits.ts`, vista `/rutinas`, panel en Inicio): hackeos (contador hasta 50), un hackeo de cada tipo, fotos de investigación (derivadas del archivo), foto de máximo grado por sujeto, munición inventada, mejora de armas y Little Sisters. El avance se guarda como acciones `habit` en el registro, por lo que se puede deshacer y exportar. Los logros enlazados se validan contra el catálogo en las pruebas; los objetivos (50 hackeos) salen de la descripción oficial del logro.
- **Perdibles** (`src/engine/lost.ts`): orden de aparición, aviso antes de salir de un nivel y lista de lo ya perdido. Solo cuentan como salida el cambio de nivel actual o el hito de nivel completado.
- Pruebas: 182 unitarias y 68 end-to-end (34 por navegador).

## Móvil y fondo (diciembre 2026)

- **Causa del scroll lateral:** la barra inferior tenía 11 pestañas de 56 px (no caben en 390 px) y el asistente de nueva partida medía 458 px. `.page` tiene `overflow-x: hidden`, así que lo que se salía se cortaba en lugar de desplazarse.
- **Navegación móvil (≤ 720 px):** 4 pestañas fijas (Centro, Guía, Archivo, Rutinas) y «Más», una hoja inferior con el resto de secciones, la protección contra spoilers y los efectos. Los botones tienen al menos 44 px de alto.
- **Red de relaciones:** el grafo depende de hover y a 390 px su texto queda en ~5 px. En pantallas estrechas o sin hover se muestra una lista que se despliega al tocar, con enlace a la ficha. En escritorio se mantiene el grafo.
- **Fondo:** composición art déco (patrón de abanicos en latón que se desvanece, haces de luz, neón ámbar, viñeta).
- **Pruebas** (`e2e/mobile.spec.ts`, 360 y 390 px): sin elementos fuera del viewport en las 11 rutas y en el asistente, barra inferior sin desplazamiento, zonas táctiles ≥ 44 px, hoja «Más», lista de la Red. Con el CSS anterior fallan 6 de 10.
- **No cubierto:** dispositivos reales (iOS/Safari) y orientación horizontal; las pruebas usan emulación táctil de Chromium.
- Totales: 184 unitarias y 88 end-to-end (44 por navegador).

## Dificultad Survivor (diciembre 2026)

- `Difficulty` ahora es `easy | medium | hard | survivor` (esquema de guardado incluido; las partidas anteriores siguen siendo válidas). Se puede elegir al crear la partida en Remastered y Legacy; en la edición original no se ofrece (sus logros de Survivor solo existen en las otras dos) y, si cambias a ella, la dificultad vuelve a Difícil. El perfil «Máxima eficiencia» (preseleccionado) usa Survivor en Remastered y Legacy, y Difícil en la original.
- En una partida Survivor, *I Chose the Impossible* y *A Man Chooses* pasan a alcanzables; en Hard siguen comprometidos.
- Según guías de la comunidad (https://steamcommunity.com/sharedfiles/filedetails/?id=2228423965), *Brass Balls* (que pide Hard) también se desbloquea al terminar en Survivor con las Vita-Cámaras desactivadas y sin cambiar la dificultad desde el inicio. Se da por alcanzable en una partida Survivor, así que una sola partida basta.
- **Sin verificar:** si Survivor está disponible desde el primer momento en el juego. El asistente lo permite al crear la partida porque lo indica el propio jugador; no encontré una fuente en el catálogo que lo confirme.

## Alertas STOP (puntos sin retorno dentro de un nivel)

- Opcionales y desactivadas por defecto: muestran nombres y ubicaciones exactas. Están en Centro, Guía (nivel actual) y Compacto.
- La app no lee el juego: el jugador consulta la tarjeta antes de la acción y marca «Ya pasé este punto».
- Puntos definidos en `src/data/checkpoints.ts`: Kashmir Restaurant (Welcome to Rapture) y dos en Rapture Central Control.
- Fuentes: resúmenes de búsqueda de las guías enlazadas; las páginas no se pudieron abrir (403/402/429). Kashmir además por el reporte de un jugador. Marcados como «probable», sin contrastar en el juego.
- En el resto de niveles no hay puntos intermedios documentados: la tarjeta lo dice en lugar de inventarlos.
- Freno: la Guía avisa justo antes del objetivo que cruza el punto (sin nombres si las alertas están apagadas), y marcar avance o cambiar de nivel con cosas pendientes pide confirmación.
- Pantalla completa en iOS: manifiesto, iconos, metadatos y márgenes de área segura. No probado en un iPhone real ni en WebKit.
