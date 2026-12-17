import { test, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession, type SessionOptions } from './support/session'
import { scanContrastDetailed } from './support/contrast'

/**
 * Regresión de otras verticales (Deportiva, Natatorios, Fitness) para comparar
 * el estado actual contra `main`. Corre con `e2e/playwright.regression.config.ts`.
 * TARGET=main|current, TARGET_URL=http://127.0.0.1:5173|5174.
 */

const TARGET = process.env.TARGET || 'current'
const OUT = path.resolve('test-results/20261217-homologacion-educativa/regression')
const DEP = 'deportiva-e2e'
const NAT = 'natatorios-e2e'
const FIT = 'fitness-e2e'

type RouteDef = { path: string; name: string }

const DEPORTIVA_ROUTES: RouteDef[] = [
  { path: '/admin', name: 'dashboard' },
  { path: '/admin/students', name: 'students' },
  { path: '/admin/records', name: 'records' },
  { path: '/admin/payments', name: 'payments' },
  { path: '/admin/siblings', name: 'siblings' },
  { path: '/admin/pricing', name: 'pricing' },
  { path: '/admin/charge-settings', name: 'charge-settings' },
  { path: '/admin/courses', name: 'courses' },
  { path: '/admin/classes', name: 'classes' },
  { path: '/admin/teachers', name: 'teachers' },
  { path: '/admin/attendance', name: 'attendance' },
  { path: '/admin/attendance/staff', name: 'attendance-staff' },
  { path: '/admin/clothing', name: 'clothing' },
  { path: '/admin/clothing/products', name: 'clothing-products' },
  { path: '/admin/clothing/orders', name: 'clothing-orders' },
  { path: '/admin/clothing/settings', name: 'clothing-settings' },
  { path: '/admin/announcements', name: 'announcements' },
  { path: '/admin/events', name: 'events' },
  { path: '/admin/access', name: 'access' },
  { path: '/admin/billing', name: 'billing' },
  { path: '/admin/company', name: 'company' },
  { path: '/admin/public-page', name: 'public-page' },
  { path: '/admin/profile', name: 'profile' },
]

const NATATORIOS_ROUTES: RouteDef[] = [
  { path: `/natatorios/${NAT}`, name: 'dashboard' },
  { path: `/natatorios/${NAT}/members`, name: 'members' },
  { path: `/natatorios/${NAT}/families`, name: 'families' },
  { path: `/natatorios/${NAT}/enrollments`, name: 'enrollments' },
  { path: `/natatorios/${NAT}/plans`, name: 'plans' },
  { path: `/natatorios/${NAT}/contracts`, name: 'contracts' },
  { path: `/natatorios/${NAT}/billing`, name: 'billing' },
  { path: `/natatorios/${NAT}/payments`, name: 'payments' },
  { path: `/natatorios/${NAT}/payment-submissions`, name: 'payment-submissions' },
  { path: `/natatorios/${NAT}/discounts`, name: 'discounts' },
  { path: `/natatorios/${NAT}/balances`, name: 'balances' },
  { path: `/natatorios/${NAT}/debt`, name: 'debt' },
  { path: `/natatorios/${NAT}/finance/settings`, name: 'finance-settings' },
  { path: `/natatorios/${NAT}/attendance`, name: 'attendance' },
  { path: `/natatorios/${NAT}/access`, name: 'access' },
  { path: `/natatorios/${NAT}/credentials`, name: 'credentials' },
  { path: `/natatorios/${NAT}/recoveries`, name: 'recoveries' },
  { path: `/natatorios/${NAT}/assessments`, name: 'assessments' },
  { path: `/natatorios/${NAT}/trial-classes`, name: 'trial-classes' },
  { path: `/natatorios/${NAT}/free-swim`, name: 'free-swim' },
  { path: `/natatorios/${NAT}/reports`, name: 'reports' },
  { path: `/natatorios/${NAT}/audit`, name: 'audit' },
  { path: `/natatorios/${NAT}/permissions`, name: 'permissions' },
  { path: `/natatorios/${NAT}/company`, name: 'company' },
  { path: `/natatorios/${NAT}/pools`, name: 'pools' },
  { path: `/natatorios/${NAT}/activities`, name: 'activities' },
  { path: `/natatorios/${NAT}/levels`, name: 'levels' },
  { path: `/natatorios/${NAT}/instructors`, name: 'instructors' },
  { path: `/natatorios/${NAT}/schedules`, name: 'schedules' },
  { path: `/natatorios/${NAT}/calendar`, name: 'calendar' },
]

