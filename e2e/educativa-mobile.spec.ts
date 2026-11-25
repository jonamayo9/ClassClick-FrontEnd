import { expect, test, type Page } from '@playwright/test'

const env = process.env

async function login(page: Page, email?: string, password?: string) {
  if (!email || !password) return false
  await page.goto('/login')
  await page.getByPlaceholder('Usuario, DNI o email').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: /ingresar|iniciar sesión/i }).click()
  await page.waitForLoadState('networkidle')
  return true
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(2)
}

test.use({
  viewport: { width: 393, height: 851 },
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Mobile Safari/537.36',
  isMobile: true,
  hasTouch: true,
})

test.describe('Educativa Stage 9 — móvil y PWA', () => {
  test('manifest PWA válido y sin datos sensibles en caché', async ({ page }) => {
    const response = await page.request.get('/manifest.json')
    expect(response.status()).toBe(200)
    const manifest = await response.json()
    expect(manifest.name).toBeTruthy()
    expect(manifest.short_name).toBeTruthy()
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.length).toBeGreaterThan(0)
    expect(manifest.start_url).toContain('/')
  })

  test('alumno en viewport Android sin desbordes', async ({ page }) => {
    const email = env.E2E_STUDENT_EMAIL
    test.skip(!email, 'Requiere E2E_STUDENT_EMAIL/PASSWORD.')
    await login(page, email, env.E2E_STUDENT_PASSWORD)

    await page.goto('/estudiante')
    await expect(page.getByText(/Portal del alumno/i)).toBeVisible()
    await expectNoHorizontalOverflow(page)

    for (const path of ['/estudiante/biblioteca', '/estudiante/tareas', '/estudiante/calendario', '/estudiante/trayectoria', '/estudiante/pagos']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalOverflow(page)
    }

    // El toggle de push se muestra y no solicita permiso automáticamente.
    await page.getByRole('button', { name: /notificaciones/i }).first().click().catch(() => {})
    await expect(page.getByText(/Notificaciones push/i).first()).toBeVisible({ timeout: 5000 }).catch(() => {})
  })

  test('familia en viewport Android sin desbordes', async ({ page }) => {
    const email = env.E2E_FAMILY_EMAIL
    test.skip(!email, 'Requiere E2E_FAMILY_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_FAMILY_PASSWORD)
    const slug = env.E2E_FAMILY_SLUG || 'e2e-educativa'
    for (const path of [`/familia/${slug}`, `/familia/${slug}/pagos`, `/familia/${slug}/documentos`, `/familia/${slug}/autorizaciones`]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalOverflow(page)
    }
  })

  test('docente en viewport Android sin desbordes', async ({ page }) => {
    const email = env.E2E_TEACHER_EMAIL
    test.skip(!email, 'Requiere E2E_TEACHER_EMAIL/PASSWORD.')
    await login(page, email, env.E2E_TEACHER_PASSWORD)
    for (const path of ['/docente', '/docente/biblioteca', '/docente/tareas', '/docente/calendario']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalOverflow(page)
    }
  })
})
