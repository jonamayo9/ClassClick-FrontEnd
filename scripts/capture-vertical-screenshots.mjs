import { chromium } from '@playwright/test'

const BASE = 'http://localhost:5199'

const FITNESS_MODULES = [
  'documents', 'payments', 'access', 'clothing', 'news', 'public_page',
  'fitness_memberships', 'fitness_modalities', 'fitness_waitlist', 'fitness_attendance',
]
const FITNESS_PERMISSIONS = [
  'fitness-dashboard', 'fitness-admin-management', 'fitness-settings',
  'fitness-modalities', 'fitness-plans', 'fitness-members', 'fitness-memberships',
  'fitness-charges', 'fitness-payments', 'fitness-schedules', 'fitness-waitlist',
  'fitness-capacity-override', 'fitness-attendance', 'fitness-documents',
]
const NATATORIOS_MODULES = [
  'documents', 'payments', 'access', 'clothing', 'news', 'public_page',
  'natatorios_dashboard', 'natatorios_facilities', 'natatorios_activities',
  'natatorios_levels', 'natatorios_instructors', 'natatorios_schedules',
  'natatorios_calendar', 'natatorios_attendance', 'natatorios_makeups',
  'natatorios_members', 'natatorios_families', 'natatorios_plans',
  'natatorios_payments', 'natatorios_assessments', 'natatorios_trial_classes',
  'natatorios_free_swim', 'natatorios_reports',
]
const NATATORIOS_PERMISSIONS = [
  'natatorios-dashboard', 'natatorios-members', 'natatorios-families',
  'natatorios-facilities', 'natatorios-activities', 'natatorios-levels',
  'natatorios-instructors', 'natatorios-schedules', 'natatorios-calendar',
  'natatorios-plans', 'natatorios-charges', 'natatorios-charges-view',
  'natatorios-payments', 'natatorios-payments-view', 'natatorios-credits',
  'natatorios-discounts', 'natatorios-debt', 'natatorios-finance-settings',
  'natatorios-attendance', 'natatorios-attendance-view', 'natatorios-attendance-justify',
  'natatorios-attendance-settings', 'natatorios-access-validate', 'natatorios-access-view',
  'natatorios-credentials', 'natatorios-recoveries', 'natatorios-recoveries-view',
  'natatorios-assessments-view', 'natatorios-assessments-manage',
  'natatorios-assessments-teacher', 'natatorios-level-changes-authorize',
  'natatorios-trial-classes-view', 'natatorios-trial-classes-manage',
  'natatorios-trial-classes-teacher', 'natatorios-free-swim-view',
  'natatorios-free-swim-manage', 'natatorios-free-swim-checkin',
  'natatorios-free-swim-policies', 'natatorios-reports', 'natatorios-admin-management',
  'natatorios-settings',
]

function buildCompany(vertical, slug, name) {
  const modules = vertical === 'Fitness' ? FITNESS_MODULES : NATATORIOS_MODULES
  const permissions = vertical === 'Fitness' ? FITNESS_PERMISSIONS : NATATORIOS_PERMISSIONS
  return {
    id: `company-${slug}`,
    companyId: `company-${slug}`,
    slug,
    companySlug: slug,
    name,
    companyName: name,
    role: 'admin',
    activeRole: 'admin',
    logoUrl: '',
    LogoUrl: '',
    modules: Object.fromEntries(modules.map((code) => [code, true])),
    permissions: Object.fromEntries(permissions.map((code) => [code, true])),
    isActive: true,
    operationalStatus: 'Active',
    structureType: 'Individual',
    vertical,
    children: [],
  }
}

function seed(company) {
  const user = {
    id: 'demo-user',
    email: 'admin@example.test',
    name: 'Administración',
    firstName: 'Administración',
    lastName: 'Demo',
    systemRole: 'admin',
    isSuperAdmin: false,
    companies: [company],
  }
  const storage = {
    token: 'demo-token',
    refreshToken: 'demo-refresh',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    slug: company.slug,
    role: 'admin',
    mode: 'direct',
  }
  return { company, user, storage }
}

async function installMocks(page, session, payloads) {
  await page.addInitScript((data) => {
    localStorage.setItem('classclick_browser_session_id', 'demo-session')
    sessionStorage.setItem('classclick_tab_session_id', 'demo-session')
    localStorage.setItem('classclick_token', data.storage.token)
    localStorage.setItem('classclick_refresh_token', data.storage.refreshToken)
    localStorage.setItem('classclick_access_token_expires_at_utc', data.storage.expiresAt)
    localStorage.setItem('classclick_user', JSON.stringify(data.user))
    localStorage.setItem('classclick_companies', JSON.stringify([data.company]))
    localStorage.setItem('classclick_active_company_slug', data.storage.slug)
    localStorage.setItem('classclick_active_role', data.storage.role)
    localStorage.setItem('classclick_active_context', JSON.stringify({
      companySlug: data.storage.slug,
      role: data.storage.role,
      mode: data.storage.mode,
    }))
  }, session)

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'cache-control': 'no-store',
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const json = (body) => route.fulfill({ status: 200, headers, body: JSON.stringify(body) })

    if (path === '/api/legal/status') return json({ requiresAcceptance: false, pending: [], documents: [] })
    if (path === '/api/admin/companies') return json([session.company])
    if (path.endsWith('/notifications/unread-count')) return json(0)
    if (path.endsWith('/notifications')) return json([])
    if (path.includes('/auth/webauthn/credentials')) return json([])
    if (path.endsWith('/me')) return json({ ...session.user, company: session.company })
    if (path.includes('/fitness/dashboard')) return json(payloads.fitnessDashboard)
    if (path.includes('/natatorios/dashboard')) return json(payloads.natatoriosDashboard)
    if (path.includes('/natatorios/summary')) return json(payloads.natatoriosSummary)
    return json({ items: [], data: [], total: 0, totalCount: 0, page: 1, pageSize: 20, totalPages: 0 })
  })
}

