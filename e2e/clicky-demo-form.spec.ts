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

async function mockClicky(page: Page) {
  await page.route('**/api/assistant/public/capabilities', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(CAPABILITIES),
    }),
  )
}

async function openDemo(page: Page, path = '/') {
  await mockClicky(page)
  await page.goto(path)
  const launcher = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
  await launcher.waitFor({ timeout: 20_000 })
  await launcher.click()
  await page.getByRole('button', { name: 'Solicitar demo', exact: true }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Solicitar demo' })
  await dialog.locator('form').waitFor({ timeout: 15_000 })
  return dialog
}

test.describe('Formulario de demo dentro de Clicky', () => {
  test('se monta fuera del panel del chat, en una columna móvil y sin overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const dialog = await openDemo(page)

    const layout = await dialog.evaluate((element) => {
      const scroller = element.querySelector('.overflow-y-auto') as HTMLElement
      const form = element.querySelector('form') as HTMLFormElement
      const grid = form.querySelector('.grid') as HTMLElement
      const submit = form.querySelector('button[type="submit"]') as HTMLButtonElement
      return {
        insideChat: Boolean(element.closest('[data-testid="clicky-chat"]')),
        inBody: element.ownerDocument.body.contains(element),
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        formOverflow: form.scrollWidth > form.clientWidth + 1,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        scrollable: scroller.scrollHeight > scroller.clientHeight,
        submitBottom: submit.getBoundingClientRect().bottom,
        dialogBottom: element.getBoundingClientRect().bottom,
      }
    })

    expect(layout.insideChat).toBe(false)
    expect(layout.inBody).toBe(true)
    expect(layout.columns).toBe(1)
    expect(layout.formOverflow).toBe(false)
    expect(layout.pageOverflow).toBe(false)
    expect(layout.scrollable).toBe(true)

    await dialog.locator('.overflow-y-auto').evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(dialog.getByRole('button', { name: 'Solicitar demo', exact: true })).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Solicitar demo' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Volver al chat' })).toBeVisible()
  })

  test('usa dos columnas cuando el modal tiene ancho suficiente', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const dialog = await openDemo(page)

    const columns = await dialog.locator('form .grid').evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length,
    )
    expect(columns).toBe(2)

    const form = dialog.locator('form')
    const overflow = await form.evaluate((element) => element.scrollWidth > element.clientWidth + 1)
    expect(overflow).toBe(false)
  })

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 640, height: 400 },
    { width: 768, height: 1024 },
  ]) {
    test(`sin cortes horizontales a ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      const dialog = await openDemo(page)

      const metrics = await dialog.evaluate((element) => {
        const form = element.querySelector('form') as HTMLFormElement
        const scroller = element.querySelector('.overflow-y-auto') as HTMLElement
        return {
          formOverflow: form.scrollWidth > form.clientWidth + 1,
          pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          scrollable: scroller.scrollHeight > scroller.clientHeight,
          dialogFits: element.getBoundingClientRect().left >= 0 &&
            element.getBoundingClientRect().right <= window.innerWidth + 1,
        }
      })

      expect(metrics.formOverflow, 'form overflow').toBe(false)
      expect(metrics.pageOverflow, 'page overflow').toBe(false)
      if (viewport.height < 900) {
        expect(metrics.scrollable, 'scrollable form').toBe(true)
      }
      expect(metrics.dialogFits, 'dialog fits viewport').toBe(true)

      await dialog.locator('.overflow-y-auto').evaluate((element) => {
        element.scrollTop = element.scrollHeight
      })
      await expect(dialog.getByRole('button', { name: 'Solicitar demo', exact: true })).toBeVisible()
    })
  }

  test('valida por campo, enfoca el primer error y conserva los datos', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const dialog = await openDemo(page)

    await page.waitForTimeout(2800)
    await dialog.getByRole('button', { name: 'Solicitar demo', exact: true }).click()

    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('demo-name')
    await expect(dialog.getByText('Ingresá tu nombre.')).toBeVisible()
    await expect(dialog.getByText('Ingresá la institución.')).toBeVisible()
    await expect(dialog.getByText('Revisá los campos marcados')).toHaveCount(0)

    await dialog.locator('#demo-email').fill('correo-invalido')
    await dialog.locator('#demo-institution').click()
    await expect(dialog.getByText('Ingresá un email válido.')).toBeVisible()

    await dialog.locator('#demo-name').fill('QA Clicky')
    await dialog.locator('#demo-institution').fill('Instituto QA')
    await dialog.locator('#demo-vertical').selectOption('Educativa')
    await dialog.locator('#demo-email').fill('qa@example.test')
    await dialog.locator('#demo-whatsapp').fill('+54 9 11 5555 5555')
    await dialog.getByRole('checkbox').check()

    await expect(dialog.getByText('Ingresá un email válido.')).toHaveCount(0)
    await expect(dialog.locator('#demo-name')).toHaveValue('QA Clicky')

    await dialog.locator('.overflow-y-auto').evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await page.evaluate(() => {
      window.open = () => null
    })
    await dialog.getByRole('button', { name: 'Solicitar demo', exact: true }).click()
    await expect(dialog.getByText('Abrimos WhatsApp con tu solicitud')).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'Abrir WhatsApp' })).toBeVisible()

    await dialog.getByRole('button', { name: 'Volver al chat' }).click()
    await expect(page.getByRole('dialog', { name: 'Solicitar demo' })).toHaveCount(0)
    await expect(page.getByTestId('clicky-chat')).toBeVisible()
  })

  test('precarga la vertical de la landing y permite volver al chat', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const dialog = await openDemo(page, '/natatorios')

    await expect(dialog.locator('#demo-vertical')).toHaveValue('Natatorios')
    await dialog.getByRole('button', { name: 'Volver al chat' }).click()
    await expect(page.getByRole('dialog', { name: 'Solicitar demo' })).toHaveCount(0)
  })

  test('mantiene foco y cierre por teclado', async ({ page }) => {
    const dialog = await openDemo(page)

    await expect(dialog.getByLabel('Tu nombre', { exact: true })).toBeVisible()
    await expect(dialog.getByLabel('Email', { exact: true })).toBeVisible()
    await expect(dialog.getByLabel('Institución', { exact: true })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Solicitar demo' })).toHaveCount(0)
  })
})
