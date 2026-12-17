import { expect, test, type Page, type Route } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession } from './support/session'

/**
 * Verificación en vivo contra el deployment de preview (rama fix/educativa-ui-homologacion).
 * Usa mock API fiel para no depender del backend. Evidencia en test-results/20261217-dashboard-kpis-detalle/live/.
 */

const LIVE = process.env.LIVE_URL || 'https://fix-educativa-ui-homologacio.classclick-frontend.pages.dev'
const SLUG = 'educativa-e2e'
const OUT = path.resolve('test-results/20261217-dashboard-kpis-detalle/live')

test.use({ serviceWorkers: 'block' })

const overview = {
  dashboard: { activeStudents: 42, studentsWithoutEnrollment: 3, newEnrollments: 5, revenue: 125000, debt: 48000, overdueInstallments: 4, pendingReviewPayments: 2, pendingCertificates: 1, totalCommissions: 6, activeCommissions: 4, activeTrainings: 3, activeDocentes: 5, graduates: 2, classesInPeriod: 12, occupiedSlots: 30, capacitySlots: 40, occupancyPercent: 75, hasAttendanceSetup: true },
  generalState: { score: 82, estado: 'Buen estado', severity: 'ok', hasData: true, description: ['Académico 90%'], factors: [{ name: 'Asistencia', hasData: true, value: 90, weight: 30, effectiveWeight: 30, contribution: 27, status: 'ok' }], penalties: [{ type: 'overdueCharges', description: '4 cuotas vencidas', count: 4, points: 5, maxPoints: 10 }] },
  cuotasSummary: { total: 20, pending: 6, overdue: 4, paid: 9, cancelled: 1, pendingAmount: 30000, overdueAmount: 18000, paidAmount: 90000, cancelledAmount: 1000 },
  revenueEvolution: [{ period: '2026-11', value: 50000 }, { period: '2026-12', value: 75000 }],
  attendanceSummary: { totalAlumnos: 10, presentes: 7, ausentes: 1, tardes: 1, justificados: 1, sinRegistrar: 2 },
  certificatesSummary: { total: 3, byStatus: [{ status: 'Emitido', count: 2 }, { status: 'Solicitado', count: 1 }] },
  upcoming: { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 },
}
const pageOf = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 })
const rows: Record<string, unknown[]> = {
  '/dashboard/detail/students-without-enrollment': [{ userId: 'u1', studentName: 'Ana Sin Curso', email: 'ana@test.local', dni: '30111222', phone: '1100000001', registeredAtUtc: '2026-12-01T12:00:00Z' }],
  '/dashboard/detail/students': [{ studentName: 'Bruno Activo', email: 'bruno@test.local', trainingName: 'Secundaria', commissionName: '4° A', enrolledAtUtc: '2026-03-01T12:00:00Z', academicSituation: 'Activa' }],
  '/dashboard/detail/enrollments': [{ studentName: 'Carla Insc', email: 'carla@test.local', trainingName: 'Secundaria', commissionName: '4° A', enrolledAtUtc: '2026-12-05T12:00:00Z', status: 'Active' }],
  '/dashboard/detail/obligations': [{ studentName: 'Diego Deuda', trainingName: 'Secundaria', commissionName: '4° A', description: 'Cuota 3', periodLabel: '2026-11', dueDateUtc: '2026-11-10T12:00:00Z', amount: 10000, moraAmount: 500, totalToPay: 10500, currency: 'ARS', status: 'Overdue' }],
  '/dashboard/detail/occupancy': [{ trainingName: 'Secundaria', commissionName: '4° A', hasLimit: true, capacity: 30, occupied: 28, available: 2, percentage: 93, situation: 'Casi completa' }],
  '/dashboard/detail/trainings': [{ trainingName: 'Secundaria', trainingTypeName: 'Secundaria', categoryName: 'Escuela', activeCommissions: 2, activeStudents: 20, createdAtUtc: '2026-01-10T00:00:00Z' }],
  '/dashboard/detail/commissions': [{ commissionId: 'c1', trainingName: 'Secundaria', commissionName: '4° Año A', siteName: 'Sede Centro', startDate: '2026-03-01', endDate: '2026-12-20', capacity: 30, occupied: 28, docenteName: 'Laura Fernández', isActive: true }],
  '/dashboard/detail/docentes': [{ fullName: 'Laura Fernández', email: 'laura@test.local', commissionCount: 2, studentCount: 20 }],
  '/dashboard/detail/classes': [{ trainingName: 'Secundaria', commissionName: '4° Año A', dayLabel: 'Lunes', timeLabel: '18:00–19:30', occurrences: 8 }],
  '/dashboard/detail/graduates': [{ studentName: 'Egresado Test', email: 'eg@test.local', dni: '30999888', trainingName: 'Secundaria', commissionName: '5° A', completedAtUtc: '2026-12-10T00:00:00Z' }],
  '/financial/payments': [{ studentName: 'Elena Pago', trainingName: 'Secundaria', commissionName: '4° A', obligationDescription: 'Cuota 3', paymentMethod: 'Transfer', createdAtUtc: '2026-12-10T12:00:00Z', totalAmount: 125000, currency: 'ARS', status: 'InReview', hasReceipt: false, latestProofUrl: 'https://x/proof.png' }],
  '/certificates/requests': [{ studentName: 'Flor Cert', studentEmail: 'flor@test.local', trainingName: 'Secundaria', commissionName: '4° A', certificateTypeName: 'Certificado', priceFrozen: 5000, status: 'Emitido', createdAtUtc: '2026-12-09T12:00:00Z' }],
  '/attendance/report': [{ trainingName: 'Secundaria', commissionName: '4° A', dayLabel: 'Lunes', timeLabel: '18:00–19:30', date: '2026-12-01', totalAlumnos: 10, presentes: 7, ausentes: 1, tardes: 1, justificados: 1, sinRegistrar: 2 }],
}
const filters = { formations: [{ value: 't1', label: 'Secundaria' }], commissions: [{ value: 'c1', trainingId: 't1', label: '4° A' }], obligationTypes: [], obligationStatuses: [], paymentStatuses: [], paymentMethods: [], periods: [] }

