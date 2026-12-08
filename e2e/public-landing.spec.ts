import { expect, test } from '@playwright/test'

const publicRoutes = [
  { path: '/', h1: /gestión de tu institución/i },
  { path: '/deportiva', h1: /gestión de tu club/i },
  { path: '/educativa', h1: /gestión académica/i },
  { path: '/fitness', h1: /socios, membresías y clases/i },
  { path: '/natatorios', h1: /piletas, niveles y cupos/i },
  { path: '/comparar', h1: /cuatro soluciones/i },
  { path: '/funcionalidades', h1: /funcionalidades que resuelven/i },
  { path: '/recursos', h1: /documentación para decidir/i },
  { path: '/contacto', h1: /hablemos de tu institución/i },
]

test.describe('Landing pública', () => {
  for (const route of publicRoutes) {
    test(`${route.path} tiene metadatos y un H1`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('h1')).toContainText(route.h1)
      await expect(page).toHaveTitle(/ClassClick/)

      const description = await page.locator('meta[name="description"]').getAttribute('content')
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      const robots = await page.locator('meta[name="robots"]').getAttribute('content')

      expect(description?.length ?? 0).toBeGreaterThan(40)
      expect(canonical).toContain('https://classclick.com.ar')
      expect(robots).toContain('index')
      expect(await page.locator('script[type="application/ld+json"]').count()).toBeGreaterThan(0)
    })
  }

  test('una ruta inexistente muestra 404 y noindex', async ({ page }) => {
    await page.goto('/ruta-que-no-existe')
    await expect(page.locator('h1')).toContainText(/no está acá/i)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('el menú móvil navega a las soluciones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll('button')].find(
        (element) => element.getAttribute('aria-label') === 'Abrir menú',
      )
      return !!button && Object.keys(button).some((key) => key.startsWith('__reactProps'))
    })
    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await expect(page.getByRole('navigation', { name: 'Navegación móvil' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Navegación móvil' }).getByRole('link', { name: /ClassClick Natatorios/ }).click()
    await expect(page).toHaveURL(/\/natatorios$/)
    await expect(page.locator('h1')).toContainText(/piletas, niveles y cupos/i)
  })

  test('el formulario de demo valida y prepara WhatsApp', async ({ page }) => {
    await page.goto('/contacto')
    await page.waitForTimeout(2600)
    await page.getByRole('button', { name: 'Solicitar demo' }).click()
    await expect(page.getByText('Ingresá tu nombre.')).toBeVisible()

    await page.exposeFunction('captureOpen', () => {})
    await page.evaluate(() => {
      window.open = () => null
    })
    await page.getByPlaceholder('Nombre y apellido').fill('Prueba QA')
    await page.getByPlaceholder('Nombre de la institución').fill('Institución QA')
    await page.getByRole('combobox').selectOption({ label: 'Deportiva' })
    await page.getByPlaceholder('nombre@institucion.com').fill('qa@example.test')
    await page.getByPlaceholder('+54 9 11 ...').fill('+54 9 11 5555 5555')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Solicitar demo' }).click()
    await expect(page.getByText(/Abrimos WhatsApp con tu solicitud/i)).toBeVisible()
  })
})
