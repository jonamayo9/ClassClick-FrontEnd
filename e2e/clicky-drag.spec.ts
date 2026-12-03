import { expect, test, type Page } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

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

const POSITION_KEY = 'classclick.clicky.position.v1.e2e-user'

const VERTICALS = [
  { vertical: 'Deportiva' as const, slug: 'deportiva-e2e', path: '/admin' },
  { vertical: 'Educativa' as const, slug: 'educativa-e2e', path: '/educativa/educativa-e2e' },
  { vertical: 'Fitness' as const, slug: 'fitness-e2e', path: '/fitness/fitness-e2e/dashboard' },
  { vertical: 'Natatorios' as const, slug: 'natatorios-e2e', path: '/natatorios/natatorios-e2e' },
]

async function prepare(page: Page, vertical: 'Deportiva' | 'Educativa' | 'Fitness' | 'Natatorios' = 'Deportiva', slug = 'deportiva-e2e') {
  const session = await seedSession(page, {
    role: 'admin',
    vertical,
    slug,
  })
  await mockApi(page, { company: session.company, user: session.user })
  await page.route('**/api/assistant/public/capabilities', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(CAPABILITIES),
    }),
  )
}

async function openPanel(page: Page, path = '/admin') {
  await page.goto(path)
  const launcher = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
  await launcher.waitFor({ state: 'visible', timeout: 20_000 })
  return launcher
}

async function dragTo(page: Page, launcher: ReturnType<Page['locator']>, x: number, y: number) {
  const box = await launcher.boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 12 })
  await page.mouse.up()
}

