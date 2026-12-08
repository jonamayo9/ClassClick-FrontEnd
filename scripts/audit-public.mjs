import { chromium } from '@playwright/test'

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:5199'

const routes = [
  '/',
  '/deportiva',
  '/educativa',
  '/fitness',
  '/natatorios',
  '/comparar',
  '/funcionalidades',
  '/funcionalidades/gestion-de-cuotas',
  '/funcionalidades/control-de-asistencia',
  '/funcionalidades/mercado-pago',
  '/funcionalidades/gestion-documental',
  '/funcionalidades/comunicaciones',
  '/funcionalidades/control-de-acceso',
  '/funcionalidades/carnet-digital',
  '/funcionalidades/inscripciones-y-cupos',
  '/funcionalidades/reportes',
  '/recursos',
  '/recursos/descripcion-general',
  '/recursos/guia-deportiva',
  '/recursos/guia-educativa',
  '/recursos/guia-fitness',
  '/recursos/guia-natatorios',
  '/recursos/comparacion-de-soluciones',
  '/recursos/preguntas-frecuentes',
  '/recursos/prueba-y-contratacion',
  '/recursos/guia-de-implementacion',
  '/recursos/estado-de-las-soluciones',
  '/recursos/seguridad-y-datos',
  '/contacto',
  '/prueba-gratis',
  '/privacidad',
  '/terminos',
]

const widths = [320, 390, 768, 1024, 1440]

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const results = []

for (const route of routes) {
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  let responseStatus = 0
  try {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 45000 })
    responseStatus = response?.status() ?? 0
    await page.waitForSelector('h1', { timeout: 15000 })
    await page.waitForTimeout(400)

    const meta = await page.evaluate(() => {
      const get = (selector) => document.querySelector(selector)?.getAttribute('content') ?? ''
      const h1s = Array.from(document.querySelectorAll('h1')).map((node) => (node.textContent || '').trim())
      return {
        title: document.title,
        description: get('meta[name="description"]'),
        robots: get('meta[name="robots"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
        ogTitle: get('meta[property="og:title"]'),
        ogImage: get('meta[property="og:image"]'),
        h1s,
        jsonLd: document.querySelectorAll('script[type="application/ld+json"]').length,
        lang: document.documentElement.lang,
      }
    })

    results.push({ route, responseStatus, ...meta, pageErrors, consoleErrors })
    console.log(`OK ${route} | ${meta.title} | h1=${meta.h1s.length} | jsonld=${meta.jsonLd} | err=${pageErrors.length}/${consoleErrors.length}`)
  } catch (error) {
    results.push({ route, responseStatus, error: String(error), pageErrors, consoleErrors })
    console.log(`FAIL ${route} | ${String(error)} | pageErrors=${pageErrors.join(' | ')} | consoleErrors=${consoleErrors.join(' | ')}`)
  } finally {
    await page.close()
  }
}

const notFound = await context.newPage()
await notFound.goto(`${BASE}/ruta-que-no-existe`, { waitUntil: 'networkidle' })
await notFound.waitForTimeout(400)
const notFoundMeta = await notFound.evaluate(() => ({
  title: document.title,
  robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
  h1: Array.from(document.querySelectorAll('h1')).map((node) => node.textContent?.trim()),
}))
console.log('NOTFOUND', notFoundMeta)
await notFound.close()

const overflow = []
for (const width of widths) {
  const page = await context.newPage()
  await page.setViewportSize({ width, height: 900 })
  for (const route of ['/', '/deportiva', '/educativa', '/fitness', '/natatorios', '/funcionalidades', '/contacto']) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(200)
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      h1: document.querySelector('h1')?.textContent?.trim() ?? '',
    }))
    if (metrics.scrollWidth > metrics.clientWidth + 1) {
      overflow.push({ route, width, ...metrics })
      console.log(`OVERFLOW ${route} @${width}: ${metrics.scrollWidth} > ${metrics.clientWidth}`)
    }
  }
  await page.close()
}

const summary = {
  total: results.length,
  failed: results.filter((result) => result.error).length,
  missingDescription: results.filter((result) => !result.description).map((result) => result.route),
  missingCanonical: results.filter((result) => !result.canonical).map((result) => result.route),
  multipleH1: results.filter((result) => (result.h1s?.length ?? 0) !== 1).map((result) => ({ route: result.route, h1s: result.h1s })),
  noindexPublic: results.filter((result) => (result.robots ?? '').includes('noindex')).map((result) => result.route),
  runtimeErrors: results.filter((result) => (result.pageErrors?.length ?? 0) > 0).map((result) => ({ route: result.route, errors: result.pageErrors })),
  consoleErrors: results.filter((result) => (result.consoleErrors?.length ?? 0) > 0).map((result) => ({ route: result.route, errors: result.consoleErrors })),
  overflow,
  notFoundMeta,
}

console.log('\nSUMMARY\n' + JSON.stringify(summary, null, 2))

await browser.close()
