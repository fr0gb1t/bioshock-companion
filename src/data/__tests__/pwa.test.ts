/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import html from '../../../index.html?raw';
import manifest from '../../../public/manifest.webmanifest?raw';

const pngs = Object.keys(import.meta.glob('../../../public/*.png', { query: '?url' }));

describe('instalación a pantalla completa', () => {
  it('declara los metadatos que iOS necesita', () => {
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('rel="manifest"');
  });
  it('tiene un manifiesto standalone cuyos iconos existen', () => {
    const m = JSON.parse(manifest) as { display: string; icons: { src: string }[] };
    expect(m.display).toBe('standalone');
    for (const src of [...m.icons.map((i) => i.src), '/apple-touch-icon.png']) expect(pngs.some((p) => p.endsWith(`public${src}`)), src).toBe(true);
  });
});
