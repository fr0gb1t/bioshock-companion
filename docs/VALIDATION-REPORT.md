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
