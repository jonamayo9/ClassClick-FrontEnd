import { expect, test, type Page } from '@playwright/test'

const company = process.env.E2E_COMPANY || 'perf-e2e'
const user = process.env.E2E_USER || 'adminfull'
const password = process.env.E2E_PASSWORD || 'Test1234!'

async function login(page: Page) {
  await page.goto('/login')
  await page.getByPlaceholder('Usuario, DNI o email').fill(user)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page).toHaveURL(new RegExp(`/natatorios/${company}`), { timeout: 30000 })
}

test.beforeEach(async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  ;(page as Page & { __pageErrors?: string[] }).__pageErrors = pageErrors
})

test('login y dashboard con KPIs reales', async ({ page }) => {
  await login(page)
  await expect(page.getByText('Panel administrativo de ClassClick Natatorios')).toBeVisible({ timeout: 30000 })
  await expect(page.getByText('Socios activos')).toBeVisible({ timeout: 30000 })
  await expect(page.getByText('Inscripciones activas')).toBeVisible()
  const errors = (page as Page & { __pageErrors?: string[] }).__pageErrors ?? []
  expect(errors).toEqual([])
})

test('socios: listado, búsqueda y paginación server-side', async ({ page }) => {
  await login(page)
  await page.goto(`/natatorios/${company}/members`)
  await expect(page.getByText('Total de socios')).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('columnheader', { name: 'Socio' })).toBeVisible()

  const pageTwo = page.waitForResponse((response) =>
    response.url().includes(`/natatorios/members?page=2`) && response.status() === 200,
  )
  await page.getByRole('button', { name: 'Siguiente' }).click()
  expect((await pageTwo).status()).toBe(200)

  const search = page.getByPlaceholder(/Buscar/i).first()
  const searched = page.waitForResponse((response) =>
    response.url().includes(`/natatorios/members`) &&
    response.url().includes('search=Nombre1') &&
    response.status() === 200,
  )
  await search.fill('Nombre1')
  expect((await searched).status()).toBe(200)
  await expect(page.getByRole('columnheader', { name: 'Socio' })).toBeVisible()

  const errors = (page as Page & { __pageErrors?: string[] }).__pageErrors ?? []
  expect(errors).toEqual([])
})

test('reportes: filtros, tabla y exportación visible', async ({ page }) => {
  await login(page)
  await page.goto(`/natatorios/${company}/reports`)
  await expect(page.getByText('Consultá y exportá información')).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeVisible()
  await expect(page.getByText('Padrón de socios')).toBeVisible()

  const errors = (page as Page & { __pageErrors?: string[] }).__pageErrors ?? []
  expect(errors).toEqual([])
})

test('natación libre: disponibilidad y pestañas operativas', async ({ page }) => {
  await login(page)
  await page.goto(`/natatorios/${company}/free-swim`)
  await expect(page.getByText('Disponibilidad, reservas, ingreso directo y políticas de capacidad.')).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('button', { name: 'Disponibilidad' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reservas' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Políticas' })).toBeVisible()

  const errors = (page as Page & { __pageErrors?: string[] }).__pageErrors ?? []
  expect(errors).toEqual([])
})

test('layout móvil: navegación y dashboard utilizables', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  await expect(page.getByText('Panel administrativo de ClassClick Natatorios')).toBeVisible({ timeout: 30000 })
  await page.goto(`/natatorios/${company}/members`)
  await expect(page.getByText('Total de socios')).toBeVisible({ timeout: 30000 })
})
