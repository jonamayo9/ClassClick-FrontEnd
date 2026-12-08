import { expect, test } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession, type SessionOptions } from './support/session'

const admin = (vertical: SessionOptions['vertical']): SessionOptions => ({
  role: 'admin',
  vertical,
  slug: vertical === 'Deportiva' ? 'deportiva-e2e'
    : vertical === 'Educativa' ? 'educativa-e2e'
      : vertical === 'Fitness' ? 'fitness-e2e'
        : 'natatorios-e2e',
})

async function measure(page: import('@playwright/test').Page, options: SessionOptions, path: string) {
  const session = await seedSession(page, options)
  await mockApi(page, { company: session.company, user: session.user })
  const apiCalls: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/') && request.method() === 'GET') apiCalls.push(request.url())
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(path)
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(800)

  const metrics = await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const byType = (test: (entry: PerformanceResourceTiming) => boolean) =>
      entries.filter(test).reduce((total, entry) => total + (entry.encodedBodySize || 0), 0)
    return {
      jsBytes: byType((entry) => entry.initiatorType === 'script' || entry.name.endsWith('.js')),
      cssBytes: byType((entry) => entry.initiatorType === 'link' || entry.name.endsWith('.css')),
      imageBytes: byType((entry) => entry.initiatorType === 'img' || /\.(png|webp|avif|jpg|svg)$/.test(entry.name)),
      requestCount: entries.length,
      domNodes: document.getElementsByTagName('*').length,
    }
  })

  const duplicates = apiCalls.filter((url, index) => apiCalls.indexOf(url) !== index)
  return { ...metrics, apiCalls: apiCalls.length, duplicates: [...new Set(duplicates)] }
}

test.describe('Rendimiento móvil', () => {
  test('dashboard Deportiva mantiene un presupuesto razonable en 390px', async ({ page }) => {
    const result = await measure(page, admin('Deportiva'), '/admin')
    console.log('PERF deportiva', JSON.stringify(result))
    expect(result.jsBytes).toBeLessThan(2_500_000)
    expect(result.cssBytes).toBeLessThan(500_000)
    expect(result.domNodes).toBeLessThan(4_000)
  })

  test('dashboard Fitness mantiene un presupuesto razonable en 390px', async ({ page }) => {
    const result = await measure(page, admin('Fitness'), '/fitness/fitness-e2e/dashboard')
    console.log('PERF fitness', JSON.stringify(result))
    expect(result.jsBytes).toBeLessThan(2_500_000)
    expect(result.cssBytes).toBeLessThan(500_000)
    expect(result.domNodes).toBeLessThan(4_000)
  })

  test('dashboard Natatorios mantiene un presupuesto razonable en 390px', async ({ page }) => {
    const result = await measure(page, admin('Natatorios'), '/natatorios/natatorios-e2e')
    console.log('PERF natatorios', JSON.stringify(result))
    expect(result.jsBytes).toBeLessThan(2_500_000)
    expect(result.cssBytes).toBeLessThan(500_000)
    expect(result.domNodes).toBeLessThan(4_000)
  })

  test('landing pública carga sin duplicar peticiones de datos', async ({ page }) => {
    const session = await seedSession(page, admin('Deportiva'))
    await mockApi(page, { company: session.company, user: session.user })
    await page.addInitScript(() => localStorage.clear())

    const apiCalls: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/') && request.method() === 'GET') apiCalls.push(request.url())
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForTimeout(1200)

    const duplicates = apiCalls.filter((url, index) => apiCalls.indexOf(url) !== index)
    expect([...new Set(duplicates)]).toEqual([])
  })
})
