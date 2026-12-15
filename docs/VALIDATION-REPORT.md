# Informe de validación

Fecha: 2026-12-15.

## Pruebas automáticas

`pnpm exec vitest run` → **48 pruebas en 6 archivos**, `pnpm exec tsc -b --noEmit` sin errores.

| Área | Qué se comprueba |
|---|---|
| Motor (`derive`, `actions`) | derivación del estado, deshacer/rehacer con cursor, descubrimiento fuera de orden, reinterpretación, estados de logros |
| Anti-spoilers (`select`) | enmascarado de diarios, `fullTitle`, hechos con puerta de fase, visibilidad por modo |
| Persistencia | esquema, migraciones, cuarentena, copias rotativas, importación sin sobrescritura |
| Catálogo | totales de diarios, mejoras, Little Sisters y logros (68, con 3 exclusivos de Legacy), integridad referencial, barrida anti-spoilers (fase < 9), ninguna fuente revela un evento antes de su `safePhase` |
| Interfaz | enmascarado en archivo y guía, niveles futuros ocultos, escuchar → evento en cronología → deshacer lo retira, cambiar de modo no toca el progreso, pistas no marcan como obtenido, sellos pendientes se vacían al deshacer, borrar con escritura pendiente no resucita la partida, lote atómico |

## Revisión independiente

Cada tarea fue revisada por un agente revisor distinto del autor antes de continuar:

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
- Pruebas end-to-end automatizadas y medición de cobertura (`@vitest/coverage-v8` está instalado pero sin script; el umbral objetivo es 80 %).
- Auditoría de movimiento reducido y lector de pantalla hechas por revisión de código, no con tecnología asistiva real.
- Dominio `bioshock.frogbit.com.ar` pendiente del registro CNAME (ver [DEPLOY.md](./DEPLOY.md)).
- Datos con certeza limitada: ver [UNCERTAINTIES.md](./UNCERTAINTIES.md).
