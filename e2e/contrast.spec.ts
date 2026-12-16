import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Contraste WCAG entre el color de texto y el relleno efectivo del botón (el ::before cuando sube en hover).
 * El color de fondo de ::before es siempre latón, esté o no en hover; por eso solo se mide cuando el hover está
 * realmente aplicado (:hover) y el relleno terminó de subir (transform identidad). Si no se alcanza ese estado se
 * falla con un mensaje distinto, para no confundir «el ratón no enganchó» con un defecto de contraste.
 */
async function hoverContrast(el: Locator): Promise<{ ratio: number; fg: string; bg: string }> {
  await el.scrollIntoViewIfNeeded();
  const state = () => el.evaluate((node) => {
    const t = getComputedStyle(node, '::before').transform;
    const noFill = Number(getComputedStyle(node, '::before').backgroundColor.match(/[\d.]+/g)?.[3] ?? '1') === 0;
    const filled = noFill || t === 'none' || /^matrix\(1, 0, 0, 1, 0, -?0\)$/.test(t);
    return { hovered: node.matches(':hover'), filled };
  });
  await expect.poll(async () => { await el.hover(); const s = await state(); return s.hovered && s.filled; }, { message: 'el hover y el relleno deben quedar aplicados antes de medir', timeout: 5000, intervals: [350] }).toBe(true);
  return el.evaluate((node) => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    const lum = ([r, g, b]: number[]) => 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
    const fg = getComputedStyle(node).color;
    const alpha = (c: string) => (c.match(/[\d.]+/g)?.[3] ?? '1');
    let bg = getComputedStyle(node, '::before').backgroundColor;
    // Sin relleno propio (p. ej. .plain-btn): usar el primer fondo opaco de los ancestros, nunca el negro por defecto.
    for (let el: Element | null = node; Number(alpha(bg)) === 0 && el; el = el.parentElement) bg = getComputedStyle(el).backgroundColor;
    const [a, b] = [lum(parse(fg)), lum(parse(bg))]; const hi = Math.max(a, b), lo = Math.min(a, b);
    return { ratio: (hi + 0.05) / (lo + 0.05), fg, bg };
  });
}

async function startGame(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /comenzar partida/i }).click();
  await expect(page.locator('main.page h1').first()).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<unknown[]>((res) => { const r = db.transaction('keyval').objectStore('keyval').getAll(); r.onsuccess = () => res(r.result); });
    return all.length > 0;
  })).toBe(true); // la partida se guarda con retraso
}

test.describe('contraste WCAG en hover de botones', () => {
  test('perfiles del asistente (seleccionado y no seleccionado) y botón principal', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /nueva partida/i })).toBeVisible();
    const profiles = page.locator('button.btn.ghost[aria-pressed]');
    expect(await profiles.count()).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < await profiles.count(); i++) {
      const r = await hoverContrast(profiles.nth(i));
      expect(r.ratio, `perfil #${i} en hover: ${r.fg} sobre ${r.bg}`).toBeGreaterThanOrEqual(4.5);
    }
    const start = await hoverContrast(page.getByRole('button', { name: /comenzar partida/i }));
    expect(start.ratio, `botón principal: ${start.fg} sobre ${start.bg}`).toBeGreaterThanOrEqual(4.5);
  });

  for (const route of ['/partidas', '/coleccionables', '/logros', '/guia', '/']) {
    test(`todos los .btn habilitados de ${route} (máx. 12)`, async ({ page }) => {
      await startGame(page);
      await page.goto(route);
      await expect(page.locator('main.page h1').first()).toBeVisible();
      const buttons = page.locator('main.page button.btn, main.page a.btn');
      const n = Math.min(await buttons.count(), 12);
      for (let i = 0; i < n; i++) {
        const b = buttons.nth(i); if (await b.isDisabled().catch(() => false)) continue;
        const r = await hoverContrast(b);
        expect(r.ratio, `${route} «${(await b.textContent())?.trim()}» en hover: ${r.fg} sobre ${r.bg}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

/** Espera a que no queden animaciones en curso (una opacidad parcial falsea el cálculo de contraste). */
const settled = (page: Page) => expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity).length), { timeout: 5000 }).toBe(0);
const axeContrast = async (page: Page, where: string) => {
  const res = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(res.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} → ${n.any[0]?.message ?? ''}`)), `contraste insuficiente en ${where}`).toEqual([]);
};

test.describe('auditoría axe: asistente y buscador', () => {
  test('asistente de nueva partida (todos los perfiles)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /nueva partida/i })).toBeVisible();
    await settled(page);
    await axeContrast(page, 'asistente');
    const profiles = page.locator('button.btn.ghost[aria-pressed]');
    for (let i = 0; i < await profiles.count(); i++) { await profiles.nth(i).click(); await settled(page); await axeContrast(page, `asistente, perfil #${i}`); }
  });

  test('buscador abierto con un resultado seleccionado y texto en el campo (placeholder)', async ({ page }) => {
    await startGame(page);
    await page.keyboard.press('Control+k');
    const box = page.getByRole('combobox', { name: 'Buscar' });
    await expect(box).toBeFocused(); await settled(page);
    await axeContrast(page, 'buscador con placeholder');
    // axe no evalúa el contraste del placeholder: se mide directamente con los estilos calculados.
    const ph = await box.evaluate((n) => {
      const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const lin = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      const lum = ([r, g, b]: number[]) => 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
      const fg = getComputedStyle(n, '::placeholder'); const bg = getComputedStyle(n).backgroundColor;
      const [x, y] = [lum(parse(fg.color)), lum(parse(bg))]; const alpha = Number(fg.opacity);
      return { ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), alpha, fg: fg.color, bg };
    });
    expect(ph.alpha, 'el placeholder no debe atenuarse con opacity').toBe(1);
    expect(ph.ratio, `placeholder ${ph.fg} sobre ${ph.bg}`).toBeGreaterThanOrEqual(4.5);
    await box.fill('Entrada de diario');
    await expect(page.getByRole('listbox', { name: 'Resultados' }).getByRole('option').first()).toBeVisible();
    await page.keyboard.press('ArrowDown'); await settled(page);
    await axeContrast(page, 'buscador con resultado seleccionado');
  });
});

test.describe('auditoría axe: color-contrast en reposo', () => {
  for (const route of ['/', '/guia', '/cronologia', '/descubrimiento', '/coleccionables', '/logros', '/personajes', '/relaciones', '/compacto', '/partidas']) {
    test(`${route}`, async ({ page }) => {
      await startGame(page);
      await page.goto(route);
      await expect(page.locator('main.page h1').first()).toBeVisible();
      await expect(page.getByRole('status')).toHaveCount(0);
      await settled(page);
      const res = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      const msg = res.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} → ${n.any[0]?.message ?? ''}`));
      expect(msg, `contraste insuficiente en ${route}`).toEqual([]);
    });
  }
});
