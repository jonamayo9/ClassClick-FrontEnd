import { expect, test } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

const SLUG = 'deportiva-e2e'

async function prepare(page: import('@playwright/test').Page) {
  const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })
  return session
}

async function openCreateModal(page: import('@playwright/test').Page) {
  await page.goto('/admin/students')
  await expect(page.getByRole('heading', { level: 1, name: 'Alumnos' })).toBeVisible()
  await page.getByRole('button', { name: 'Nuevo alumno' }).first().click()
  return page.locator('#create-student-form')
}

async function fillStudent(
  form: import('@playwright/test').Locator,
  values: { firstName: string; lastName: string; email: string; password: string },
) {
  const inputs = form.locator('input')
  await inputs.nth(0).fill(values.firstName)
  await inputs.nth(1).fill(values.lastName)
  await inputs.nth(2).fill(values.email)
  await inputs.nth(3).fill(values.password)
}

test('el panel de Deportiva crea un alumno con la contraseña inicial 1234', async ({ page }) => {
  await prepare(page)

  let submitted: Record<string, unknown> | null = null
  await page.route(`**/api/admin/${SLUG}/students**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.method() === 'POST' && path === `/api/admin/${SLUG}/students`) {
      submitted = request.postDataJSON() as Record<string, unknown>
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'student-1234' }),
      })
      return
    }
    await route.fallback()
  })

  const form = await openCreateModal(page)
  await fillStudent(form, {
    firstName: 'Ana',
    lastName: 'Prueba',
    email: 'ana.1234@example.test',
    password: '1234',
  })

  await page.getByRole('button', { name: 'Guardar alumno' }).click()

  await expect.poll(() => submitted).not.toBeNull()
  expect(submitted!.password).toBe('1234')
  await expect(page.getByText('Alumno creado correctamente.')).toBeVisible()
})

test('el panel rechaza una contraseña inicial de menos de 4 caracteres', async ({ page }) => {
  await prepare(page)

  let posts = 0
  await page.route(`**/api/admin/${SLUG}/students**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.method() === 'POST' && path === `/api/admin/${SLUG}/students`) {
      posts += 1
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'student-short' }),
      })
      return
    }
    await route.fallback()
  })

  const form = await openCreateModal(page)
  await fillStudent(form, {
    firstName: 'Beto',
    lastName: 'Prueba',
    email: 'beto.123@example.test',
    password: '123',
  })

  await page.getByRole('button', { name: 'Guardar alumno' }).click()

  const passwordInput = form.locator('input').nth(3)
  expect(await passwordInput.evaluate((element) => (element as HTMLInputElement).validity.tooShort)).toBe(true)
  expect(posts).toBe(0)
})

test('una escritura que recibe 401 no se reenvía automáticamente', async ({ page }) => {
  await prepare(page)

  let writePosts = 0
  let refreshCalls = 0

  await page.route(`**/api/admin/${SLUG}/students**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.method() === 'POST' && path === `/api/admin/${SLUG}/students`) {
      writePosts += 1
      await route.fulfill({
        status: 401,
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'application/json',
        body: JSON.stringify({ message: 'No autorizado' }),
      })
      return
    }
    await route.fallback()
  })

  await page.route('**/api/auth/refresh', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    refreshCalls += 1
    await route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: JSON.stringify({
        token: 'refreshed-token',
        refreshToken: 'refreshed-refresh-token',
        accessTokenExpiresAtUtc: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      }),
    })
  })

  const form = await openCreateModal(page)
  await fillStudent(form, {
    firstName: 'Caro',
    lastName: 'Prueba',
    email: 'caro.401@example.test',
    password: '1234',
  })

  await page.getByRole('button', { name: 'Guardar alumno' }).click()

  await expect(page.getByText('Error al crear el alumno.')).toBeVisible()
  expect(writePosts, 'la escritura se reintentó').toBe(1)
  expect(refreshCalls, 'no se refrescó la sesión').toBe(1)
})
