import { expect, test, type Page, type Route } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession } from './support/session'
import { scanContrastDetailed } from './support/contrast'

/**
 * Verifica que TODAS las KPI del Dashboard Educativa abran su detalle real
 * (DashboardDetailModal / modales de indumentaria) contra el endpoint correcto
 * y con columnas/datos. Evidencia en test-results/20261217-dashboard-kpis-detalle/.
 */

const SLUG = 'educativa-e2e'
const OUT = path.resolve('test-results/20261217-dashboard-kpis-detalle')
const allRequests: string[] = []

const overview = {
  dashboard: {
    activeStudents: 42,
    studentsWithoutEnrollment: 3,
    newEnrollments: 5,
    revenue: 125000,
    debt: 48000,
    overdueInstallments: 4,
    pendingReviewPayments: 2,
    pendingCertificates: 1,
    totalCommissions: 6,
    activeCommissions: 4,
    activeTrainings: 3,
    activeDocentes: 5,
    graduates: 2,
    classesInPeriod: 12,
    occupiedSlots: 30,
    capacitySlots: 40,
    occupancyPercent: 75,
    hasAttendanceSetup: true,
  },
  generalState: {
    score: 82,
    estado: 'Buen estado',
    severity: 'ok',
    hasData: true,
    description: ['Académico 90%', 'Financiero 80%'],
    factors: [
      { name: 'Asistencia', hasData: true, value: 90, weight: 30, effectiveWeight: 30, contribution: 27, status: 'ok' },
      { name: 'Cobranza', hasData: true, value: 80, weight: 30, effectiveWeight: 30, contribution: 24, status: 'warning' },
    ],
    penalties: [
      { type: 'overdueCharges', description: '4 cuotas vencidas', count: 4, points: 5, maxPoints: 10 },
      { type: 'pendingReviews', description: '2 pagos en revisión', count: 2, points: 2, maxPoints: 5 },
    ],
  },
  cuotasSummary: { total: 20, pending: 6, overdue: 4, paid: 9, cancelled: 1, pendingAmount: 30000, overdueAmount: 18000, paidAmount: 90000, cancelledAmount: 1000 },
  revenueEvolution: [
    { period: '2026-11', value: 50000 },
    { period: '2026-12', value: 75000 },
  ],
  attendanceSummary: { totalAlumnos: 10, presentes: 7, ausentes: 1, tardes: 1, justificados: 1, sinRegistrar: 2 },
  certificatesSummary: { total: 3, byStatus: [{ status: 'Emitido', count: 2 }, { status: 'Solicitado', count: 1 }] },
  upcoming: { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 },
}

const pageOf = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 })

