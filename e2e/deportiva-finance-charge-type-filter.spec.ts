import { expect, test, type Page } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

test.use({ baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5175' })

const SLUG = 'demo'
const TYPES = [
  { id: 'type-mensual', name: 'Mensual' },
  { id: 'type-seguro', name: 'Seguro' },
  { id: 'type-matricula', name: 'Matrícula' },
  { id: 'type-uniforme', name: 'Uniforme' },
  { id: 'type-excursion', name: 'Excursión' },
]
const COURSES = [
  { id: 'course-a', name: 'Fútbol' },
  { id: 'course-b', name: 'Básquet' },
]

function baseCharge(id: string, typeId: string, typeName: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    studentFullName: 'Ana Prueba',
    studentDni: '30111222',
    courseId: 'course-a',
    courseName: 'Fútbol',
    month: 3,
    year: 2026,
    status: 'pending',
    basePrice: 1000,
    finalAmount: 1000,
    finalAmountPaid: 0,
    paymentAmount: 0,
    siblingDiscountAmount: 0,
    siblingDiscountPercent: 0,
    scholarshipDiscountAmount: 0,
    scholarshipDiscountValue: 0,
    scholarshipDiscountType: '',
    scholarshipName: '',
    lateChargeAmount: 0,
    hasScholarship: false,
    hasPromotion: false,
    isManual: false,
    paymentMethod: 'Cash',
    paymentMethodNameSnapshot: 'Efectivo',
    paymentOrigin: 1,
    paymentOriginName: 'Manual',
    paymentMethodSurchargeAmount: 0,
    baseAmountBeforePaymentMethod: 1000,
    classesPerWeek: 2,
    dueDateUtc: '2026-03-10T12:00:00Z',
    generatedAtUtc: '2026-03-01T12:00:00Z',
    paymentId: null,
    paymentReference: '',
    notes: '',
    chargeTypeId: typeId,
    chargeTypeName: typeName,
    detailItems: [],
    ...overrides,
  }
}

function basePayment(id: string, typeId: string, typeName: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    studentFullName: 'Ana Prueba',
    studentDni: '30111222',
    courseId: 'course-a',
    courseName: 'Fútbol',
    month: 3,
    year: 2026,
    amount: 500,
    finalAmount: 500,
    finalAmountPaid: 500,
    basePrice: 500,
    paymentMethod: 'Cash',
    paymentMethodNameSnapshot: 'Efectivo',
    paymentOrigin: 1,
    paymentOriginName: 'Manual',
    paymentMethodSurchargeAmount: 0,
    paymentStatus: 'approved',
    paidAtUtc: '2026-03-05T12:00:00Z',
    reviewedAtUtc: null,
    reviewNote: '',
    hasScholarship: false,
    scholarshipDiscountAmount: 0,
    scholarshipDiscountValue: 0,
    scholarshipName: '',
    hasSiblingDiscount: false,
    siblingDiscountAmount: 0,
    siblingDiscountPercent: 0,
    hasPromotion: false,
    promotionAmount: 0,
    promotionDiscountAmount: 0,
    lateChargeAmount: 0,
    manualDiscountAmount: 0,
    manualIncreaseAmount: 0,
    chargeTypeId: typeId,
    chargeTypeName: typeName,
    ...overrides,
  }
}

function buildCharges() {
  const charges = []
  for (let i = 1; i <= 12; i += 1) {
    charges.push(baseCharge(`seguro-${i}`, 'type-seguro', 'Seguro'))
  }
  // Cuota de abril para validar la combinación de tipo + mes + curso + estado.
  charges.push(baseCharge('seguro-abril', 'type-seguro', 'Seguro', {
    month: 4,
    courseId: 'course-b',
    courseName: 'Básquet',
    status: 'paid',
    finalAmountPaid: 500,
    paymentAmount: 500,
  }))
  charges.push(baseCharge('mensual-1', 'type-mensual', 'Mensual'))
  charges.push(baseCharge('matricula-1', 'type-matricula', 'Matrícula'))
  charges.push(baseCharge('uniforme-1', 'type-uniforme', 'Uniforme'))
  charges.push(baseCharge('excursion-1', 'type-excursion', 'Excursión'))
  return charges
}

function buildPayments() {
  const payments = []
  for (let i = 1; i <= 12; i += 1) {
    payments.push(basePayment(`pago-seguro-${i}`, 'type-seguro', 'Seguro', {
      month: i === 1 ? 4 : 3,
      courseId: i === 1 ? 'course-b' : 'course-a',
      courseName: i === 1 ? 'Básquet' : 'Fútbol',
    }))
  }
  payments.push(basePayment('pago-mensual-1', 'type-mensual', 'Mensual'))
  payments.push(basePayment('pago-matricula-1', 'type-matricula', 'Matrícula'))
  payments.push(basePayment('pago-uniforme-1', 'type-uniforme', 'Uniforme'))
  payments.push(basePayment('pago-excursion-1', 'type-excursion', 'Excursión'))
  return payments
}

