import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function startGame(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /comenzar partida/i }).click();
  await expect(page.locator('main.page h1').first()).toBeVisible();
  // La partida se guarda con retraso: navegar antes de que llegue a IndexedDB muestra el asistente.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<unknown[]>((res) => { const r = db.transaction('keyval').objectStore('keyval').getAll(); r.onsuccess = () => res(r.result); });
    return all.length > 0;
  })).toBe(true);
}

test.describe('rutinas', () => {
  test('el avance se guarda y sobrevive a recargar', async ({ page }) => {
    await startGame(page);
    await page.goto('/rutinas');
    await page.getByRole('button', { name: /sumar cinco a pirateos con éxito/i }).click();
    await expect(page.getByText('5 / 50')).toBeVisible();
    await expect.poll(() => page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const all = await new Promise<unknown[]>((res) => { const r = db.transaction('keyval').objectStore('keyval').getAll(); r.onsuccess = () => res(r.result); });
      return JSON.stringify(all).includes('hacks-total#5');
    }), { message: 'el avance debe estar en IndexedDB antes de recargar' }).toBe(true);
    await page.reload();
    await expect(page.getByText('5 / 50')).toBeVisible();
  });

  for (const [w, h] of [[390, 844], [1920, 1080]] as const) {
    test(`sin desbordamiento horizontal a ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await startGame(page);
      await page.goto('/rutinas');
      await expect(page.getByRole('heading', { name: 'Rutinas', level: 1 })).toBeVisible();
      const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth, app: document.querySelector('.app')!.getBoundingClientRect().width }));
      expect(m.doc).toBeLessThanOrEqual(m.win);
      expect(m.app).toBeGreaterThanOrEqual(m.win - 1);
    });
  }

  test('contraste axe en reposo', async ({ page }) => {
    await startGame(page);
    await page.goto('/rutinas');
    await expect(page.getByRole('heading', { name: 'Rutinas', level: 1 })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity).length)).toBe(0);
    const res = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(res.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
  });
});
