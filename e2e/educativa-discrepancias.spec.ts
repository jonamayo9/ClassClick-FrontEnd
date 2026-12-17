import { test, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession, type SessionOptions } from './support/session'
import { scanContrastDetailed } from './support/contrast'

/**
 * Evidencia de discrepancias de cabeceras Educativa (Formaciones, Comisiones, Clases, Asistencias)
 * comparadas con referencia (Alumnos, Docentes). Corre contra URL local o preview remoto.
 * DISCREPANCIAS_PHASE=before|after, DISCREPANCIAS_URL=<url>
 */

const PHASE = process.env.DISCREPANCIAS_PHASE || 'after'
const OUT = path.resolve('test-results/20261217-auditoria-educativa-vieja/discrepancias', PHASE)
const SLUG = 'educativa-e2e'
const SESSION: SessionOptions = { role: 'admin', vertical: 'Educativa', slug: SLUG }

const ROUTES = [
  { name: 'formaciones', path: `/educativa/${SLUG}/formaciones` },
  { name: 'commissions', path: `/educativa/${SLUG}/commissions` },
  { name: 'commission-classes', path: `/educativa/${SLUG}/commissions/c1/classes` },
  { name: 'asistencias', path: `/educativa/${SLUG}/asistencias` },
  { name: 'alumnos', path: `/educativa/${SLUG}/alumnos` },
  { name: 'docentes', path: `/educativa/${SLUG}/docentes` },
]
const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x844', width: 390, height: 844 },
]

async function applyTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    try { localStorage.setItem('themePreference', t) } catch { /* */ }
  }, theme)
}

test.describe('Educativa discrepancias cabeceras', () => {
  test.setTimeout(300_000)

  test('capturas y metricas antes/despues', async ({ browser }) => {
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true })
    const report: Array<Record<string, unknown>> = []
    for (const theme of ['light', 'dark'] as const) {
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          colorScheme: theme,
          serviceWorkers: 'block',
        })
        const page = await context.newPage()
        await applyTheme(page, theme)
        const session = await seedSession(page, SESSION)
        await mockApi(page, { company: session.company, user: session.user })
        const errors = collectErrors(page)
        for (const route of ROUTES) {
          errors.consoleErrors.length = 0
          errors.pageErrors.length = 0
          await page.goto(route.path, { waitUntil: 'domcontentloaded', timeout: 45000 })
          await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {})
          await page.waitForTimeout(700)
          const metrics = await page.evaluate(() => {
            const main = document.querySelector('main')
            const h1 = main?.querySelector('h1') || document.querySelector('h1')
            const header = h1?.closest('section, div.rounded-2xl') as HTMLElement | null
            const h1Style = h1 ? getComputedStyle(h1) : null
            const headerStyle = header ? getComputedStyle(header) : null
            const mainText = main?.innerText || document.body.innerText || ''
            const eyebrow = /tracking-\[0\.3em\]|Educativa ·|Académico/.test(mainText) && !!main?.querySelector('p.uppercase, p[class*="tracking-"]')
            const kpiOutsideHeader = !!main?.querySelector('.grid .rounded-2xl.border')
            const buttons = Array.from(main?.querySelectorAll('button') || []).slice(0, 6).map((b) => b.textContent?.trim())
            return {
              overflow: document.documentElement.scrollWidth - window.innerWidth,
              h1: h1?.textContent?.trim() || '',
              h1FontSize: h1Style?.fontSize || '',
              h1Class: h1?.className || '',
              headerClass: header?.className || '',
              headerBg: headerStyle?.backgroundColor || '',
              headerPadding: headerStyle?.padding || '',
              headerRadius: headerStyle?.borderRadius || '',
              eyebrowVisible: eyebrow,
              kpiOutsideHeader,
              buttons,
              mainTextSample: mainText.slice(0, 120),
            }
          })
          const contrast = await scanContrastDetailed(page)
          await page.screenshot({
            path: path.join(OUT, 'shots', `${theme}-${vp.name}-${route.name}.png`),
            fullPage: true,
          })
          report.push({
            theme, viewport: vp.name, route: route.name, path: route.path,
            ...metrics,
            consoleErrors: errors.consoleErrors.length + errors.pageErrors.length,
            consoleSamples: [...errors.consoleErrors, ...errors.pageErrors].slice(0, 3),
            contrastFailures: contrast.length,
            contrastSamples: contrast.slice(0, 4).map((f) => `${f.text} ${f.ratio}`),
          })
        }
        await context.close()
      }
    }
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2))
    const bad = report.filter((r) => (r.overflow as number) > 2 || (r.consoleErrors as number) > 0 || (r.contrastFailures as number) > 0)
    const eyebrows = report.filter((r) => r.eyebrowVisible)
    console.log(`[discrepancias:${PHASE}] casos=${report.length} overflow/console/contrast=${bad.length} eyebrow=${eyebrows.length}`)
    if (bad.length) console.log(JSON.stringify(bad.slice(0, 6), null, 2))
  })
})
