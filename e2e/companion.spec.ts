import { expect, test, type Page } from '@playwright/test';

const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = []; errors.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(errors.get(page), 'errores de consola/página').toEqual([]); });

/** Espera de forma determinista a que el guardado (con debounce) llegue a IndexedDB. */
async function waitForSaved(page: Page, needle: string) {
  await expect.poll(() => page.evaluate((n) => new Promise<boolean>((resolve) => {
    const open = indexedDB.open('keyval-store');
    open.onerror = () => resolve(false);
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('keyval')) { db.close(); return resolve(false); }
      const all = db.transaction('keyval').objectStore('keyval').getAll();
      all.onsuccess = () => { db.close(); resolve(JSON.stringify(all.result).includes(n)); };
      all.onerror = () => { db.close(); resolve(false); };
    };
  }), needle), { timeout: 5000 }).toBe(true);
}

async function startGame(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /nueva partida/i })).toBeVisible();
  await page.getByRole('button', { name: /comenzar partida/i }).click();
  await expect(page.getByRole('heading', { name: /centro de operaciones/i })).toBeVisible();
}

test('wizard → guide → hear a diary → timeline inserts it → undo removes it', async ({ page }) => {
  await startGame(page);
  await page.getByRole('link', { name: 'Historia', exact: true }).click();
  await expect(page.getByText(/todavía no sabes nada del pasado/i)).toBeVisible();

  await page.getByRole('link', { name: 'Archivo', exact: true }).click();
  // El diario sin recoger aparece enmascarado; al escucharlo se revela.
  await expect(page.getByText('Entrada de diario n.º 1', { exact: true }).first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Entrada de diario n.º 1: escuchado' }).click();
  await expect(page.getByText('Nochevieja sola').first()).toBeVisible();

  await page.getByRole('link', { name: 'Historia', exact: true }).click();
  await expect(page.getByText(/Nochevieja de 1958/)).toBeVisible();

  await page.getByRole('button', { name: /deshacer/i }).click();
  await expect(page.getByText(/Nochevieja de 1958/)).toHaveCount(0);
  await expect(page.getByText(/todavía no sabes nada del pasado/i)).toBeVisible();
});

test('progress survives a reload (IndexedDB)', async ({ page }) => {
  await startGame(page);
  await page.getByRole('link', { name: 'Archivo', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Entrada de diario n.º 1: escuchado' }).click();
  await expect(page.getByText('Nochevieja sola').first()).toBeVisible();
  await waitForSaved(page, 'diary-heard');
  await page.reload();
  await page.getByRole('link', { name: 'Archivo', exact: true }).click();
  await expect(page.getByText('Nochevieja sola').first()).toBeVisible();
});

test('changing spoiler mode keeps progress and reveals names only when unrestricted', async ({ page }) => {
  await startGame(page);
  await page.getByRole('link', { name: 'Archivo', exact: true }).click();
  await expect(page.getByText('Entrada de diario n.º 2', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /sin restricciones/i }).click();
  await expect(page.getByText('Entrada de diario n.º 2', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /descubrimiento/i }).click();
  await expect(page.getByText('Entrada de diario n.º 2', { exact: true }).first()).toBeVisible();
});

test('Ctrl+K search never reveals an uncollected diary by its real name', async ({ page }) => {
  await startGame(page);
  await page.keyboard.press('Control+k');
  const box = page.getByRole('combobox', { name: 'Buscar' });
  await expect(box).toBeFocused();
  const results = page.getByRole('listbox', { name: 'Resultados' });
  await box.fill('Entrada de diario');
  await expect(results.getByRole('option').first()).toContainText('Entrada de diario n.º');
  await box.fill('Nochevieja sola');
  await expect(results.getByRole('option').filter({ hasText: /Entrada de diario/ })).toHaveCount(0);
  await expect(results.getByRole('option').filter({ hasText: /Nochevieja sola/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
});

for (const [name, width, height] of [['mobile', 390, 844], ['laptop', 1280, 800], ['full-hd', 1920, 1080], ['qhd', 2560, 1440]] as const) {
  test(`no horizontal page overflow and full-width layout at ${name} (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startGame(page);
    for (const route of ['/', '/guia', '/cronologia', '/coleccionables', '/logros', '/personajes', '/relaciones', '/compacto']) {
      await page.goto(route);
      await expect(page.locator('main.page h1').first()).toBeVisible(); // la vista real, no el «Cargando…»
      await expect(page.getByRole('status')).toHaveCount(0);
      const m = await page.evaluate(() => {
        const doc = document.documentElement; const main = document.querySelector('.app')!.getBoundingClientRect();
        return { overflow: doc.scrollWidth - doc.clientWidth, appWidth: Math.round(main.width), vw: doc.clientWidth };
      });
      expect(m.overflow, `desbordamiento horizontal en ${route}`).toBeLessThanOrEqual(0);
      expect(m.appWidth, `la app no ocupa todo el ancho en ${route}`).toBe(m.vw);
    }
  });
}

test('keyboard: Space toggles a check, its focus ring is visible, Ctrl+Z undoes', async ({ page }) => {
  await startGame(page);
  await page.getByRole('link', { name: 'Archivo', exact: true }).click();
  const check = page.getByRole('checkbox', { name: 'Entrada de diario n.º 1: obtenido' });
  await check.focus();
  // Un usuario llega con el teclado: Shift+Tab y Tab activan :focus-visible (el focus() por script no).
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(check).toBeFocused();
  await expect(check, 'el control enfocado debe mostrar un contorno').not.toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Space');
  await expect(page.getByText('Nochevieja sola').first()).toBeVisible();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+z');
  await expect(page.getByText('Entrada de diario n.º 1', { exact: true }).first()).toBeVisible();
});

async function confirmFirstAchievement(page: Page) {
  await page.getByRole('link', { name: 'Logros', exact: true }).click();
  await expect(page.locator('main.page h1').first()).toBeVisible();
  await page.getByRole('button', { name: /sin restricciones/i }).click();
  await page.getByRole('checkbox', { name: /Confirmar Bienvenido a Rapture terminado/ }).click();
  await expect(page.locator('.seal h2')).toHaveText('Bienvenido a Rapture terminado');
}

test.describe('motion', () => {
  test('full effects: the seal plays the GSAP sequence (lazy chunk is fetched)', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => { if (/assets\/gsap-.*\.js/.test(r.url())) chunks.push(r.url()); });
    await startGame(page);
    expect(chunks, 'gsap no debe cargarse antes de necesitarse').toHaveLength(0);
    await confirmFirstAchievement(page);
    await expect.poll(() => chunks.length).toBe(1);
    // GSAP realmente corrió: los rayos parten con opacity 0 por CSS y la secuencia los hace visibles.
    await expect.poll(() => page.locator('.seal .ray').first().evaluate((n) => Number(getComputedStyle(n).opacity)), { timeout: 3000 }).toBeGreaterThan(0);
  });

  test.describe('prefers-reduced-motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('the seal still appears but GSAP is never loaded and rays are not shown', async ({ page }) => {
      const chunks: string[] = [];
      page.on('request', (r) => { if (/assets\/gsap-.*\.js/.test(r.url())) chunks.push(r.url()); });
      await startGame(page);
      await confirmFirstAchievement(page);
      await expect(page.locator('.seal .rays')).toBeHidden();
      await page.waitForTimeout(500);
      expect(chunks).toHaveLength(0);
    });
  });

  test('fx=off (selector) also skips the sequence', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => { if (/assets\/gsap-.*\.js/.test(r.url())) chunks.push(r.url()); });
    await startGame(page);
    await page.getByRole('combobox', { name: 'Efectos visuales' }).selectOption('off');
    await confirmFirstAchievement(page);
    await expect(page.locator('.seal .rays')).toBeHidden();
    await page.waitForTimeout(500);
    expect(chunks).toHaveLength(0);
  });
});
