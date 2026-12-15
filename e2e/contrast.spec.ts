import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/** Contraste WCAG entre el color de texto y el color de relleno efectivo (el ::before del botón cuando sube en hover). */
async function hoverContrast(el: Locator): Promise<{ ratio: number; fg: string; bg: string }> {
  await el.scrollIntoViewIfNeeded();
  await el.hover();
  await el.page().waitForTimeout(450); // la transición del relleno dura 320 ms
  return el.evaluate((node) => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
    const lum = ([r, g, b]: number[]) => 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
    const fg = getComputedStyle(node).color; const bg = getComputedStyle(node, '::before').backgroundColor;
    const [a, b] = [lum(parse(fg)), lum(parse(bg))]; const hi = Math.max(a, b), lo = Math.min(a, b);
    return { ratio: (hi + 0.05) / (lo + 0.05), fg, bg };
  });
}

async function startGame(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /comenzar partida/i }).click();
  await expect(page.locator('main.page h1').first()).toBeVisible();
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

test.describe('auditoría axe: color-contrast en reposo', () => {
  for (const route of ['/', '/guia', '/cronologia', '/descubrimiento', '/coleccionables', '/logros', '/personajes', '/relaciones', '/compacto', '/partidas']) {
    test(`${route}`, async ({ page }) => {
      await startGame(page);
      await page.goto(route);
      await expect(page.locator('main.page h1').first()).toBeVisible();
      await expect(page.getByRole('status')).toHaveCount(0);
      await page.waitForTimeout(700); // deja terminar las animaciones de entrada (opacidad parcial falsea el cálculo)
      const res = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      const msg = res.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} → ${n.any[0]?.message ?? ''}`));
      expect(msg, `contraste insuficiente en ${route}`).toEqual([]);
    });
  }
});
