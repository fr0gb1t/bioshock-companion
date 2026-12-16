import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['/', '/guia', '/cronologia', '/descubrimiento', '/coleccionables', '/logros', '/rutinas', '/personajes', '/relaciones', '/compacto', '/partidas'];
const WIDTHS = [360, 390];

async function startGame(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /comenzar partida/i }).click();
  await expect(page.locator('main.page h1').first()).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<unknown[]>((res) => { const r = db.transaction('keyval').objectStore('keyval').getAll(); r.onsuccess = () => res(r.result); });
    return all.length > 0;
  })).toBe(true);
}

/** Elementos que se salen del viewport (las decoraciones `.fan` están recortadas por `.fan-clip`). */
const overflowing = (page: Page) => page.evaluate(() => {
  const W = document.documentElement.clientWidth; const out: string[] = [];
  document.querySelectorAll('.page *, .rail *, .topbar *').forEach((el) => {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return;
    if (el.classList.contains('fan') || el.closest('.fan-clip')) return;
    const b = el.getBoundingClientRect(); if (b.width === 0 && b.height === 0) return;
    if (b.right > W + 1 || b.left < -1) out.push(`${el.tagName.toLowerCase()}.${String((el as HTMLElement).className?.baseVal ?? el.className).split(' ')[0]} [${Math.round(b.left)}, ${Math.round(b.right)}]`);
  });
  return { W, doc: document.documentElement.scrollWidth, railScroll: (document.querySelector('.rail') as HTMLElement).scrollWidth - (document.querySelector('.rail') as HTMLElement).clientWidth, out: out.slice(0, 8) };
});

for (const w of WIDTHS) {
  test.describe(`móvil ${w}px`, () => {
    test.use({ viewport: { width: w, height: 800 }, hasTouch: true });

    test('el asistente de nueva partida no se sale de la pantalla', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /nueva partida/i })).toBeVisible();
      const m = await overflowing(page);
      expect(m.out, `elementos fuera a ${w}px`).toEqual([]); expect(m.doc).toBeLessThanOrEqual(m.W);
    });

    test('ninguna sección se corta ni hay scroll lateral (incluida la barra inferior)', async ({ page }) => {
      await startGame(page);
      for (const r of ROUTES) {
        await page.goto(r); await expect(page.locator('main.page h1').first()).toBeVisible();
        const m = await overflowing(page);
        expect(m.out, `${r} a ${w}px: elementos fuera del viewport`).toEqual([]);
        expect(m.doc, `${r}: scroll lateral del documento`).toBeLessThanOrEqual(m.W);
        expect(m.railScroll, `${r}: la barra inferior no debe desplazarse`).toBeLessThanOrEqual(0);
      }
    });

    test('«Más» da acceso a todas las secciones y a los ajustes sin cursor', async ({ page }) => {
      await startGame(page);
      const bar = page.getByRole('navigation', { name: 'Secciones' });
      expect(await bar.getByRole('link').count()).toBe(4);
      await bar.getByRole('button', { name: 'Más secciones' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Más secciones' });
      await expect(sheet.getByRole('link')).toHaveCount(7);
      await expect(sheet.getByRole('group', { name: 'Protección contra spoilers' })).toBeVisible();
      await sheet.getByRole('link', { name: 'Red' }).tap();
      await expect(page).toHaveURL(/\/relaciones$/); await expect(sheet).toBeHidden();
    });

    test('los botones tienen zona táctil de al menos 44 px', async ({ page }) => {
      await startGame(page);
      for (const r of ['/', '/rutinas', '/coleccionables']) {
        await page.goto(r); await expect(page.locator('main.page h1').first()).toBeVisible();
        const small = await page.evaluate(() => [...document.querySelectorAll('main.page .btn, .topbar .btn, .rail .nav')].filter((e) => !(e as HTMLButtonElement).disabled)
          .map((e) => ({ t: (e.textContent ?? '').trim().slice(0, 20), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44));
        expect(small, `${r}: botones por debajo de 44 px`).toEqual([]);
      }
    });

    test('la red de relaciones es una lista que se despliega al tocar (sin hover)', async ({ page }) => {
      await startGame(page);
      await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Más secciones' }).tap();
      await page.getByRole('dialog', { name: 'Más secciones' }).getByRole('button', { name: 'Sin restricciones' }).tap();
      await page.getByRole('dialog', { name: 'Más secciones' }).getByRole('link', { name: 'Red' }).tap();
      const heads = page.locator('.net-head'); await expect(heads.first()).toBeVisible();
      expect(await heads.count()).toBeGreaterThan(5);
      expect(await page.locator('svg[aria-label*="Red de relaciones"]').count()).toBe(0);
      await heads.first().tap(); await expect(heads.first()).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('.net-body').first().getByRole('link', { name: 'Ver ficha' })).toBeVisible();
      const m = await overflowing(page); expect(m.out).toEqual([]); expect(m.doc).toBeLessThanOrEqual(m.W);
    });
  });
}
