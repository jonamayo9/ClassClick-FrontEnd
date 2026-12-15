import { expect, test, type Page } from '@playwright/test'
import { seedSession } from './support/session'

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '320x568', width: 320, height: 568 },
]

const ROUTES = [
  '/superadmin',
  '/superadmin/monitoring',
  '/superadmin/students',
  '/superadmin/audit',
  '/superadmin/infrastructure',
  '/superadmin/groups',
  '/superadmin/modules',
  '/superadmin/admins',
  '/superadmin/news',
  '/superadmin/document-types',
  '/superadmin/price-increases',
  '/superadmin/assistant',
  '/superadmin/billing/commercial',
  '/superadmin/billing/exclusions',
  '/superadmin/billing/invoices',
]

const companies = [{ id: 'company-demo', name: 'Empresa Demo', slug: 'demo', isActive: true }]

async function mockSuperAdminApi(page: Page) {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname
    if ((url.hostname === '127.0.0.1' || url.hostname === 'localhost') && !path.startsWith('/api/')) {
      return route.continue()
    }
    const json = (body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

    if (path.endsWith('/superadmin/dashboard')) {
      return json({
        totalCompanies: 1, activeCompanies: 1, groupCompanies: 0, childCompanies: 0, totalUsers: 1,
        activeUsers: 1, activeAdmins: 1, activeMemberships: 1, pendingBillingInvoices: 0,
        overdueBillingInvoices: 0, underReviewProofs: 0, billedCurrentMonth: 0, billingExclusions: 0,
        auditEventsLast24h: 0, connectedMercadoPagoAccounts: 0, generatedAtUtc: new Date().toISOString(),
      })
    }
    if (path.includes('/superadmin/audit')) return json({ items: [], total: 0, page: 1, pageSize: 20 })
    if (path.includes('/superadmin/infrastructure')) {
      return json({
        api: 'ok', database: 'ok', serverResources: 'no_disponible', connectedMercadoPagoAccounts: 0,
        webhookEventsLast24h: 0, failedWebhookEventsLast24h: 0, auditEventsLast24h: 0, checkedAtUtc: new Date().toISOString(),
      })
    }
    if (path.includes('/superadmin/monitoring/companies')) return json([])
    if (path.includes('/superadmin/groups')) return json([])
    if (path.includes('/superadmin/modules/catalog')) return json({ modules: ['PAYMENTS'] })
    if (path.includes('/superadmin/students')) return json({ items: [], total: 0, page: 1, pageSize: 20 })
    if (path.includes('/companies/options')) return json(companies)
    if (path.includes('/companies/paged')) return json({ items: [], total: 0, page: 1, pageSize: 20 })
    if (path.endsWith('/superadmin/companies')) return json(companies)
    if (path.includes('/document-types')) return json([])
    if (path.includes('/superadmin/admins')) return json([])
    if (path.includes('/superadmin/news')) return json([])
    if (path.includes('/superadmin/price-increases')) return json([])
    if (path.includes('/superadmin/billing/invoices/exclusions')) return json([])
    if (path.includes('/superadmin/billing/invoices/summary')) {
      return json({ pendingProofs: 0, overdueInvoices: 0, paidThisMonth: 0, totalIssuedThisMonth: 0 })
    }
    if (path.includes('/superadmin/billing/invoices/attention')) return json({ pendingProofs: [], overdueInvoices: [] })
    if (path.includes('/superadmin/billing/invoices')) return json({ items: [], total: 0 })
    if (path.includes('/superadmin/billing/classclick-settings')) {
      return json({
        transferEnabled: false, transferAlias: null, transferCbu: null, transferHolder: null,
        transferSurchargeType: 0, transferSurchargeValue: 0, mercadoPagoEnabled: false, mercadoPagoConnected: false,
        mercadoPagoSurchargeType: 0, mercadoPagoSurchargeValue: 0, updatedAtUtc: null,
      })
    }
    if (path.includes('/notifications')) return json({ items: [], unreadCount: 0 })
    if (path.includes('/assistant/admin/settings')) {
      return json({
        chatbotEnabled: true, aiEnabled: false, landingEnabled: true, studentsEnabled: true, adminsEnabled: true,
        timeoutSeconds: 30, maxTokens: 600, userDailyMessageLimit: 200, companyDailyMessageLimit: 2000,
        monthlyBudget: null, currency: 'USD', supportEmail: null, historyRetentionDays: 365,
        activeProviderId: null, activeModelId: null, updatedAtUtc: new Date().toISOString(), updatedByUserId: null, version: 1,
      })
    }
    if (path.includes('/assistant/admin/statistics')) {
      return json({
        totalConversations: 0, activeConversations: 0, totalTokens: 0, estimatedCost: 0, currency: 'USD',
        supportRequestsOpen: 0, supportRequestsInProgress: 0, supportRequestsResolved: 0,
        usageBreakdown: [], byVertical: [], byCompany: [],
      })
    }
    if (path.includes('/assistant/admin/support-requests')) return json({ items: [], total: 0 })
    if (path.includes('/assistant/admin/conversations')) return json({ items: [], total: 0 })
    if (path.includes('/assistant/admin/companies')) return json([])
    if (path.includes('/assistant/admin/providers')) return json([])
    if (path.includes('/assistant/admin/audit')) return json({ items: [], total: 0 })
    if (path.includes('/assistant/admin/knowledge')) return json({ items: [], total: 0 })
    if (path.includes('/assistant/public/capabilities')) {
      return json({
        mode: 'Anonymous', chatbotEnabled: true, landingEnabled: true, studentsEnabled: true, adminsEnabled: true,
        canExplainClassClick: true, canHelpWithLogin: true, requiresAuthenticationForInstitutionData: true,
        teacherSupported: false, supportedModes: ['Anonymous', 'Student', 'Admin'],
        supportedVerticals: ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
      })
    }
    if (path.includes('/assistant/')) return json({})

    return json({})
  })
}

