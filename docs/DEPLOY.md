# Despliegue

## Local

```bash
pnpm install && pnpm dev
```

## Cloudflare Pages

Proyecto: `bioshock` (rama de producción `main`). Es un sitio 100 % estático: no usa Workers, KV, D1 ni R2.

```bash
pnpm build
npx wrangler pages deploy dist --project-name bioshock --branch main
```

- `public/_redirects` → `/* /index.html 200` (fallback de SPA para las rutas internas).
- `public/_headers` → caché larga e inmutable para `/assets/*` (archivos con hash), `nosniff` y `Referrer-Policy`. El HTML se revalida en cada visita (comportamiento por defecto de Pages).
- Primer uso: `npx wrangler login` (OAuth). Para CI, usar un token de API con permiso *Pages: Edit* en el secreto `CLOUDFLARE_API_TOKEN`.

## Dominio `bioshock.frogbit.com.ar`

1. El dominio está asociado al proyecto en Pages.
2. En el DNS de `frogbit.com.ar` existe el **CNAME** `bioshock` → `bioshock-dm3.pages.dev` con **proxy activado** (creado el 2026-12-15).
3. Pages valida el dominio y emite el certificado automáticamente. Comprobar con `curl -I https://bioshock.frogbit.com.ar`. Estado verificado: responde 200 con HTTPS válido y sirve la aplicación (el panel de Pages puede tardar más en pasar de «pending» a «active»).

## Despliegue automático desde GitHub (opcional)

Repositorio: `fr0gb1t/bioshock-companion`. En el panel de Cloudflare → Pages → *Connect to Git* (requiere autorizar la app de GitHub), o bien un workflow de GitHub Actions que ejecute los pasos de arriba con el token como secreto.

## Servicios opcionales no implementados

Sincronización con Steam (la Web API necesita clave privada y no admite CORS): requeriría una Pages Function como proxy y una clave guardada como secreto de Cloudflare. La app funciona completa sin ella.
