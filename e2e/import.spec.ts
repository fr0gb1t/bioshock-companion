import { expect, test } from '@playwright/test';

test('se puede importar una partida desde la primera pantalla, en el móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const save = { id: 'x', name: 'Desde Safari', schemaVersion: 1, createdAt: 0, updatedAt: 0, log: [], cursor: 0, currentLevelId: 'medical-pavilion', achievementDates: {}, hints: {}, config: { edition: 'legacy', difficulty: 'survivor', goal: 'completionist', disableVitaChambers: true, wrenchOnly: false, noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true } };
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /importar partida/i }).click();
  await (await chooser).setFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'bioshock-companion', exportVersion: 1, save })) });
  await expect(page.getByRole('heading', { name: 'Centro de operaciones' })).toBeVisible();
  await page.reload();
  await expect(page.locator('.topbar')).toContainText('Desde Safari');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
