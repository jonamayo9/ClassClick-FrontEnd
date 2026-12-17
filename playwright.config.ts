import { defineConfig, devices } from '@playwright/test'

const e2eBaseUrl = process.env.E2E_BASE_URL
const e2ePort = e2eBaseUrl ? new URL(e2eBaseUrl).port || '4173' : ''

export default defineConfig({
  testDir: './e2e',
  // Evita que Playwright limpie la carpeta de evidencia test-results/.
  outputDir: './test-results/_playwright-artifacts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: e2eBaseUrl || 'http://localhost:5173',
    ignoreHTTPSErrors: true,
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
    ...devices['Desktop Chrome'],
  },
  // Cuando se apunta a un build de producción, Playwright levanta y mantiene
  // `vite preview` durante toda la suite (evita caídas del servidor externo).
  webServer: e2eBaseUrl ? {
    command: `npm run preview -- --port ${e2ePort} --host 127.0.0.1`,
    url: e2eBaseUrl,
    reuseExistingServer: true,
    timeout: 180_000,
  } : undefined,
})