function filterByType<T extends { chargeTypeId: string }>(items: T[], chargeTypeId: string | null) {
  return chargeTypeId
    ? items.filter((item) => item.chargeTypeId === chargeTypeId)
    : items
}

function filterCommon<T extends { chargeTypeId: string; courseId: string; month: number; year: number; status?: string; paymentStatus?: string }>(
  items: T[],
  params: URLSearchParams,
) {
  const chargeTypeId = params.get('chargeTypeId')
  const courseId = params.get('courseId')
  const month = params.get('month')
  const year = params.get('year')
  const status = params.get('status')
  const paymentStatus = params.get('paymentStatus')
  const paymentStatusByCode: Record<string, string> = {
    '1': 'pending',
    '2': 'inreview',
    '3': 'approved',
    '4': 'rejected',
  }
  const expectedPaymentStatus = paymentStatus
    ? paymentStatusByCode[paymentStatus] ?? paymentStatus
    : null
  return filterByType(items, chargeTypeId).filter((item) => {
    if (courseId && item.courseId !== courseId) return false
    if (month && item.month !== Number(month)) return false
    if (year && item.year !== Number(year)) return false
    if (status && item.status !== status) return false
    if (expectedPaymentStatus && item.paymentStatus !== expectedPaymentStatus) return false
    return true
  })
}

async function installFinanceApi(page: Page) {
  const charges = buildCharges()
  const payments = buildPayments()
  let lastChargesUrl: URL | null = null
  let lastPaymentsUrl: URL | null = null
  let lastChargesExportUrl: URL | null = null
  let lastPaymentsExportUrl: URL | null = null

  await page.route(/\/api\/admin\/demo\/charge-types(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(TYPES) }))

  await page.route(/\/api\/admin\/demo\/dashboard\/courses\/options(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(COURSES) }))

  await page.route(/\/api\/admin\/demo\/payment-methods(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }))

  await page.route(/\/api\/admin\/demo\/events\/options(\?|$)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }))

  await page.route(/\/api\/admin\/demo\/monthly-charges\/export(\?|$)/, async (route) => {
    lastChargesExportUrl = new URL(route.request().url())
    await route.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: 'xlsx' })
  })

  await page.route(/\/api\/admin\/demo\/monthly-charges(\?|$)/, async (route) => {
    lastChargesUrl = new URL(route.request().url())
    const filtered = filterCommon(charges, lastChargesUrl.searchParams)
    const pageNumber = Number(lastChargesUrl.searchParams.get('page') ?? 1)
    const pageSize = Number(lastChargesUrl.searchParams.get('pageSize') ?? 10)
    const items = filtered.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items,
        totalCount: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        page: pageNumber,
      }),
    })
  })

  await page.route(/\/api\/admin\/demo\/payments\/summary(\?|$)/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ totalAmount: 0, inReview: 0, approved: 0, rejected: 0 }),
    }))

  await page.route(/\/api\/admin\/demo\/payments\/export(\?|$)/, async (route) => {
    lastPaymentsExportUrl = new URL(route.request().url())
    await route.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: 'xlsx' })
  })

  await page.route(/\/api\/admin\/demo\/payments(\?|$)/, async (route) => {
    lastPaymentsUrl = new URL(route.request().url())
    const filtered = filterCommon(payments, lastPaymentsUrl.searchParams)
    const pageNumber = Number(lastPaymentsUrl.searchParams.get('page') ?? 1)
    const pageSize = Number(lastPaymentsUrl.searchParams.get('pageSize') ?? 10)
    const items = filtered.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items,
        totalCount: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        page: pageNumber,
      }),
    })
  })

  return {
    get lastChargesUrl() { return lastChargesUrl },
    get lastPaymentsUrl() { return lastPaymentsUrl },
    get lastChargesExportUrl() { return lastChargesExportUrl },
    get lastPaymentsExportUrl() { return lastPaymentsExportUrl },
  }
}

async function prepare(page: Page) {
  const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })
  const api = await installFinanceApi(page)
  await page.goto('/admin/payments')
  await expect(page.getByRole('heading', { name: 'Pagos y Cuotas' })).toBeVisible()
  return api
}

async function openFilters(page: Page) {
  await page.getByRole('button', { name: /^Filtros/ }).click()
}

async function selectChargeType(page: Page, name: string) {
  await page.getByLabel('Tipo de cuota').click()
  await page.getByRole('option', { name, exact: true }).click()
}