async function installMock(page: Page, allRequests: string[]) {
  await page.route('**/api/educativa/**/dashboard/overview**', (r: Route) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(overview) }))
  await page.route('**/api/educativa/**/financial/filters**', (r: Route) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(filters) }))
  await page.route('**/api/admin/**/clothing/financial/summary**', (r: Route) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ income: 120000, refunds: 5000, net: 115000 }) }))
  await page.route('**/api/admin/**/clothing/financial/detail**', (r: Route) => { allRequests.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf([{ paymentId: 'cp1', orderNumber: '1001', studentOrBuyer: 'Gabriela', movementDateUtc: '2026-12-10T12:00:00Z', productName: 'Buzo', paymentConcept: 'Full', paymentMethod: 'Transfer', amount: 120000, currency: 'ARS', paymentStatus: 'Approved', refundState: 'None', net: 120000 }])) }) })
  await page.route('**/api/admin/**/clothing/orders/dashboard**', (r: Route) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: true, counts: { newOrders: 2, inReview: 1, inPreparation: 1 }, orders: [{ orderId: 'o1', orderNumber: '1001', buyerName: 'Gabriela', fullTotal: 10000, paid: 5000, balance: 5000, status: 'Pending', paymentStatus: 'DepositPending', deliveryStatus: 'NotStarted', hasPendingPaymentProof: false }] }) }))
  await page.route('**/api/educativa/**/dashboard/detail/**', (r: Route) => { const u = new URL(r.request().url()); allRequests.push(u.toString()); const key = Object.keys(rows).find((k) => u.pathname.endsWith(k)); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(key ? rows[key] : [])) }) })
  await page.route('**/api/educativa/**/financial/payments**', (r: Route) => { allRequests.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(rows['/financial/payments'])) }) })
  await page.route('**/api/educativa/**/certificates/requests**', (r: Route) => { allRequests.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(rows['/certificates/requests'])) }) })
  await page.route('**/api/educativa/**/attendance/report**', (r: Route) => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/export')) return r.fulfill({ status: 200, body: 'x' }); allRequests.push(u.toString()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pageOf(rows['/attendance/report'])) }) })
}