const DETAILS: Record<string, unknown[]> = {
  '/dashboard/detail/students-without-enrollment': [
    { userId: 'u1', studentName: 'Ana Sin Curso', email: 'ana.sincurso@test.local', dni: '30111222', phone: '1100000001', registeredAtUtc: '2026-12-01T12:00:00Z' },
  ],
  '/dashboard/detail/students': [
    { userId: 'u2', studentName: 'Bruno Activo', email: 'bruno@test.local', dni: '30222333', trainingName: 'Secundaria Básica', commissionName: '4° Año A', enrolledAtUtc: '2026-03-01T12:00:00Z', academicSituation: 'Activa' },
  ],
  '/dashboard/detail/enrollments': [
    { id: 'e1', studentName: 'Carla Inscripción', email: 'carla@test.local', trainingName: 'Secundaria Básica', commissionName: '4° Año A', enrolledAtUtc: '2026-12-05T12:00:00Z', status: 'Active' },
  ],
  '/dashboard/detail/obligations': [
    { id: 'o1', studentName: 'Diego Deuda', trainingName: 'Secundaria Básica', commissionName: '4° Año A', description: 'Cuota 3', periodLabel: '2026-11', dueDateUtc: '2026-11-10T12:00:00Z', amount: 10000, moraAmount: 500, totalToPay: 10500, currency: 'ARS', status: 'Overdue' },
  ],
  '/dashboard/detail/occupancy': [
    { trainingName: 'Secundaria Básica', commissionName: '4° Año A', hasLimit: true, capacity: 30, occupied: 28, available: 2, percentage: 93, situation: 'Casi completa' },
  ],
  '/dashboard/detail/trainings': [
    { trainingId: 't1', trainingName: 'Secundaria Básica', trainingTypeName: 'Secundaria', categoryName: 'Escuela', isActive: true, activeCommissions: 2, activeStudents: 20, createdAtUtc: '2026-01-10T00:00:00Z' },
  ],
  '/dashboard/detail/commissions': [
    { commissionId: 'c1', trainingName: 'Secundaria Básica', commissionName: '4° Año A', siteName: 'Sede Centro', startDate: '2026-03-01', endDate: '2026-12-20', capacity: 30, occupied: 28, docenteName: 'Laura Fernández', isActive: true },
  ],
  '/dashboard/detail/docentes': [
    { userId: 'd1', fullName: 'Laura Fernández', email: 'laura@test.local', commissionCount: 2, studentCount: 20 },
  ],
  '/dashboard/detail/classes': [
    { trainingName: 'Secundaria Básica', commissionName: '4° Año A', dayLabel: 'Lunes', timeLabel: '18:00–19:30', occurrences: 8 },
  ],
  '/dashboard/detail/graduates': [
    { enrollmentId: 'en1', userId: 'u9', studentName: 'Egresado Test', email: 'egresado@test.local', dni: '30999888', trainingName: 'Secundaria Básica', commissionName: '5° Año A', completedAtUtc: '2026-12-10T00:00:00Z' },
  ],
  '/financial/payments': [
    { id: 'p1', studentName: 'Elena Pago', trainingName: 'Secundaria Básica', commissionName: '4° Año A', obligationDescription: 'Cuota 3', paymentMethod: 'Transfer', createdAtUtc: '2026-12-10T12:00:00Z', totalAmount: 125000, currency: 'ARS', status: 'InReview', hasReceipt: false, latestProofUrl: 'https://example.test/proof.png' },
  ],
  '/certificates/requests': [
    { id: 'cert1', studentName: 'Florencia Cert', studentEmail: 'flor@test.local', trainingName: 'Secundaria Básica', commissionName: '4° Año A', certificateTypeName: 'Certificado de estudios', priceFrozen: 5000, status: 'Emitido', createdAtUtc: '2026-12-09T12:00:00Z' },
  ],
  '/attendance/report': [
    { trainingName: 'Secundaria Básica', commissionName: '4° Año A', dayLabel: 'Lunes', timeLabel: '18:00–19:30', date: '2026-12-01', totalAlumnos: 10, presentes: 7, ausentes: 1, tardes: 1, justificados: 1, sinRegistrar: 2 },
  ],
}

const clothingSummary = { income: 120000, refunds: 5000, net: 115000 }
const clothingDetail = {
  items: [
    { kind: 'income', paymentId: 'cp1', orderId: 'co1', orderNumber: '1001', companyName: 'Instituto', studentOrBuyer: 'Gabriela Compra', studentDni: '30888777', movementDateUtc: '2026-12-10T12:00:00Z', productName: 'Buzo', paymentConcept: 'Full', paymentMethod: 'Transfer', amount: 120000, currency: 'ARS', paymentStatus: 'Approved', refundState: 'None', refundedAmount: 0, net: 120000 },
  ],
  total: 1,
  page: 1,
  pageSize: 25,
}
const clothingOrders = {
  enabled: true,
  counts: { newOrders: 2, inReview: 1, inPreparation: 1 },
  orders: [
    { orderId: 'co1', orderNumber: '1001', buyerName: 'Gabriela Compra', fullTotal: 10000, paid: 5000, balance: 5000, status: 'Pending', paymentStatus: 'DepositPending', deliveryStatus: 'NotStarted', hasPendingPaymentProof: false },
  ],
}

const filters = {
  formations: [{ value: 't1', label: 'Secundaria Básica' }],
  commissions: [{ value: 'c1', trainingId: 't1', label: '4° Año A' }],
  obligationTypes: [],
  obligationStatuses: [],
  paymentStatuses: [],
  paymentMethods: [{ value: 'Transfer', label: 'Transferencia' }],
  periods: [],
}