for (const vertical of VERTICALS) {
  test(`Clicky desplazable y con reserva inferior en ${vertical.vertical}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await prepare(page, vertical.vertical, vertical.slug)
    const launcher = await openPanel(page, vertical.path)
    await expect(launcher).toHaveAttribute('data-clicky-position', 'default')

    const launcherRoot = page.locator('[data-clicky-draggable="true"]')
    await expect(launcherRoot).toBeVisible()
    await expect(launcherRoot).toHaveAttribute('data-clicky-draggable', 'true')
    await expect(page.locator('[data-clicky-bottom-reserve]')).toHaveCount(1)
  })
}

test.describe('Clicky · robot desplazable y espacio inferior', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await prepare(page)
  })

  test('posición predeterminada, arrastre, persistencia, reserva y reinicio', async ({ page }) => {
    const launcher = await openPanel(page)
    const launcherRoot = page.locator('[data-clicky-draggable="true"]')
    const reserve = page.locator('[data-clicky-bottom-reserve]')

    await expect(launcherRoot).toHaveAttribute('data-clicky-position', 'default')
    await expect(reserve).toHaveCount(1)
    const defaultReserve = Number(await reserve.getAttribute('data-clicky-bottom-reserve'))
    expect(defaultReserve).toBeGreaterThan(100)

    // Mover a la zona superior izquierda: el espacio inferior desaparece.
    await dragTo(page, launcher, 120, 140)
    await expect(launcherRoot).toHaveAttribute('data-clicky-position', 'custom')
    await expect(reserve).toHaveCount(0)

    const movedBox = await launcherRoot.boundingBox()
    expect(movedBox).not.toBeNull()
    expect(movedBox!.x).toBeGreaterThanOrEqual(0)
    expect(movedBox!.y).toBeGreaterThanOrEqual(0)
    expect(movedBox!.x + movedBox!.width).toBeLessThanOrEqual(1280)
    expect(movedBox!.y + movedBox!.height).toBeLessThanOrEqual(800)

    const saved = await page.evaluate((key) => window.localStorage.getItem(key), POSITION_KEY)
    expect(saved).not.toBeNull()
    const savedPosition = JSON.parse(saved!) as { right: number; bottom: number }
    expect(savedPosition.right).toBeGreaterThan(800)
    expect(savedPosition.bottom).toBeGreaterThan(400)

    // Al recargar se restaura la posición guardada.
    await page.reload()
    const reloaded = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
    await reloaded.waitFor({ state: 'visible', timeout: 20_000 })
    const reloadedRoot = page.locator('[data-clicky-draggable="true"]')
    await expect(reloadedRoot).toHaveAttribute('data-clicky-position', 'custom')
    const restoredBox = await reloadedRoot.boundingBox()
    expect(restoredBox).not.toBeNull()
    expect(Math.abs(restoredBox!.x - movedBox!.x)).toBeLessThan(6)
    expect(Math.abs(restoredBox!.y - movedBox!.y)).toBeLessThan(6)
    await expect(reserve).toHaveCount(0)

    // Volver a la zona inferior restaura la reserva automáticamente.
    await dragTo(page, reloaded, 1150, 700)
    await expect(reloadedRoot).toHaveAttribute('data-clicky-position', 'custom')
    await expect(reserve).toHaveCount(1)
    const restoredReserve = Number(await reserve.getAttribute('data-clicky-bottom-reserve'))
    expect(restoredReserve).toBeGreaterThan(100)

    // Un arrastre no debe abrir el asistente; un clic normal sí.
    await expect(page.getByTestId('clicky-chat')).toHaveCount(0)
    await reloaded.click()
    await expect(page.getByTestId('clicky-chat')).toBeVisible()
    await page.getByRole('button', { name: 'Cerrar', exact: false }).last().click()
    await expect(page.getByTestId('clicky-chat')).toHaveCount(0)

    // Restablecer posición original: vuelve a la esquina y se limpia la clave.
    const afterClose = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
    await afterClose.hover()
    await page.getByRole('button', { name: 'Restablecer posición de Clicky' }).click()
    await expect(reloadedRoot).toHaveAttribute('data-clicky-position', 'default')
    await expect(reserve).toHaveCount(1)
    expect(await page.evaluate((key) => window.localStorage.getItem(key), POSITION_KEY)).toBeNull()
  })

  test('los últimos registros, acciones y paginador quedan accesibles sobre Clicky', async ({ page }) => {
    const students = Array.from({ length: 12 }, (_, index) => ({
      id: `student-${index + 1}`,
      firstName: 'Alumno',
      lastName: `${index + 1}`,
      email: `alumno${index + 1}@example.test`,
      dni: `3000000${index + 1}`,
      isRegistrationCompleted: index % 2 === 0,
      isActive: true,
      courseCount: 1,
    }))
    await page.route(/\/api\/admin\/[^/]+\/students(\?|$)/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: students.slice(0, 10),
          totalCount: students.length,
          totalStudents: students.length,
          activeStudents: students.length,
          registeredStudents: 6,
          pendingStudents: 6,
        }),
      }),
    )

    const launcher = await openPanel(page)
    const launcherRoot = page.locator('[data-clicky-draggable="true"]')
    const reserve = page.locator('[data-clicky-bottom-reserve]')
    await expect(reserve).toHaveCount(1)

    await page.getByRole('link', { name: /Alumnos/ }).first().click()
    await expect(page).toHaveURL(/\/students$/)
    await expect(page.getByText('Listado de alumnos')).toBeVisible()
    await expect(page.getByText('Mostrando 1–10 de 12')).toBeVisible()

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(200)

    const lastRow = page.getByRole('row').filter({ hasText: 'Alumno 10' })
    await expect(lastRow).toBeVisible()
    const robotBox = await launcherRoot.boundingBox()
    const lastRowBox = await lastRow.boundingBox()
    const lastRowAction = await lastRow.getByRole('button', { name: 'Editar' }).boundingBox()
    const paginationText = await page.getByText('Mostrando 1–10 de 12').boundingBox()
    const pageSizeLabel = await page.getByText('Por página').boundingBox()
    const nextButton = await page.getByRole('button', { name: 'Siguiente' }).boundingBox()
    expect(robotBox).not.toBeNull()
    expect(lastRowBox).not.toBeNull()
    expect(lastRowAction).not.toBeNull()
    expect(paginationText).not.toBeNull()
    expect(pageSizeLabel).not.toBeNull()
    expect(nextButton).not.toBeNull()

    const lowestContentEdge = Math.max(
      lastRowBox!.y + lastRowBox!.height,
      lastRowAction!.y + lastRowAction!.height,
      paginationText!.y + paginationText!.height,
      pageSizeLabel!.y + pageSizeLabel!.height,
      nextButton!.y + nextButton!.height,
    )
    expect(lowestContentEdge).toBeLessThanOrEqual(robotBox!.y)

    // Sin doble scroll vertical ni desbordamiento horizontal.
    const overflow = await page.evaluate(() => {
      const main = document.querySelector('main')
      return {
        mainScrollsVertically: !!main && main.scrollHeight > main.clientHeight + 1,
        documentScrollsHorizontally: document.documentElement.scrollWidth > window.innerWidth + 1,
      }
    })
    expect(overflow.mainScrollsVertically).toBe(false)
    expect(overflow.documentScrollsHorizontally).toBe(false)

    // El selector de cantidad y el paginador siguen operativos.
    await page.getByRole('combobox').last().click()
    await page.getByRole('option', { name: '20', exact: true }).click()
    await expect(page.getByText('Mostrando 1–12 de 12')).toBeVisible()

    // Al movernos fuera de la zona inferior, la reserva desaparece.
    await dragTo(page, launcher, 120, 140)
    await expect(reserve).toHaveCount(0)
  })

  test('recalcular posición al cambiar resolución y conservarla al navegar', async ({ page }) => {
    const launcher = await openPanel(page)
    const launcherRoot = page.locator('[data-clicky-draggable="true"]')
    await dragTo(page, launcher, 1220, 760)
    await expect(launcherRoot).toHaveAttribute('data-clicky-position', 'custom')

    for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size)
      await page.waitForTimeout(300)
      const box = await launcherRoot.boundingBox()
      expect(box, `posición visible en ${size.width}x${size.height}`).not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.y).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width)
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height)
    }

    await page.getByRole('link', { name: /Alumnos/ }).last().click()
    await expect(page).toHaveURL(/\/students$/)
    const afterNavigation = page.locator('[data-clicky-draggable="true"]')
    await expect(afterNavigation).toBeVisible()
    await expect(afterNavigation).toHaveAttribute('data-clicky-position', 'custom')
  })
})
