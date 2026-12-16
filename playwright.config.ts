import { defineConfig, devices } from '@playwright/test';

// Servidor propio en el puerto 4180 (no choca con dev/preview habituales).
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4180', trace: 'retain-on-failure', locale: 'es-ES' },
  webServer: { command: 'pnpm build && pnpm exec vite preview --port 4180 --strictPort', url: 'http://localhost:4180', reuseExistingServer: false, timeout: 120_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