const fitnessDashboard = {
  totalMembers: 486,
  activeMembers: 452,
  activeMemberships: 431,
  suspendedMemberships: 9,
  pendingAssignmentMemberships: 4,
  activeModalities: 8,
  activePlans: 6,
  configuredSchedules: 42,
  occupiedSlots: 318,
  waitlistEntries: 17,
  pendingCancellationRequests: 3,
  includesFinancials: true,
  pendingCharges: 38,
  overdueCharges: 12,
  totalBilled: 12840000,
  totalCollected: 10960000,
  outstandingAmount: 1880000,
  totalOverdue: 640000,
  lateFeeAccumulated: 42000,
  lateFeesCollected: 31000,
  lateFeesPending: 11000,
  discountsApplied: 260000,
  pendingTransferProofs: 5,
  paymentsByMethod: [],
  generatedAtUtc: '2026-11-23T12:00:00Z',
  recentActivity: [],
}

const natatoriosDashboard = {
  companyId: 'company-natatorios-demo',
  companyName: 'Natatorio Demo',
  companySlug: 'natatorios-demo',
  createdAtUtc: '2026-01-15T12:00:00Z',
  adminCount: 3,
  usersByRole: { admin: 2, natatoriosinstructor: 6, student: 118 },
  modules: NATATORIOS_MODULES.map((code) => ({ code, isEnabled: true, isOperative: true })),
}

const natatoriosSummary = {
  poolsTotal: 3, poolsActive: 3, spacesTotal: 4, spacesActive: 4,
  activitiesTotal: 9, activitiesActive: 8, levelsTotal: 12, levelsActive: 12,
  instructorsTotal: 7, instructorsActive: 6, membersTotal: 312, membersActive: 287,
  familiesTotal: 96, familiesActive: 92, enrollmentsTotal: 264, enrollmentsActive: 248,
  plansTotal: 8, plansActive: 7, plansCombined: 2, contractsTotal: 251, contractsActive: 238,
  chargesPending: 42, chargesOverdue: 14, outstandingTotal: 2140000,
  paymentsApproved: 186, paymentsApprovedAmount: 9640000,
  memberDiscountsActive: 21, familyScalesActive: 18, creditAvailableTotal: 120000,
  debtMembers: 34, debtTotal: 780000, attendancePresent: 1240, attendanceAbsent: 138,
  recoveriesPending: 19, recoveriesApproved: 72, assessmentsPending: 11, assessmentsApproved: 64,
  trialsPending: 9, trialsConfirmed: 28, freeSwimActive: 4,
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })

async function capture({ vertical, slug, name, path, waitFor, out, viewport }) {
  const session = seed(buildCompany(vertical, slug, name))
  const page = await context.newPage()
  if (viewport) await page.setViewportSize(viewport)
  await installMocks(page, session, { fitnessDashboard, natatoriosDashboard, natatoriosSummary })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.getByText(waitFor, { exact: false }).first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(800)
  await page.screenshot({ path: out, fullPage: false })
  console.log('captured', out, 'errors:', errors)
  await page.close()
}

await capture({
  vertical: 'Fitness',
  slug: 'fitness-demo',
  name: 'Gimnasio Demo',
  path: '/fitness/fitness-demo/dashboard',
  waitFor: 'Total socios',
  out: 'public/landing/fitness-dashboard.png',
})
await capture({
  vertical: 'Natatorios',
  slug: 'natatorios-demo',
  name: 'Natatorio Demo',
  path: '/natatorios/natatorios-demo',
  waitFor: 'Socios activos',
  out: 'public/landing/natatorios-dashboard.png',
})
await capture({
  vertical: 'Fitness',
  slug: 'fitness-demo',
  name: 'Gimnasio Demo',
  path: '/fitness/fitness-demo/dashboard',
  waitFor: 'Total socios',
  out: 'public/landing/fitness-dashboard-mobile.png',
  viewport: { width: 390, height: 844 },
})
await capture({
  vertical: 'Natatorios',
  slug: 'natatorios-demo',
  name: 'Natatorio Demo',
  path: '/natatorios/natatorios-demo',
  waitFor: 'Socios activos',
  out: 'public/landing/natatorios-dashboard-mobile.png',
  viewport: { width: 390, height: 844 },
})

await browser.close()
