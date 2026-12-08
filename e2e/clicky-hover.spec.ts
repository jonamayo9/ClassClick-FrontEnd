import { expect, test, type Page } from '@playwright/test'

const CAPABILITIES = {
  mode: 'Anonymous',
  chatbotEnabled: true,
  landingEnabled: true,
  studentsEnabled: true,
  adminsEnabled: true,
  canExplainClassClick: true,
  canHelpWithLogin: true,
  requiresAuthenticationForInstitutionData: true,
  teacherSupported: false,
  supportedModes: ['Anonymous', 'Student', 'Admin'],
  supportedVerticals: ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
}

async function openLanding(page: Page) {
  await page.route('**/api/assistant/public/capabilities', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(CAPABILITIES),
    }),
  )
  await page.goto('/')
  const launcher = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
  await launcher.waitFor({ timeout: 20_000 })
  const bubble = page.getByRole('button', { name: 'Abrir chat con Clicky desde el saludo' })
  return { launcher, bubble }
}

test.describe('Globo de Clicky con hover', () => {
  test('mantiene el globo mientras el cursor está encima y espera 3 segundos al salir', async ({ page }) => {
    const { launcher, bubble } = await openLanding(page)

    await expect(bubble).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(1600)
    await expect(page.locator('.click-robot-wave')).toHaveCount(0)

    await launcher.hover()
    await expect(bubble).toBeVisible()
    await expect(page.locator('.click-robot-wave')).toHaveCount(0)

    await page.mouse.move(40, 120)
    await expect(bubble).toBeVisible()
    await page.waitForTimeout(1200)
    await expect(bubble).toBeVisible()

    await launcher.hover()
    await page.waitForTimeout(1800)
    await expect(bubble).toBeVisible()

    await page.mouse.move(40, 120)
    await page.waitForTimeout(3300)
    await expect(bubble).toHaveCount(0)
  })

  test('la X cierra el globo durante toda la sesión y el hover no lo reabre', async ({ page }) => {
    const { launcher, bubble } = await openLanding(page)
    await expect(bubble).toBeVisible({ timeout: 10_000 })

    await bubble.hover()
    await page.getByRole('button', { name: 'Cerrar bienvenida de Clicky' }).click()
    await expect(bubble).toHaveCount(0)

    await launcher.hover()
    await page.waitForTimeout(600)
    await expect(bubble).toHaveCount(0)

    await page.reload()
    await page.waitForTimeout(1800)
    await expect(bubble).toHaveCount(0)

    await page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true }).hover()
    await page.waitForTimeout(600)
    await expect(bubble).toHaveCount(0)
  })

  test('clic en el globo abre el chat y el chat abierto oculta el globo', async ({ page }) => {
    const { bubble } = await openLanding(page)
    await expect(bubble).toBeVisible({ timeout: 10_000 })

    await expect(page.getByTestId('clicky-chat')).toHaveCount(0)
    await bubble.click()
    await expect(page.getByTestId('clicky-chat')).toBeVisible()
    await expect(bubble).toHaveCount(0)
  })

  test('el foco de teclado muestra el globo y respeta el cierre manual', async ({ page }) => {
    const { launcher, bubble } = await openLanding(page)

    await launcher.focus()
    await expect(bubble).toBeVisible()

    await bubble.focus()
    await page.getByRole('button', { name: 'Cerrar bienvenida de Clicky' }).click()
    await expect(bubble).toHaveCount(0)

    await launcher.focus()
    await page.waitForTimeout(500)
    await expect(bubble).toHaveCount(0)
  })
})
