import type { Page } from '@playwright/test'

/** Endpoints que devuelven arrays planos en el frontend. */
const ARRAY_ENDPOINTS = [
  '/dashboard/alerts',
  '/dashboard/evolution/income',
  '/dashboard/evolution/students',
  '/dashboard/revenue-evolution',
  '/public-page/images',
  '/sponsors',
  '/webauthn/credentials',
  '/assessments/criteria',
  '/instructor/levels',
  '/free-swim/availability',
  '/trial-classes/availability',
  '/responsibles/lookup',
  '/charge-types',
  '/document-types',
  '/payment-methods',
  '/options',
  '/lookup',
  '/alerts',
]

function emptyMember() {
  return {
    id: 'member-1',
    firstName: 'Ana',
    lastName: 'Prueba',
    fullName: 'Ana Prueba',
    dni: '30111222',
    email: 'ana@example.test',
    phone: '1100000000',
    status: 'Active',
    isActive: true,
    joinedOn: '2026-01-01',
    activeEnrollmentsCount: 0,
    memberNumber: '1',
  }
}

/** Valores neutros que permiten renderizar dashboards y listados sin datos. */
function emptyObject() {
  return {
    items: [],
    data: [],
    segments: [],
    byType: [],
    byStatus: [],
    byDocumentType: [],
    byCourse: [],
    rows: [],
    results: [],
    modules: [],
    usersByRole: {},
    notifications: [],
    pending: [],
    alerts: [],
    recent: [],
    staff: [],
    history: [],
    invoices: [],
    devices: [],
    logs: [],
    credentials: [],
    authorizations: [],
    currentInvoice: null,
    occurrences: [],
    exceptions: [],
    pendingProofs: [],
    overdueInvoices: [],
    groups: [],
    activeMemberships: [],
    upcomingSchedules: [],
    attendanceHistory: [],
    recentNotifications: [],
    pendingDocuments: 0,
    expiredDocuments: 0,
    nextDueDate: null,
    hasNextPage: false,
    totalOccurrences: 0,
    totalConversations: 0,
    activeConversations: 0,
    supportRequestsOpen: 0,
    supportRequestsInProgress: 0,
    supportRequestsResolved: 0,
    totalTokens: 0,
    estimatedCost: 0,
    fullName: 'Ana Prueba',
    companyName: 'Institución Demo',
    name: 'Grupo Demo',
    children: [],
    colors: { primary: '#008CFF', secondary: '#00A8FF' },
    colorPreset: 'blue',
    company: {
      colorPreset: 'blue',
      visualStyle: 'classic',
      heroTextAlignment: 'center',
      logoSize: 96,
      contact: {},
      name: 'Institución Demo',
      slug: 'demo',
    },
    sponsors: [],
    news: [],
    sections: [],
    coverages: [],
    schedules: [],
    suspensions: [],
    cancellationRequests: [],
    changes: [],
    membership: {},
    membershipDetails: [],
    enrollments: [],
    member: emptyMember(),
    studentName: 'Ana Prueba',
    gallery: [],
    contacts: [],
    social: [],
    recentActivity: [],
    paymentsByMethod: [],
    evolution: [],
    upcoming: [],
    recentPayments: [],
    upcomingObligations: [],
    attendanceByDay: [],
    obligations: [],
    factors: [],
    severity: 'insufficient',
    hasData: false,
    certificates: [],
    metrics: [],
    documents: [],
    courses: [],
    kpis: {},
    summary: {},
    financial: {},
    attendance: {},
    occupancy: {},
    dataSummary: {},
    totals: {},
    includesFinancials: true,
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
    totalMembers: 0,
    total: 0,
    activeMembers: 0,
    adminCount: 0,
    // KPIs numéricos usados por los dashboards.
    activeStudents: 0,
    registeredStudents: 0,
    pendingStudents: 0,
    activeTeachers: 0,
    activeCourses: 0,
    activeClasses: 0,
    todayClassesCount: 0,
    todayAttendancesCount: 0,
    pendingPaymentReviews: 0,
    pendingMonthlyCharges: 0,
    overdueMonthlyCharges: 0,
    totalDebt: 0,
    totalCollectedThisMonth: 0,
    approvedPaymentsThisMonth: 0,
    rejectedPaymentsThisMonth: 0,
    newStudentsThisMonth: 0,
    pendingInquiries: 0,
    monthlyIncome: 0,
    collectionRate: 0,
    averageAttendance: 0,
    documentCompliance: 0,
    hasDocumentTypes: true,
    hasAttendanceSetup: true,
    previousStudents: 0,
    previousIncome: 0,
    activeEnrollments: 0,
    pendingEnrollments: 0,
    attendanceRate: 0,
    occupancyRate: 0,
    revenue: 0,
    collected: 0,
    overdue: 0,
    charges: 0,
    payments: 0,
    students: 0,
    members: [],
    families: 0,
    balances: 0,
    credits: 0,
    refunds: 0,
    totalPaid: 0,
    totalPending: 0,
    amount: 0,
    count: 0,
    currency: 'ARS',
    countryCode: 'AR',
  }
}