test('cuotas: filtra por tipo dinámico, combina filtros, limpia, pagina y exporta', async ({ page }) => {
  const api = await prepare(page)
  await page.setViewportSize({ width: 1366, height: 768 })

  await openFilters(page)
  await page.getByLabel('Mes').click()
  await page.getByRole('option', { name: 'marzo', exact: true }).click()
  await page.getByLabel('Año').click()
  await page.getByRole('option', { name: '2026', exact: true }).click()
  await selectChargeType(page, 'Seguro')

  await expect.poll(() => api.lastChargesUrl?.searchParams.get('chargeTypeId')).toBe('type-seguro')
  await expect(page.locator('table tbody tr')).toHaveCount(10)
  await expect(page.getByText('Seguro').first()).toBeVisible()
  await page.screenshot({ path: 'test-results/deportiva-finance-charge-type-filter/charges-light.png', fullPage: true })

  // Combinación con mes, año, curso y estado.
  await page.getByLabel('Mes').click()
  await page.getByRole('option', { name: 'abril', exact: true }).click()
  await page.getByLabel('Año').click()
  await page.getByRole('option', { name: '2026', exact: true }).click()
  await page.getByLabel('Estado').click()
  await page.getByRole('option', { name: 'Pagada', exact: true }).click()
  await page.getByLabel('Curso').click()
  await page.getByRole('option', { name: 'Básquet', exact: true }).click()

  await expect.poll(() => {
    const params = api.lastChargesUrl?.searchParams
    return `${params?.get('chargeTypeId')}|${params?.get('month')}|${params?.get('year')}|${params?.get('status')}|${params?.get('courseId')}`
  }).toBe('type-seguro|4|2026|paid|course-b')
  await expect(page.locator('table tbody tr')).toHaveCount(1)

  // Paginación con el tipo activo.
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect.poll(() => api.lastChargesUrl?.searchParams.get('chargeTypeId')).toBeNull()
  await page.getByLabel('Mes').click()
  await page.getByRole('option', { name: 'marzo', exact: true }).click()
  await selectChargeType(page, 'Seguro')
  await expect(page.locator('table tbody tr')).toHaveCount(10)
  await page.getByRole('button', { name: /Siguiente/ }).click()
  await expect.poll(() => api.lastChargesUrl?.searchParams.get('page')).toBe('2')
  await expect(page.locator('table tbody tr')).toHaveCount(2)

  // Export respeta el tipo seleccionado.
  await page.getByRole('button', { name: 'Exportar' }).click()
  await page.getByRole('button', { name: 'Excel (XLSX)' }).click()
  await expect.poll(() => api.lastChargesExportUrl?.searchParams.get('chargeTypeId')).toBe('type-seguro')
})

test('pagos: filtra por tipo de cuota, pagina y exporta sin duplicar importes', async ({ page }) => {
  const api = await prepare(page)
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.getByRole('button', { name: 'Pagos', exact: true }).click()
  await openFilters(page)
  await selectChargeType(page, 'Seguro')

  await page.getByLabel('Estado del pago').click()
  await page.getByRole('option', { name: 'Aprobado', exact: true }).click()

  await expect.poll(() => api.lastPaymentsUrl?.searchParams.get('chargeTypeId')).toBe('type-seguro')
  await expect.poll(() => api.lastPaymentsUrl?.searchParams.get('paymentStatus')).toBe('3')
  await expect(page.locator('table tbody tr')).toHaveCount(10)
  await expect(page.getByText('Seguro').first()).toBeVisible()
  await expect(page.getByText('Matrícula')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/deportiva-finance-charge-type-filter/payments-light.png', fullPage: true })

  await page.getByRole('button', { name: /Siguiente/ }).click()
  await expect.poll(() => api.lastPaymentsUrl?.searchParams.get('page')).toBe('2')
  await expect(page.locator('table tbody tr')).toHaveCount(2)

  await page.getByRole('button', { name: 'Exportar' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Estado del pago')).toContainText('Aprobado')
  await page.getByRole('button', { name: 'Excel', exact: true }).click()
  await expect.poll(() => api.lastPaymentsExportUrl?.searchParams.get('chargeTypeId')).toBe('type-seguro')
  await expect.poll(() => api.lastPaymentsExportUrl?.searchParams.get('paymentStatus')).toBe('3')
})

test('modo oscuro y responsive: el filtro de tipo sigue visible y sin overflow', async ({ page }) => {
  await prepare(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await openFilters(page)
  await page.getByLabel('Mes').click()
  await page.getByRole('option', { name: 'marzo', exact: true }).click()
  await page.getByLabel('Año').click()
  await page.getByRole('option', { name: '2026', exact: true }).click()
  await selectChargeType(page, 'Seguro')

  const typeSelect = page.getByLabel('Tipo de cuota')
  await page.evaluate(() => window.scrollBy(0, 300))
  await expect(typeSelect).toBeVisible()
  const hasOverflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1)
  expect(hasOverflow).toBe(false)
  await page.screenshot({ path: 'test-results/deportiva-finance-charge-type-filter/charges-dark-mobile.png', fullPage: false })

  // La misma validación en la pestaña Pagos.
  await page.getByRole('button', { name: 'Pagos', exact: true }).click()
  await openFilters(page)
  await selectChargeType(page, 'Seguro')
  await page.evaluate(() => window.scrollBy(0, 300))
  await expect(page.getByLabel('Tipo de cuota')).toBeVisible()
  const paymentsOverflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1)
  expect(paymentsOverflow).toBe(false)
  await page.screenshot({ path: 'test-results/deportiva-finance-charge-type-filter/payments-dark-mobile.png', fullPage: false })
})
