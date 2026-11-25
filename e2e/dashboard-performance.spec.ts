import { expect, test } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

const emptyPage = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

function json(route: import('@playwright/test').Route, body: unknown) {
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

test.describe('Dashboard Deportiva — carga diferida y funcionalidad', () => {
  test('KPI y contenido principal cargan; gráficos y tablas se difieren hasta el scroll', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
    await mockApi(page, { company: session.company, user: session.user })

    // Respuestas con datos reales de forma para verificar que la UI conserva
    // los valores y que los componentes diferidos funcionan al abrirse.
    await page.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/dashboard')) {
        return json(route, {
          activeStudents: 42, registeredStudents: 42, pendingStudents: 0,
          activeTeachers: 3, activeCourses: 4, activeClasses: 5,
          todayClassesCount: 0, todayAttendancesCount: 0,
          pendingPaymentReviews: 0, pendingMonthlyCharges: 0, overdueMonthlyCharges: 2,
          totalDebt: 5000, totalCollectedThisMonth: 80000,
          approvedPaymentsThisMonth: 3, rejectedPaymentsThisMonth: 0,
          newStudentsThisMonth: 2, pendingInquiries: 1, monthlyIncome: 100000,
          collectionRate: 80, averageAttendance: 90, documentCompliance: 75,
          hasDocumentTypes: true, hasAttendanceSetup: true,
          previousStudents: 40, previousIncome: 90000,
        })
      }
      if (path.endsWith('/dashboard/distribution/students')) {
        return json(route, {
          segments: [{ label: 'Activos', count: 42, percentage: 100, color: '#22c55e' }],
          byStatus: [{ name: 'Activos', value: 42, percentage: 100 }],
        })
      }
      if (path.endsWith('/dashboard/distribution/charges')) {
        return json(route, {
          segments: [{ label: 'Pagadas', count: 8, percentage: 80, color: '#3b82f6' }],
          byType: [{ name: 'Cuota mensual', total: 10, paid: 8, pending: 2, overdue: 0 }],
        })
      }
      if (path.endsWith('/dashboard/distribution/documents')) {
        return json(route, {
          segments: [{ label: 'Aprobados', count: 3, percentage: 75, color: '#3b82f6' }],
          byDocumentType: [{ name: 'Ficha', value: 3, percentage: 75 }],
        })
      }
      if (path.endsWith('/dashboard/distribution/attendance')) {
        return json(route, {
          segments: [{ label: 'Presentes', count: 9, percentage: 90, color: '#6366f1' }],
          byCourse: [{ name: 'Curso A', value: 9, percentage: 90 }],
        })
      }
      if (path.endsWith('/dashboard/evolution/income')) {
        return json(route, [{ period: '2026-11', value: 100000 }])
      }
      if (path.endsWith('/dashboard/evolution/students')) {
        return json(route, [{ period: '2026-11', value: 2 }])
      }
      if (path.endsWith('/dashboard/upcoming')) {
        return json(route, {
          items: [{
            id: 'charge-1', concept: 'Cuota mensual', studentName: 'Ana Prueba',
            dueDate: '2026-11-30', status: 'Pending', amount: 1000,
          }],
          page: 1, pageSize: 15, totalCount: 1, totalPages: 1,
        })
      }
      if (path.endsWith('/dashboard/detail/students')) {
        return json(route, { ...emptyPage, totalPages: 1 })
      }
      if (path.endsWith('/charge-types')) {
        return json(route, [{ id: 'ct-1', name: 'Cuota mensual', amount: 1000 }])
      }
      if (path.endsWith('/dashboard/alerts')) return json(route, [])
      if (path.endsWith('/billing/overdue')) return json(route, [])
      if (path.endsWith('/news')) return json(route, { items: [], count: 0 })
      if (path.endsWith('/reviews/pending-summary')) {
        return json(route, { clothing: { count: 0, items: [] }, payments: { count: 0 } })
      }
      if (path.endsWith('/clothing/financial/summary')) {
        return json(route, { income: 0, refunds: 0, net: 0 })
      }
      if (path.endsWith('/clothing/orders/dashboard')) {
        return json(route, { enabled: false, counts: { newOrders: 0, inReview: 0, inPreparation: 0 }, orders: [] })
      }
      await route.fallback()
    })

    const apiCalls: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/') && request.method() === 'GET') apiCalls.push(new URL(request.url()).pathname)
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/admin')
    await expect(page.getByText('Alumnos activos')).toBeVisible({ timeout: 20000 })
    await page.waitForTimeout(1200)

    await expect(page.getByText('$100.000').first()).toBeVisible()
    await expect(page.getByText('80%').first()).toBeVisible()
    await expect(page.getByText('Estado General del Club')).toBeVisible()

    const beforeScroll = [...apiCalls]
    expect(beforeScroll.filter((path) => path.includes('/distribution/'))).toEqual([])
    expect(beforeScroll.filter((path) => path.includes('/evolution/'))).toEqual([])
    expect(beforeScroll.filter((path) => path.includes('/dashboard/upcoming'))).toEqual([])
    expect(beforeScroll.filter((path) => path.includes('/clothing/'))).toEqual([])
    expect(beforeScroll.length).toBeLessThanOrEqual(12)

    // Scroll hasta el final: monta donuts, evolución, indumentaria y tabla.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(1800)

    for (const title of [
      'Alumnos',
      'Cuotas',
      'Requisitos documentales',
      'Asistencia',
      'Ingresos últimos 12 meses',
      'Altas de alumnos últimos 12 meses',
      'Próximos vencimientos',
    ]) {
      await expect(page.locator('main').getByText(title, { exact: true }).first()).toBeVisible({ timeout: 15000 })
    }

    const afterScroll = [...apiCalls]
    expect(afterScroll.length).toBeGreaterThan(beforeScroll.length)
    expect(afterScroll.some((path) => path.includes('/distribution/students'))).toBe(true)
    expect(afterScroll.some((path) => path.includes('/dashboard/evolution/income'))).toBe(true)
    expect(afterScroll.some((path) => path.includes('/dashboard/upcoming'))).toBe(true)

    // El modal de detalle se descarga al abrirse y conserva el contenido.
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.getByText('Alumnos activos').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    await expect(dialog.getByText('Alumnos activos').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    expect(errors, 'errores de página').toEqual([])
  })

  test('navegación interna reutiliza React Query y no repite el GET de KPI', async ({ page }) => {
    const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
    await mockApi(page, { company: session.company, user: session.user })

    const dashboardGets: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (request.method() === 'GET' && /\/dashboard$/.test(url.pathname)) dashboardGets.push(url.pathname)
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/admin')
    await expect(page.getByText('Alumnos activos')).toBeVisible({ timeout: 20000 })
    const initial = dashboardGets.length

    const sidebar = page.locator('aside').first()
    await sidebar.getByRole('link', { name: 'Alumnos' }).click()
    await expect(page).toHaveURL(/\/admin\/students/)
    await sidebar.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByText('Alumnos activos')).toBeVisible()

    expect(dashboardGets.length, 'el KPI se reconsultó al volver en menos de 60s').toBe(initial)
  })
})