export interface MockOptions {
  company: ReturnType<typeof import('./session').buildCompany>
  user: Record<string, unknown>
}

/**
 * Simula la API para poder recorrer rutas autenticadas sin backend local.
 * No valida reglas de negocio: sólo entrega estructuras vacías seguras para
 * comprobar shell, navegación, tablas, formularios y modales en distintos viewports.
 */
export async function mockApi(page: Page, options: MockOptions) {
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const method = request.method()

    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'timing-allow-origin': '*',
      'cache-control': 'no-store',
    }

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers })
      return
    }

    const json = (body: unknown) =>
      route.fulfill({ status: 200, headers, body: JSON.stringify(body) })

    if (path === '/api/legal/status') {
      return json({ requiresAcceptance: false, pending: [], documents: [] })
    }

    if (path.startsWith('/api/public/') && !path.includes('/companies/')) {
      return json([])
    }

    if (path === '/api/admin/companies') {
      return json([options.company])
    }

    if (path === '/api/notifications/unread-count') {
      return json(0)
    }

    if (path.endsWith('/reviews/pending-summary')) {
      return json({ clothing: { count: 0 }, payments: { count: 0 } })
    }

    if (path === '/api/notifications' || path.endsWith('/notifications')) {
      return json([])
    }

    if (path.includes('/auth/webauthn/credentials')) {
      return json([])
    }

    if (path.endsWith('/me') || path.endsWith('/profile') || path.endsWith('/settings')) {
      return json({ ...emptyObject(), ...options.user, company: options.company })
    }

    if (ARRAY_ENDPOINTS.some((suffix) => path.includes(suffix))) {
      return json([])
    }

    // Un registro sintético para validar tablas adaptativas en móvil/escritorio.
    if (path.endsWith('/natatorios/members')) {
      return json({
        ...emptyObject(),
        items: [{
          id: 'member-1', firstName: 'Ana', lastName: 'Prueba', fullName: 'Ana Prueba',
          dni: '30111222', email: 'ana@example.test', phone: '1100000000',
          status: 'Active', activeEnrollmentsCount: 1, joinedOn: '2026-01-10',
          familyGroupName: null, photoUrl: null,
        }],
        totalCount: 1, totalMembers: 1, activeMembers: 1, totalPages: 1,
      })
    }

    if (path.endsWith('/fitness/members')) {
      return json({
        ...emptyObject(),
        items: [{
          id: 'fmember-1', username: 'ana', firstName: 'Ana', lastName: 'Prueba',
          fullName: 'Ana Prueba', memberNumber: '1',
          email: 'ana@example.test', dni: '30111222', phone: '1100000000',
          isActive: true, joinedOn: '2026-01-10', planName: 'Plan mensual',
          activeMembershipsCount: 1, pendingCoveragesCount: 0,
          activeCoveragesSummary: 'Plan mensual',
        }],
        totalCount: 1, totalPages: 1,
      })
    }

    if (method !== 'GET') {
      return json({ ok: true, id: 'e2e-id' })
    }

    // Los listados de este frontend consumen arrays planos; los dashboards,
    // resúmenes y configuraciones consumen objetos. Se elige según la ruta.
    const objectEndpoint =
      path.includes('/dashboard') ||
      path.includes('/general-state') ||
      path.includes('/summary') ||
      path.includes('/staff-attendance') ||
      path.includes('/access/logs') ||
      path.includes('/access/students') ||
      path.includes('/api/public/companies/') ||
      path.includes('/fitness/attendance/members/') ||
      /\/natatorios\/members\/[^/]+\//.test(path) ||
      path.includes('/fitness/payments') ||
      path.includes('/fitness/charges') ||
      path.endsWith('/student/home') ||
      /\/fitness\/[^/]+\/student$/.test(path) ||
      path.includes('/student/credential') ||
      path.includes('/student-files/documents') ||
      path.includes('/billing/paged') ||
      path.includes('/group-admin/') ||
      path.includes('/superadmin/assistant/') ||
      path.includes('/superadmin/billing') ||
      path.includes('/assistant/') ||
      (/\/natatorios\//.test(path) && /(members|member-lookup|families|enrollments|pools|activities|levels|instructors|schedules|calendar|attendance|access|credentials|recoveries|assessments|trial-classes|free-swim|plans|contracts|billing|payments|payment-submissions|discounts|balances|debt|finance|reports|audit|permissions|company|settings|dashboard)(\/|$)/.test(path)) ||
      path.endsWith('/settings') ||
      path.endsWith('/config') ||
      path.includes('/institution-settings') ||
      path.endsWith('/billing') ||
      path.endsWith('/profile') ||
      /(^|\/)(c1|fm1|n1|member-1|fmember-1|[0-9a-f]{8,}|\d+)$/i.test(path)

    return json(objectEndpoint ? emptyObject() : [])
  })
}

/** Recolecta errores de página y consola para distinguir fallos reales de datos simulados. */
export function collectErrors(page: Page) {
  const pageErrors: string[] = []
  const consoleErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  return { pageErrors, consoleErrors }
}