async function setup(page: Page, allRequests: string[], theme: 'light' | 'dark' = 'light') {
  await page.addInitScript((t) => { try { localStorage.setItem('themePreference', t) } catch { /* */ } }, theme)
  const session = await seedSession(page, { role: 'admin', vertical: 'Educativa', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })
  await installMock(page, allRequests)
  await page.goto(`${LIVE}/educativa/${SLUG}`, { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {})
  await expect(page.getByRole('heading', { name: 'Resumen ejecutivo' })).toBeVisible({ timeout: 20000 })
}

test('live: dashboard renderiza todos los gráficos y KPIs abren detalle', async ({ page }) => {
  test.setTimeout(180_000)
  fs.mkdirSync(OUT, { recursive: true })
  const allRequests: string[] = []
  const errors = collectErrors(page)
  await setup(page, allRequests)

  // Gráficos reales: 4 donuts (Cuotas, Asistencia, Ocupación, Certificaciones) + 1 línea (Evolución)
  await expect(page.getByRole('heading', { name: 'Cuotas por estado' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Evolución de ingresos/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Asistencias del período' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Certificaciones', exact: true })).toBeVisible()
  const pies = await page.locator('.recharts-pie').count()
  const areas = await page.locator('.recharts-area').count()
  expect(pies).toBeGreaterThanOrEqual(4)
  expect(areas).toBeGreaterThanOrEqual(1)
  await page.screenshot({ path: path.join(OUT, 'dashboard-light-1440.png'), fullPage: true })

  const resumen = page.locator('section', { has: page.getByRole('heading', { name: 'Resumen ejecutivo' }) })
  const operacion = page.locator('section', { has: page.getByRole('heading', { name: 'Operación académica' }) })

  const checks: Array<[ReturnType<Page['locator']>, string, string, string, string]> = [
    [resumen, 'Alumnos activos', 'Alumnos activos', '/dashboard/detail/students', 'Bruno Activo'],
    [resumen, 'Alumnos sin inscripción', 'Alumnos sin inscripción', '/dashboard/detail/students-without-enrollment', 'Ana Sin Curso'],
    [resumen, 'Inscripciones', 'Inscripciones del período', '/dashboard/detail/enrollments', 'Carla Insc'],
    [resumen, 'Recaudación', 'Recaudación del período', '/financial/payments', 'Elena Pago'],
    [resumen, 'Deuda pendiente', 'Deuda pendiente', '/dashboard/detail/obligations', 'Diego Deuda'],
    [resumen, 'Cuotas vencidas', 'Cuotas vencidas', '/dashboard/detail/obligations', 'Diego Deuda'],
    [resumen, 'Ocupación', 'Ocupación por comisión', '/dashboard/detail/occupancy', 'Casi completa'],
    [operacion, 'Formaciones activas', 'Formaciones activas', '/dashboard/detail/trainings', 'Secundaria'],
    [operacion, 'Comisiones activas', 'Comisiones activas', '/dashboard/detail/commissions', '4° Año A'],
    [operacion, 'Docentes', 'Docentes', '/dashboard/detail/docentes', 'Laura Fernández'],
    [operacion, 'Clases del período', 'Clases del período', '/dashboard/detail/classes', '18:00–19:30'],
    [operacion, 'Graduados', 'Graduados', '/dashboard/detail/graduates', 'Egresado Test'],
    [operacion, 'Pagos en revisión', 'Pagos en revisión', '/financial/payments', 'Elena Pago'],
  ]
  for (const [scope, label, title, endpoint, rowText] of checks) {
    allRequests.length = 0
    await scope.getByText(label, { exact: true }).first().click()
    const dlg = page.getByRole('dialog')
    await expect(dlg).toBeVisible()
    await expect(dlg.getByText(title, { exact: true }).first()).toBeVisible()
    await expect.poll(() => allRequests.some((u) => u.includes(endpoint))).toBe(true)
    await expect(dlg.getByText(rowText).first()).toBeVisible()
    if (label === 'Alumnos sin inscripción') await page.screenshot({ path: path.join(OUT, 'modal-sin-inscripcion-light-1440.png') })
    await dlg.getByRole('button', { name: 'Cerrar' }).first().click()
    await expect(dlg).toBeHidden()
  }
  expect(errors.pageErrors).toEqual([])
  expect(errors.consoleErrors).toEqual([])
  fs.writeFileSync(path.join(OUT, 'live-report.json'), JSON.stringify({ url: LIVE, pies, areas, kpisChecked: checks.length, errors: [...errors.pageErrors, ...errors.consoleErrors] }, null, 2))
})

test('live: modal Estado General y tarjeta Ocupación sin iconos gigantes; X cierra', async ({ browser }) => {
  fs.mkdirSync(OUT, { recursive: true })
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: 'light', serviceWorkers: 'block' })
    const p = await ctx.newPage()
    const errors = collectErrors(p)
    await setup(p, [], 'light')
    // Tarjeta Ocupación: iconos lucide <= 28px
    const ocup = p.locator('div', { has: p.getByRole('heading', { name: 'Ocupación', exact: true }) }).filter({ hasText: 'La ocupación actual' }).last()
    const ocupIcons = await ocup.locator('svg.lucide').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }))
    expect(ocupIcons.every((i) => i.w <= 28 && i.h <= 28)).toBe(true)
    // Modal Estado General
    await p.getByRole('button', { name: 'Ver detalle del Estado General de la Institución' }).click()
    const dlg = p.getByRole('dialog')
    await expect(dlg).toBeVisible()
    const modalIcons = await dlg.locator('svg.lucide').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }))
    expect(modalIcons.every((i) => i.w <= 28 && i.h <= 28)).toBe(true)
    await p.screenshot({ path: path.join(OUT, `modal-general-state-light-${vp.width}.png`) })
    const closeBtn = dlg.getByRole('button', { name: 'Cerrar' }).first()
    await expect(closeBtn).toBeVisible()
    await closeBtn.click()
    await expect(dlg).toBeHidden()
    expect(errors.pageErrors).toEqual([])
    expect(errors.consoleErrors).toEqual([])
    await ctx.close()
  }
})

test('live: capturas claro/oscuro y mobile', async ({ browser }) => {
  fs.mkdirSync(OUT, { recursive: true })
  for (const [theme, vp, name] of [
    ['dark', { width: 1440, height: 900 }, 'dashboard-dark-1440'],
    ['light', { width: 768, height: 1024 }, 'dashboard-light-768'],
    ['light', { width: 390, height: 844 }, 'dashboard-light-390'],
    ['dark', { width: 390, height: 844 }, 'dashboard-dark-390'],
  ] as const) {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: theme, serviceWorkers: 'block' })
    const p = await ctx.newPage()
    await setup(p, [], theme)
    await expect(p.locator('.recharts-pie').first()).toBeVisible()
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(2)
    await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
    await ctx.close()
  }
})
