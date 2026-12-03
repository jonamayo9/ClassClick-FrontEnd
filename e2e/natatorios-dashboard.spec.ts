import { expect, test, type Route } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

function json(route: Route, body: unknown) {
  return route.fulfill({
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(body),
  })
}

const overview = {
  generatedAtUtc: new Date().toISOString(),
  period: { from: '2026-11-01', to: '2026-11-26', today: '2026-11-26', timeZone: 'America/Argentina/Buenos_Aires' },
  capabilities: {
    members: true, enrollments: true, payments: true, charges: true,
    attendance: true, access: true, trials: true, recoveries: true,
    assessments: true, occupancy: true, credentials: true,
    financeSettings: true, includeManualAccess: false,
  },
  score: {
    hasData: true, partial: false, value: 83,
    label: 'Todo funcionando correctamente', severity: 'ok',
    factors: [
      { name: 'Cobranza', value: 91, weight: 40, effectiveWeight: 40, contribution: 36.4, status: 'ok' },
      { name: 'Ocupación', value: 78, weight: 35, effectiveWeight: 35, contribution: 27.3, status: 'warning' },
      { name: 'Asistencia', value: 86, weight: 25, effectiveWeight: 25, contribution: 21.5, status: 'ok' },
    ],
    penalties: [],
  },
  kpis: {
    activeMembers: 1284, newMembers: 38, activeEnrollments: 1146, enrolledMembers: 1102,
    income: [{ currency: 'ARS', amount: 18400000 }],
    debt: [{ currency: 'ARS', amount: 2100000 }],
    debtMembers: 143, occupancy: 78, collectionRate: 91,
    billedAmount: 20200000, collectedOnBilledAmount: 18400000, billingCurrency: 'ARS',
  },
  distributions: {
    members: [
      { key: '1', label: 'Activos', count: 1284, percentage: 90.4 },
      { key: '3', label: 'Suspendidos', count: 37, percentage: 2.6 },
      { key: '2', label: 'Inactivos', count: 91, percentage: 6.4 },
    ],
    charges: [
      { key: '3', label: 'Pagadas', count: 820, percentage: 73.2 },
      { key: '1', label: 'Pendientes', count: 180, percentage: 16.1 },
      { key: '4', label: 'Vencidas', count: 120, percentage: 10.7 },
    ],
    enrollmentsByActivity: [
      { key: 'act-1', label: 'Infantil', count: 420, percentage: 36.6 },
      { key: 'act-2', label: 'Adultos', count: 310, percentage: 27.1 },
    ],
    attendance: [
      { key: '1', label: 'Presentes', count: 2520, percentage: 85.7 },
      { key: '2', label: 'Ausentes', count: 320, percentage: 10.9 },
      { key: '3', label: 'Justificadas', count: 100, percentage: 3.4 },
    ],
  },
  operationsToday: {
    accessAllowed: 214, accessDenied: 6, accessManual: 0, includeManualAccess: false,
    attendance: 198, freeSwimReservations: 42, trials: 9, occupancyNow: 62,
  },
  capture: {
    trialsPending: 18, trialsConfirmed: 24, trialsConverted: 11, trialsPaidWithoutCapacity: 2,
    recoveriesPending: 7, recoveriesUsed: 9, assessmentsPending: 5, levelChanges: 9,
  },
  occupancy: {
    period: 78,
    todayByPool: [{ poolId: 'pool-1', poolName: 'Olímpica', capacity: 80, occupied: 66, percentage: 82.5, hasCapacity: true }],
    todayBySchedule: [
      { scheduleId: 'sch-1', activityName: 'Infantil', poolName: 'Olímpica', timeLabel: '10:00-11:00', capacity: 24, occupied: 18, percentage: 75, hasCapacity: true },
      { scheduleId: 'sch-2', activityName: 'Adultos', poolName: 'Olímpica', timeLabel: '18:00-19:00', capacity: 20, occupied: 13, percentage: 65, hasCapacity: true },
    ],
  },
  alerts: [
    { type: 'ChargeOverdue', label: 'Cuotas vencidas', count: 120, amount: 2100000, currency: 'ARS', severity: 'critical' },
    { type: 'PaymentSubmissionPending', label: 'Comprobantes pendientes', count: 8, amount: null, currency: null, severity: 'high' },
    { type: 'TrialPaidWithoutCapacity', label: 'Pruebas pagadas sin cupo', count: 2, amount: null, currency: null, severity: 'critical' },
  ],
  upcoming: {
    total: 48,
    items: [
      { chargeId: 'ch-1', memberId: 'm-1', memberName: 'M. Gómez', planName: 'Infantil 2x', periodYear: 2026, periodMonth: 11, dueDate: '2026-11-05', totalAmount: 28000, outstandingAmount: 28000, currency: 'ARS', status: 'Pending' },
    ],
  },
  occupancyRangeClamped: false,
}

test.describe('Natatorios · dashboard integral', () => {
  test('muestra KPIs, gráficos y abre el modal sin cambiar de ruta', async ({ page }) => {
    const session = await seedSession(page, {
      role: 'admin',
      vertical: 'Natatorios',
      slug: 'natatorios-e2e',
    })
    await mockApi(page, { company: session.company, user: session.user })

    await page.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/natatorios/dashboard/overview')) return json(route, overview)
      if (path.endsWith('/natatorios/dashboard/evolution')) {
        return json(route, {
          income: [{ period: '2026-10', value: 17000000 }, { period: '2026-11', value: 18400000 }],
          membersJoined: [{ period: '2026-10', value: 32 }, { period: '2026-11', value: 38 }],
          membersLeft: [{ period: '2026-10', value: 12 }, { period: '2026-11', value: 9 }],
        })
      }
      if (path.endsWith('/natatorios/activities')) return json(route, { items: [{ id: 'act-1', name: 'Infantil' }], page: 1, pageSize: 100, totalCount: 1, totalPages: 1 })
      if (path.endsWith('/natatorios/pools')) return json(route, { items: [{ id: 'pool-1', name: 'Olímpica' }], page: 1, pageSize: 100, totalCount: 1, totalPages: 1 })
      if (path.includes('/natatorios/dashboard/detail/members')) {
        return json(route, {
          total: 1,
          page: 1,
          pageSize: 25,
          items: [{
            id: 'm-1', fullName: 'Ana Gómez', dni: '30111222', status: 'Active',
            joinedOn: '2026-01-10', family: 'Gómez', activeEnrollments: 2,
            activePlan: 'Infantil 2x', lastAccess: new Date().toISOString(),
          }],
        })
      }
      return route.fallback()
    })

    await page.goto('/natatorios/natatorios-e2e')
    const originalUrl = page.url()

    await expect(page.getByText('Estado operativo del natatorio')).toBeVisible()
    await expect(page.getByText('Socios activos')).toBeVisible()
    await expect(page.getByText('Cuotas', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Operación de hoy')).toBeVisible()
    await expect(page.getByText('Próximos vencimientos')).toBeVisible()

    await page.getByText('Socios activos').click()
    await expect(page.getByText('Último acceso')).toBeVisible()
    await expect(page.getByText('Ana Gómez')).toBeVisible()
    expect(new URL(page.url()).pathname).toBe(new URL(originalUrl).pathname)

    await page.screenshot({ path: 'test-results/natatorios-dashboard-desktop.png', fullPage: true })
    await page.screenshot({ path: 'test-results/natatorios-dashboard-modal.png' })

    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 820, height: 1180 })
    await page.screenshot({ path: 'test-results/natatorios-dashboard-tablet.png', fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: 'test-results/natatorios-dashboard-mobile.png', fullPage: true })
  })
})