async function installDashboardMock(page: Page, requests: string[]) {
  await page.route('**/api/educativa/**/dashboard/overview**', (route: Route) => {
    { const u = route.request().url(); requests.push(u); allRequests.push(u) }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(overview) })
  })
  await page.route('**/api/educativa/**/financial/filters**', (route: Route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(filters) }),
  )
  await page.route('**/api/admin/**/clothing/financial/summary**', (route: Route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(clothingSummary) }),
  )
  await page.route('**/api/admin/**/clothing/financial/detail**', (route: Route) => {
    { const u = route.request().url(); requests.push(u); allRequests.push(u) }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(clothingDetail) })
  })
  await page.route('**/api/admin/**/clothing/orders/dashboard**', (route: Route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(clothingOrders) }),
  )
  await page.route('**/api/educativa/**/dashboard/detail/**', (route: Route) => {
    const url = new URL(route.request().url())
    { const u = url.toString(); requests.push(u); allRequests.push(u) }
    const pathname = url.pathname.replace(`/api/educativa/${SLUG}`, '')
    const key = Object.keys(DETAILS).find((k) => pathname === k)
    const body = key ? pageOf(DETAILS[key]) : pageOf([])
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  await page.route('**/api/educativa/**/financial/payments**', (route: Route) => {
    { const u = route.request().url(); requests.push(u); allRequests.push(u) }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(DETAILS['/financial/payments'])) })
  })
  await page.route('**/api/educativa/**/certificates/requests**', (route: Route) => {
    { const u = route.request().url(); requests.push(u); allRequests.push(u) }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(DETAILS['/certificates/requests'])) })
  })
  await page.route('**/api/educativa/**/attendance/report**', (route: Route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/export')) {
      return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: 'export' })
    }
    { const u = url.toString(); requests.push(u); allRequests.push(u) }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(DETAILS['/attendance/report'])) })
  })
}