const FITNESS_ROUTES: RouteDef[] = [
  { path: `/fitness/${FIT}/dashboard`, name: 'dashboard' },
  { path: `/fitness/${FIT}/members`, name: 'members' },
  { path: `/fitness/${FIT}/memberships`, name: 'memberships' },
  { path: `/fitness/${FIT}/charges`, name: 'charges' },
  { path: `/fitness/${FIT}/payments`, name: 'payments' },
  { path: `/fitness/${FIT}/families`, name: 'families' },
  { path: `/fitness/${FIT}/schedules`, name: 'schedules' },
  { path: `/fitness/${FIT}/calendar`, name: 'calendar' },
  { path: `/fitness/${FIT}/waitlist`, name: 'waitlist' },
  { path: `/fitness/${FIT}/capacity-overrides`, name: 'capacity-overrides' },
  { path: `/fitness/${FIT}/attendance`, name: 'attendance' },
  { path: `/fitness/${FIT}/documents`, name: 'documents' },
  { path: `/fitness/${FIT}/permissions`, name: 'permissions' },
  { path: `/fitness/${FIT}/settings`, name: 'settings' },
  { path: `/fitness/${FIT}/company`, name: 'company' },
  { path: `/fitness/${FIT}/modalities`, name: 'modalities' },
  { path: `/fitness/${FIT}/plans`, name: 'plans' },
  { path: `/fitness/${FIT}/public-page`, name: 'public-page' },
]

interface Row {
  vertical: string
  name: string
  path: string
  finalPath: string
  overflow: number
  consoleErrors: string[]
  pageErrors: string[]
  h1: string
  emoji: string[]
  contrastFailures: number
}

async function audit(page: Page, vertical: string, routes: RouteDef[], rows: Row[]) {
  const errors = collectErrors(page)
  for (const route of routes) {
    errors.consoleErrors.length = 0
    errors.pageErrors.length = 0
    try {
      await page.goto(route.path, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {})
      await page.waitForTimeout(200)
      const m = await page.evaluate(() => {
        const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          h1: document.querySelector('main h1')?.textContent?.trim() || document.querySelector('h1')?.textContent?.trim() || '',
          emoji: Array.from(new Set((document.body.innerText || '').match(emojiRe) || [])).slice(0, 8),
        }
      })
      const contrast = await scanContrastDetailed(page)
      rows.push({
        vertical, name: route.name, path: route.path, finalPath: new URL(page.url()).pathname,
        overflow: m.overflow, consoleErrors: [...errors.consoleErrors], pageErrors: [...errors.pageErrors],
        h1: m.h1, emoji: m.emoji, contrastFailures: contrast.length,
      })
    } catch (e) {
      rows.push({
        vertical, name: route.name, path: route.path, finalPath: route.path,
        overflow: -1, consoleErrors: [...errors.consoleErrors], pageErrors: [...errors.pageErrors, String(e)],
        h1: '', emoji: [], contrastFailures: 0,
      })
    }
  }
}

test('regresión otras verticales', async ({ browser }) => {
  fs.mkdirSync(OUT, { recursive: true })
  const rows: Row[] = []
  const sessions: Array<{ vertical: string; session: SessionOptions; routes: RouteDef[] }> = [
    { vertical: 'Deportiva', session: { role: 'admin', vertical: 'Deportiva', slug: DEP }, routes: DEPORTIVA_ROUTES },
    { vertical: 'Natatorios', session: { role: 'admin', vertical: 'Natatorios', slug: NAT }, routes: NATATORIOS_ROUTES },
    { vertical: 'Fitness', session: { role: 'admin', vertical: 'Fitness', slug: FIT }, routes: FITNESS_ROUTES },
  ]
  for (const entry of sessions) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
    const page = await context.newPage()
    await page.addInitScript(() => { try { localStorage.setItem('themePreference', 'light') } catch { /* */ } })
    const session = await seedSession(page, entry.session)
    await mockApi(page, { company: session.company, user: session.user })
    await audit(page, entry.vertical, entry.routes, rows)
    await context.close()
  }
  fs.writeFileSync(path.join(OUT, `${TARGET}.json`), JSON.stringify(rows, null, 2))
  console.log(`[regression:${TARGET}] rutas=${rows.length} overflow=${rows.filter(r => r.overflow > 2).length} console=${rows.filter(r => r.consoleErrors.length + r.pageErrors.length > 0).length} emoji=${rows.filter(r => r.emoji.length > 0).length} contrast=${rows.filter(r => r.contrastFailures > 0).length}`)
})
