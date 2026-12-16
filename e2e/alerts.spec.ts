import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const stored = (page: Page, needle: string) => page.evaluate(async (n) => {
  const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const all = await new Promise<unknown[]>((res) => { const r = db.transaction('keyval').objectStore('keyval').getAll(); r.onsuccess = () => res(r.result); });
  return JSON.stringify(all).includes(n);
}, needle);

for (const [w, h] of [[390, 844], [1920, 1080]] as const) {
  test(`alertas STOP a ${w}px: sin desbordamiento, con contraste y persistentes`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/');
    await page.getByRole('button', { name: /comenzar partida/i }).click();
    await expect.poll(() => stored(page, 'welcome-to-rapture')).toBe(true);
    await page.getByRole('switch', { name: /alertas/i }).click();
    const card = page.getByRole('region', { name: /escaleras/i });
    await expect(card).toContainText(/atril de la anfitriona/i);
    await expect.poll(() => stored(page, '"alerts":true')).toBe(true);
    await page.reload();
    await expect(card).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity).length)).toBe(0);
    const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth, out: [...document.querySelectorAll('.stop-alerts *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length }));
    expect(m.doc).toBeLessThanOrEqual(m.win);
    expect(m.out).toBe(0);
    const res = await new AxeBuilder({ page }).include('.stop-alerts').withRules(['color-contrast']).analyze();
    expect(res.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`stop-${w}.png`) });
    await info.attach('stop', { path: info.outputPath(`stop-${w}.png`), contentType: 'image/png' });
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/stop-${w}-${info.project.name}.png` });
  });
}
