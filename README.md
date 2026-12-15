# BioShock — Archivo de Rapture

Compañero interactivo para jugar BioShock (original 2007, Remastered y Legacy 2026) y completarlo al 100 %: guía por niveles, **cronología doble** (orden en que descubres vs. orden real de los hechos), guía de coleccionables y logros de Steam, con protección anti-spoilers.

Producción: <https://bioshock.frogbit.com.ar> (alias: <https://bioshock-dm3.pages.dev>).

## Principios

- **Sin spoilers por defecto.** Tres modos: *descubrimiento*, *completista* y *sin restricciones*. Cambiar de modo nunca altera tu progreso.
- **Nada inventado.** Todo dato del catálogo cita fuentes ([SOURCES.md](docs/SOURCES.md)); lo que no se pudo verificar se marca como tal ([UNCERTAINTIES.md](docs/UNCERTAINTIES.md)).
- **Local-first.** Tu partida vive en IndexedDB de tu navegador, sin cuentas ni servidor. Exporta/importa JSON para respaldar o cambiar de dispositivo.
- **Todo es deshacible.** El progreso es un registro de acciones; el estado visible (diarios, cronología, logros) se deriva de él.

## Desarrollo

Desarrollado con Node 24 y pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:5173
pnpm exec vitest run
pnpm coverage       # informe de cobertura
pnpm e2e            # Playwright (Chromium + Firefox, puerto 4180 libre; reconstruye dist/); primera vez: pnpm exec playwright install chromium firefox
pnpm exec tsc -b --noEmit
pnpm build          # genera dist/
pnpm catalog        # recompila src/data/*.json desde research/
pnpm docs:gen       # regenera docs/SOURCES.md y docs/UNCERTAINTIES.md
```

## Documentación

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas, motor de derivación, anti-spoilers, persistencia, movimiento |
| [DATA-MODEL.md](docs/DATA-MODEL.md) | Entidades, estados de conocimiento y logros, formato de guardado |
| [CONTENT-UPDATE.md](docs/CONTENT-UPDATE.md) | Cómo actualizar coleccionables, logros y contenido narrativo |
| [DEPLOY.md](docs/DEPLOY.md) | Despliegue en Cloudflare Pages, dominio y servicios |
| [SOURCES.md](docs/SOURCES.md) | Registro de fuentes |
| [UNCERTAINTIES.md](docs/UNCERTAINTIES.md) | Conflictos entre fuentes y datos no verificados |
| [VALIDATION-ANEXO-A.md](docs/VALIDATION-ANEXO-A.md) | Validación de la lista original del usuario |
| [VALIDATION-REPORT.md](docs/VALIDATION-REPORT.md) | Pruebas y revisiones realizadas |

BioShock es propiedad de 2K / Take-Two. Proyecto de fans sin afiliación; los íconos de logros se cargan desde la CDN pública de Steam.
