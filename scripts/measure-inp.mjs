import { chromium } from '@playwright/test'

const baseUrl = process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:8088'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()
const client = await context.newCDPSession(page)
await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })

await page.addInitScript(() => {
  window.__eventTimings = []
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.__eventTimings.push({
        name: entry.name,
        duration: entry.duration,
        startTime: entry.startTime,
        interactionId: entry.interactionId || 0,
      })
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
})

async function collect(label) {
  const entries = await page.evaluate(() => window.__eventTimings || [])
  const durations = entries.map((entry) => entry.duration).sort((a, b) => a - b)
  const max = durations.length ? durations[durations.length - 1] : 0
  const p95 = durations.length ? durations[Math.max(0, Math.ceil(durations.length * 0.95) - 1)] : 0
  console.log(JSON.stringify({ label, events: entries.length, p95: Math.round(p95 * 10) / 10, max: Math.round(max * 10) / 10, samples: entries.slice(-8) }, null, 2))
}

await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Abrir menú' }).click()
await page.waitForTimeout(150)
await page.getByRole('button', { name: 'Cerrar menú' }).click()
await page.waitForTimeout(250)
await page.getByRole('link', { name: 'Solicitar demo' }).first().click()
await page.waitForTimeout(400)
await collect('home + menú móvil')

await page.goto(`${baseUrl}/contacto`, { waitUntil: 'networkidle' })
await page.getByPlaceholder('Nombre y apellido').fill('Prueba INP')
await page.getByPlaceholder('Nombre de la institución').fill('Institución de prueba')
await page.getByRole('combobox').selectOption({ label: 'Deportiva' })
await page.getByPlaceholder('nombre@institucion.com').fill('inp@example.test')
await page.getByPlaceholder('+54 9 11 ...').fill('+54 9 11 5555 5555')
await page.getByRole('checkbox').check()
await page.getByRole('button', { name: 'Solicitar demo' }).click()
await page.waitForTimeout(600)
await collect('contacto + formulario')

await browser.close()
