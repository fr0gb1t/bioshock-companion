# Informe de validación

Fecha: 2026-12-15.

## Pruebas automáticas

`pnpm exec vitest run` → **148 pruebas en 9 archivos**, `pnpm exec tsc -b --noEmit` sin errores.

**Cobertura** (`pnpm coverage`, v8, sobre `src/engine`, `src/store`, `src/ui` y `src/views`): sentencias **81,1 %**, funciones **80,2 %**, líneas **90,6 %**, ramas **74,5 %** (la rama queda por debajo del objetivo de 80 %).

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

## Comprobación en navegador (Chromium)

- Asistente de partida → centro → guía → marcar diario → cronología: funciona; el estado persiste al recargar.
- Consola: solo un aviso de «campo de formulario sin id/name» (no funcional) en la sesión de comprobación.
- Ancho completo sin franjas laterales ni desbordamiento horizontal a 500, 1920 y 2560 px.
- Despliegue público verificado: rutas internas de la SPA responden 200.

## No verificado / pendiente

- Prueba manual en Firefox y Safari.
- Pruebas end-to-end con Playwright en navegador real (las de interfaz usan jsdom) y cobertura de ramas ≥ 80 %.
- Auditoría de movimiento reducido y lector de pantalla hechas por revisión de código, no con tecnología asistiva real.
- Dominio `bioshock.frogbit.com.ar` pendiente del registro CNAME (ver [DEPLOY.md](./DEPLOY.md)).
- Datos con certeza limitada: ver [UNCERTAINTIES.md](./UNCERTAINTIES.md).