async function seedSuperAdmin(page: Page, dark = false) {
  await seedSession(page, { role: 'superadmin', vertical: 'Deportiva', slug: 'superadmin-demo', name: 'ClassClick' })
  // El SuperAdmin no pertenece a una empresa: limpiamos el contexto de empresa del seed.
  await page.addInitScript(() => {
    localStorage.removeItem('classclick_companies')
    localStorage.removeItem('classclick_active_company_slug')
    localStorage.removeItem('classclick_active_context')
    localStorage.setItem('classclick_active_role', 'superadmin')
    const raw = localStorage.getItem('classclick_user')
    if (raw) {
      const user = JSON.parse(raw)
      localStorage.setItem('classclick_user', JSON.stringify({ ...user, companies: [] }))
    }
  })
  if (dark) {
    await page.addInitScript(() => localStorage.setItem('classclick_theme', 'dark'))
  }
}

test.describe('Rediseño SuperAdmin - validación visual y responsive', () => {
  for (const route of ROUTES) {
    test(`${route} sin overflow ni errores de consola en mobile y desktop`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message} :: ${(err.stack ?? '').split('\n').slice(0, 4).join(' | ')}`))
      page.on('console', (msg) => {
        if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(`console: ${msg.text()}`)
      })
      await seedSuperAdmin(page)
      await mockSuperAdminApi(page)

      for (const viewport of [VIEWPORTS[3], VIEWPORTS[0]]) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.goto(route)
        await page.waitForTimeout(800)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)
        expect(overflow, `overflow horizontal en ${viewport.name}`).toBe(false)
        await expect(page.locator('body')).not.toBeEmpty()
      }

      expect(errors, errors.join('\n')).toEqual([])
    })
  }

  test('validación en los 6 viewports y ambos temas sobre pantallas clave', async ({ page }) => {
    await seedSuperAdmin(page)
    await mockSuperAdminApi(page)

    for (const route of ['/superadmin', '/superadmin/monitoring', '/superadmin/students', '/superadmin/audit', '/superadmin/billing/invoices']) {
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.goto(route)
        await page.waitForTimeout(500)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)
        expect(overflow, `overflow en ${route} @ ${viewport.name}`).toBe(false)
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/superadmin')
    await page.waitForTimeout(500)
    const themeButton = page.getByRole('button', { name: /Cambiar tema/i })
    if (await themeButton.count()) {
      await themeButton.first().click()
      await page.waitForTimeout(200)
      await page.screenshot({ path: '../ClassClick-Backend/test-results/superadmin-visual-e2e/theme-toggle-mobile.png', fullPage: true })
    }
  })

  test('accesibilidad básica: controles con nombre, labels e ids únicos', async ({ page }) => {
    await seedSuperAdmin(page)
    await mockSuperAdminApi(page)
    await page.setViewportSize({ width: 390, height: 844 })

    for (const route of ['/superadmin', '/superadmin/monitoring', '/superadmin/students', '/superadmin/audit', '/superadmin/billing/invoices']) {
      await page.goto(route)
      await page.waitForTimeout(600)
      const report = await page.evaluate(() => {
        const visible = (el: Element) => (el as HTMLElement).offsetParent !== null
        const nameOf = (el: Element) => {
          const aria = el.getAttribute('aria-label')?.trim()
          if (aria) return aria
          const title = el.getAttribute('title')?.trim()
          if (title) return title
          return (el.textContent ?? '').replace(/\s+/g, ' ').trim()
        }
        const unnamedButtons = Array.from(document.querySelectorAll('button,[role="button"]')).filter(visible).filter((el) => !nameOf(el)).length
        const unnamedLinks = Array.from(document.querySelectorAll('a[href]')).filter(visible).filter((el) => !nameOf(el)).length
        const unlabeledInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]),select,textarea')).filter(visible).filter((el) => {
          if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false
          if (el.getAttribute('placeholder') || el.getAttribute('title')) return false
          if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false
          return !el.closest('label')
        }).length
        const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id)
        return { unnamedButtons, unnamedLinks, unlabeledInputs, duplicateIds: ids.filter((id, i) => ids.indexOf(id) !== i) }
      })
      expect(report.unnamedButtons, `botones sin nombre en ${route}`).toBe(0)
      expect(report.unnamedLinks, `links sin nombre en ${route}`).toBe(0)
      expect(report.unlabeledInputs, `inputs sin label en ${route}`).toBe(0)
      expect(report.duplicateIds, `ids duplicados en ${route}`).toEqual([])
    }
  })
})