async function setup(page: Page, requests: string[]) {
  allRequests.length = 0
  const session = await seedSession(page, { role: 'admin', vertical: 'Educativa', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })
  await installDashboardMock(page, requests)
  await page.goto(`/educativa/${SLUG}`, { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
  await expect(page.getByRole('heading', { name: 'Resumen ejecutivo' })).toBeVisible()
}

async function closeDialog(page: Page) {
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Cerrar' }).first().click()
  await expect(dlg).toBeHidden()
}

test.describe('Dashboard Educativa — KPIs abren detalle real', () => {
  test.setTimeout(180_000)

  test('cada KPI abre su modal con endpoint, columnas y datos', async ({ page }) => {
    const requests: string[] = []
    const errors = collectErrors(page)
    await setup(page, requests)
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true })

    const resumen = page.locator('section', { has: page.getByRole('heading', { name: 'Resumen ejecutivo' }) })
    const operacion = page.locator('section', { has: page.getByRole('heading', { name: 'Operación académica' }) })

    async function checkKpi(scope: ReturnType<Page['locator']>, label: string, opts: {
      title: string
      endpoint: string
      columns: string[]
      rowText: string
      extraQuery?: string[]
    }) {
      requests.length = 0
      await scope.getByText(label, { exact: true }).first().click()
      const dlg = page.getByRole('dialog')
      await expect(dlg).toBeVisible()
      await expect(dlg.getByText(opts.title, { exact: true }).first()).toBeVisible()
      await expect.poll(() => allRequests.some((u) => u.includes(opts.endpoint))).toBe(true)
      if (opts.extraQuery) {
        for (const q of opts.extraQuery) {
          await expect.poll(() => allRequests.some((u) => u.includes(opts.endpoint) && u.includes(q))).toBe(true)
        }
      }
      for (const col of opts.columns) {
        await expect(dlg.getByRole('columnheader', { name: col })).toBeVisible()
      }
      await expect(dlg.getByText(opts.rowText).first()).toBeVisible()
      await closeDialog(page)
    }

    // Resumen ejecutivo (7 KPIs)
    await checkKpi(resumen, 'Alumnos activos', {
      title: 'Alumnos activos', endpoint: '/dashboard/detail/students', extraQuery: ['fromUtc=', 'toUtc='],
      columns: ['Alumno', 'Formación', 'Comisión', 'Inscripción', 'Estado'], rowText: 'Bruno Activo',
    })
    await checkKpi(resumen, 'Alumnos sin inscripción', {
      title: 'Alumnos sin inscripción', endpoint: '/dashboard/detail/students-without-enrollment', extraQuery: ['fromUtc=', 'toUtc='],
      columns: ['Alumno', 'DNI', 'Teléfono', 'Alta'], rowText: 'Ana Sin Curso',
    })
    await checkKpi(resumen, 'Inscripciones', {
      title: 'Inscripciones del período', endpoint: '/dashboard/detail/enrollments', extraQuery: ['fromUtc=', 'toUtc='],
      columns: ['Alumno', 'Formación', 'Comisión', 'Fecha de inscripción', 'Estado'], rowText: 'Carla Inscripción',
    })
    await checkKpi(resumen, 'Recaudación', {
      title: 'Recaudación del período', endpoint: '/financial/payments', extraQuery: ['status=Approved', 'fromUtc=', 'toUtc='],
      columns: ['Alumno', 'Comisión', 'Concepto', 'Medio', 'Fecha', 'Importe', 'Moneda', 'Estado', 'Comprobante'], rowText: 'Elena Pago',
    })
    await checkKpi(resumen, 'Deuda pendiente', {
      title: 'Deuda pendiente', endpoint: '/dashboard/detail/obligations', extraQuery: ['status=Unpaid'],
      columns: ['Alumno', 'Comisión', 'Tipo', 'Concepto', 'Período', 'Vencimiento', 'Capital', 'Mora', 'Total', 'Moneda', 'Saldo', 'Estado'], rowText: 'Diego Deuda',
    })
    await checkKpi(resumen, 'Cuotas vencidas', {
      title: 'Cuotas vencidas', endpoint: '/dashboard/detail/obligations', extraQuery: ['status=Overdue'],
      columns: ['Alumno', 'Comisión', 'Tipo', 'Concepto', 'Período', 'Vencimiento', 'Capital', 'Mora', 'Total', 'Moneda', 'Saldo', 'Estado'], rowText: 'Diego Deuda',
    })
    await checkKpi(resumen, 'Ocupación', {
      title: 'Ocupación por comisión', endpoint: '/dashboard/detail/occupancy',
      columns: ['Formación', 'Comisión', 'Cupo', 'Ocupados', 'Disponibles', '%', 'Situación'], rowText: 'Casi completa',
    })

    // Operación académica (6 KPIs)
    await checkKpi(operacion, 'Formaciones activas', {
      title: 'Formaciones activas', endpoint: '/dashboard/detail/trainings',
      columns: ['Formación', 'Tipo', 'Categoría', 'Comisiones activas', 'Alumnos activos', 'Creada'], rowText: 'Secundaria Básica',
    })
    await checkKpi(operacion, 'Comisiones activas', {
      title: 'Comisiones activas', endpoint: '/dashboard/detail/commissions',
      columns: ['Formación', 'Comisión', 'Sede', 'Docente', 'Inicio', 'Fin', 'Cupo', 'Inscriptos', 'Estado'], rowText: '4° Año A',
    })
    await checkKpi(operacion, 'Docentes', {
      title: 'Docentes', endpoint: '/dashboard/detail/docentes',
      columns: ['Nombre', 'Email', 'Comisiones', 'Alumnos'], rowText: 'Laura Fernández',
    })
    await checkKpi(operacion, 'Clases del período', {
      title: 'Clases del período', endpoint: '/dashboard/detail/classes', extraQuery: ['fromUtc=', 'toUtc='],
      columns: ['Formación', 'Comisión', 'Día', 'Horario', 'Cantidad'], rowText: '18:00–19:30',
    })
    await checkKpi(operacion, 'Graduados', {
      title: 'Graduados', endpoint: '/dashboard/detail/graduates',
      columns: ['Alumno', 'Email', 'DNI', 'Formación', 'Comisión', 'Fecha'], rowText: 'Egresado Test',
    })
    await checkKpi(operacion, 'Pagos en revisión', {
      title: 'Pagos en revisión', endpoint: '/financial/payments', extraQuery: ['status=InReview'],
      columns: ['Alumno', 'Comisión', 'Concepto', 'Medio', 'Fecha', 'Importe', 'Moneda', 'Estado', 'Comprobante'], rowText: 'Elena Pago',
    })

    // Acceso secundario al módulo desde el modal (sin romper la KPI)
    requests.length = 0
    await operacion.getByText('Formaciones activas', { exact: true }).first().click()
    await expect(page.getByRole('dialog').getByRole('link', { name: /Ir a Formaciones/ })).toBeVisible()
    await closeDialog(page)

    // Estado General: score ring + indicadores + acciones internas
    requests.length = 0
    await page.getByRole('button', { name: 'Ver detalle del Estado General de la Institución' }).click()
    const gs = page.getByRole('dialog')
    await expect(gs.getByText('Estado General de la Institución').first()).toBeVisible()
    await gs.getByRole('button', { name: 'Ver cuotas vencidas' }).click()
    await expect.poll(() => allRequests.some((u) => u.includes('/dashboard/detail/obligations') && u.includes('status=Overdue'))).toBe(true)
    await expect(gs.getByText('Cuotas vencidas').first()).toBeVisible()
    await closeDialog(page)

    await page.getByRole('button', { name: 'Ver detalle de Académico' }).click()
    await expect.poll(() => allRequests.some((u) => u.includes('/attendance/report'))).toBe(true)
    await expect(page.getByRole('dialog').getByText('Asistencias del período').first()).toBeVisible()
    await closeDialog(page)

    await page.getByRole('button', { name: 'Ver detalle de Financiero' }).click()
    await expect(page.getByRole('dialog').getByText('Cuotas', { exact: true }).first()).toBeVisible()
    await closeDialog(page)

    await page.getByRole('button', { name: 'Ver detalle de Operativo' }).click()
    await expect(page.getByRole('dialog').getByText('Ocupación por comisión').first()).toBeVisible()
    await closeDialog(page)

    // Cuotas por estado: segmento
    requests.length = 0
    await page.getByRole('button', { name: /^Pagadas/ }).click()
    await expect.poll(() => allRequests.some((u) => u.includes('/dashboard/detail/obligations') && u.includes('status=Paid'))).toBe(true)
    await expect(page.getByRole('dialog').getByText('Cuotas · Pagadas').first()).toBeVisible()
    await closeDialog(page)

    // Evolución de ingresos: card completa + punto del gráfico
    requests.length = 0
    await page.getByRole('heading', { name: /Evolución de ingresos/ }).click()
    await expect.poll(() => allRequests.some((u) => u.includes('/financial/payments') && u.includes('status=Approved'))).toBe(true)
    await expect(page.getByRole('dialog').getByText('Recaudación del período').first()).toBeVisible()
    await closeDialog(page)
    const dot = page.locator('.recharts-area-dot').first()
    if (await dot.count()) {
      requests.length = 0
      await dot.click({ force: true })
      await expect(page.getByRole('dialog').getByText(/Recaudación · 2026-/).first()).toBeVisible()
      await expect.poll(() => allRequests.some((u) => u.includes('/financial/payments') && u.includes('status=Approved'))).toBe(true)
      await closeDialog(page)
    }

    // Resumen financiero: filas
    const rows: Array<{ name: RegExp; endpoint: string; query?: string; title: string }> = [
      { name: /cuotas vencidas/, endpoint: '/dashboard/detail/obligations', query: 'status=Overdue', title: 'Cuotas vencidas' },
      { name: /cuotas pendientes/, endpoint: '/dashboard/detail/obligations', query: 'status=Unpaid', title: 'Deuda pendiente' },
      { name: /^Recaudación del período/, endpoint: '/financial/payments', query: 'status=Approved', title: 'Recaudación del período' },
      { name: /pagos en revisión/, endpoint: '/financial/payments', query: 'status=InReview', title: 'Pagos en revisión' },
    ]
    for (const r of rows) {
      requests.length = 0
      await page.getByRole('button', { name: r.name }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(page.getByRole('dialog').getByText(r.title).first()).toBeVisible()
      await expect.poll(() => allRequests.some((u) => u.includes(r.endpoint) && (!r.query || u.includes(r.query)))).toBe(true)
      await closeDialog(page)
    }

    // Asistencia, Ocupación y Certificaciones: segmentos
    requests.length = 0
    await page.getByRole('button', { name: /^Presentes/ }).click()
    await expect(page.getByRole('dialog').getByText('Asistencias del período · Presentes').first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes('/attendance/report') && u.includes('status=Presente'))).toBe(true)
    await closeDialog(page)

    requests.length = 0
    await page.getByRole('button', { name: /^Ocupados/ }).click()
    await expect(page.getByRole('dialog').getByText('Ocupación por comisión').first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes('/dashboard/detail/occupancy'))).toBe(true)
    await closeDialog(page)

    requests.length = 0
    await page.getByRole('button', { name: /^Emitido/ }).click()
    await expect(page.getByRole('dialog').getByText('Certificaciones · Emitido').first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes('/certificates/requests') && u.includes('status=Emitido'))).toBe(true)
    await closeDialog(page)

    // Indumentaria financiera: cajas numéricas abren modal con tab correspondiente
    requests.length = 0
    await page.getByRole('button', { name: 'Ver detalle de ingresos', exact: true }).click()
    await expect(page.getByRole('dialog').getByText('Financiero de Indumentaria').first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes('/clothing/financial/detail') && u.includes('kind=income'))).toBe(true)
    await closeDialog(page)

    requests.length = 0
    await page.getByRole('button', { name: 'Ver detalle de reembolsos', exact: true }).click()
    await expect(page.getByRole('dialog').getByText('Financiero de Indumentaria').first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes('/clothing/financial/detail') && u.includes('kind=refunds'))).toBe(true)
    await closeDialog(page)

    // Pedidos de indumentaria: chips numéricos navegan al módulo con filtro
    await page.getByRole('link', { name: /Ver pedidos: En revisión/ }).click()
    await expect(page).toHaveURL(/\/educativa\/educativa-e2e\/clothing\/orders\?view=review/)
    await expect(page.getByRole('heading', { name: 'Pedidos de la tienda' })).toBeVisible()

    expect(errors.pageErrors).toEqual([])
    expect(errors.consoleErrors).toEqual([])
  })

  test('visual: dashboard y modal en claro/oscuro y 1440/768/390, 0 overflow/consola/contraste', async ({ browser }) => {
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true })
    const report: Array<Record<string, unknown>> = []
    const viewports = [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '768x1024', width: 768, height: 1024 },
      { name: '390x844', width: 390, height: 844 },
    ]
    for (const theme of ['light', 'dark'] as const) {
      for (const vp of viewports) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme })
        const page = await context.newPage()
        await page.addInitScript((t) => { try { localStorage.setItem('themePreference', t) } catch { /* */ } }, theme)
        const requests: string[] = []
        const errors = collectErrors(page)
        await setup(page, requests)
        const overflowDash = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        const contrastDash = await scanContrastDetailed(page)
        await page.screenshot({ path: path.join(OUT, 'shots', `dashboard-${theme}-${vp.name}.png`), fullPage: true })

        // Abrir modal de "Alumnos sin inscripción" y verificar contraste/overflow con modal
        const resumen = page.locator('section', { has: page.getByRole('heading', { name: 'Resumen ejecutivo' }) })
        await resumen.getByText('Alumnos sin inscripción', { exact: true }).first().click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await expect(page.getByRole('dialog').getByText('Ana Sin Curso').first()).toBeVisible()
        const overflowModal = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        const contrastModal = await scanContrastDetailed(page)
        await page.screenshot({ path: path.join(OUT, 'shots', `modal-sin-inscripcion-${theme}-${vp.name}.png`), fullPage: false })

        report.push({
          theme, viewport: vp.name,
          overflowDashboard: overflowDash,
          overflowModal,
          contrastDashboard: contrastDash.length,
          contrastModal: contrastModal.length,
          contrastModalSamples: contrastModal.slice(0, 5),
          consoleErrors: errors.consoleErrors.length + errors.pageErrors.length,
        })
        await context.close()
      }
    }
    fs.writeFileSync(path.join(OUT, 'visual-report.json'), JSON.stringify(report, null, 2))
    console.log('[dashboard-kpis] visual', JSON.stringify(report.map((r) => ({ t: r.theme, v: r.viewport, ov: r.overflowDashboard, ovm: r.overflowModal, c: r.contrastDashboard, cm: r.contrastModal, err: r.consoleErrors }))))
    expect(report.every((r) => (r.overflowDashboard as number) <= 2 && (r.overflowModal as number) <= 2)).toBe(true)
    expect(report.every((r) => r.consoleErrors === 0)).toBe(true)
    expect(report.every((r) => r.contrastDashboard === 0 && r.contrastModal === 0)).toBe(true)
  })
})
