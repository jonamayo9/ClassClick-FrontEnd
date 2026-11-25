import { chromium } from '@playwright/test'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:5199'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })

const pages = [
  '/',
  '/deportiva',
  '/educativa',
  '/fitness',
  '/natatorios',
  '/comparar',
  '/funcionalidades',
  '/recursos',
  '/contacto',
]

const internal = new Set()
for (const route of pages) {
  const page = await context.newPage()
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
  const hrefs = await page.$$eval('a[href]', (anchors) =>
    anchors
      .map((anchor) => anchor.getAttribute('href') || '')
      .filter((href) => href.startsWith('/') && !href.startsWith('//')),
  )
  hrefs.forEach((href) => {
    const path = href.split('#')[0].split('?')[0]
    if (path && !path.startsWith('/api')) internal.add(path)
  })
  await page.close()
}

console.log(`Enlaces internos únicos: ${internal.size}`)
const broken = []
for (const path of Array.from(internal).sort()) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30000 })
    const status = response?.status() ?? 0
    const h1 = await page.locator('h1').count()
    const notFound = await page.locator('h1', { hasText: 'La página que buscás no está acá' }).count()
    if (status >= 400 || h1 === 0 || notFound > 0 || errors.length > 0) {
      broken.push({ path, status, h1, notFound, errors })
    }
  } catch (error) {
    broken.push({ path, error: String(error) })
  }
  await page.close()
}
console.log('Enlaces roos:', JSON.stringify(broken, null, 2))

// Header dropdown
const home = await context.newPage()
await home.goto(`${BASE}/`, { waitUntil: 'networkidle' })
await home.getByRole('button', { name: 'Soluciones' }).click()
const solutionsVisible = await home.getByRole('link', { name: /ClassClick Natatorios/ }).first().isVisible()
console.log('Dropdown soluciones visible:', solutionsVisible)

// Mobile menu
await home.setViewportSize({ width: 390, height: 844 })
await home.goto(`${BASE}/`, { waitUntil: 'networkidle' })
await home.getByRole('button', { name: 'Abrir menú' }).click()
const mobileMenuVisible = await home.getByRole('navigation', { name: 'Navegación móvil' }).isVisible()
const mobileSolutions = await home.getByRole('link', { name: /ClassClick Fitness/ }).first().isVisible()
console.log('Menú móvil visible:', mobileMenuVisible, '| solución Fitness visible:', mobileSolutions)
await home.getByRole('link', { name: /ClassClick Fitness/ }).first().click()
await home.waitForURL('**/fitness')
console.log('Navegación móvil a /fitness:', home.url())

// Contact form
await home.setViewportSize({ width: 1280, height: 900 })
await home.goto(`${BASE}/contacto`, { waitUntil: 'networkidle' })
await home.waitForTimeout(2600)
await home.getByRole('button', { name: 'Solicitar demo' }).click()
const validationMessages = await home.locator('text=Ingresá tu nombre.').count()
console.log('Validación de formulario visible:', validationMessages > 0)

let openedUrl = ''
await home.exposeFunction('captureOpen', (url) => {
  openedUrl = url
})
await home.evaluate(() => {
  window.open = (url) => {
    window.captureOpen(String(url))
    return null
  }
})
await home.getByPlaceholder('Nombre y apellido').fill('Prueba QA')
await home.getByPlaceholder('Nombre de la institución').fill('Institución QA')
await home.getByRole('combobox').selectOption({ label: 'Deportiva' })
await home.getByPlaceholder('nombre@institucion.com').fill('qa@example.test')
await home.getByPlaceholder('+54 9 11 ...').fill('+54 9 11 5555 5555')
await home.getByPlaceholder('Ej. 250').fill('120')
await home.getByRole('checkbox').check()
await home.getByRole('button', { name: 'Solicitar demo' }).click()
await home.waitForTimeout(500)
console.log('WhatsApp abierto:', openedUrl.startsWith('https://wa.me/'))
console.log('Confirmación visible:', (await home.locator('text=Abrimos WhatsApp con tu solicitud').count()) > 0)
console.log('URL WhatsApp contiene institución:', openedUrl.includes('Instituci%C3%B3n%20QA'))

await browser.close()
