import { expect, test, type Page } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

type Flags = {
  landing: boolean
  students: boolean
  admins: boolean
  chatbot?: boolean
}

const SESSION_SLUG = 'deportiva-e2e'
const CLICKY_BUTTON = 'Abrir chat con Clicky'

async function mockCapabilities(page: Page, flags: Flags) {
  await page.route('**/api/assistant/public/capabilities', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        mode: 'Anonymous',
        chatbotEnabled: flags.chatbot ?? true,
        landingEnabled: flags.landing,
        studentsEnabled: flags.students,
        adminsEnabled: flags.admins,
        canExplainClassClick: true,
        canHelpWithLogin: true,
        requiresAuthenticationForInstitutionData: true,
        teacherSupported: false,
        supportedModes: ['Anonymous', 'Student', 'Admin'],
        supportedVerticals: ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
      }),
    })
  })
}

function trackConversationCalls(page: Page) {
  const calls: string[] = []
  page.on('request', (request) => {
    if (/\/api\/assistant\/.*\/conversations/.test(request.url())) {
      calls.push(request.url())
    }
  })
  return calls
}

async function seedCompany(page: Page, role: 'admin' | 'student') {
  const session = await seedSession(page, {
    role,
    vertical: 'Deportiva',
    slug: SESSION_SLUG,
  })
  await mockApi(page, { company: session.company, user: session.user })
  return session
}

const COMBINATIONS: Flags[] = [
  { landing: true, students: true, admins: true },
  { landing: true, students: true, admins: false },
  { landing: true, students: false, admins: true },
  { landing: true, students: false, admins: false },
  { landing: false, students: true, admins: true },
  { landing: false, students: true, admins: false },
  { landing: false, students: false, admins: true },
  { landing: false, students: false, admins: false },
]

test.describe('Clicky · landing', () => {
  for (const flags of COMBINATIONS) {
    test(`landing=${flags.landing} students=${flags.students} admins=${flags.admins}`, async ({ page }) => {
      await mockCapabilities(page, flags)
      const conversationCalls = trackConversationCalls(page)

      await page.goto('/')

      const button = page.getByRole('button', { name: CLICKY_BUTTON })
      if (flags.landing) {
        await expect(button).toBeVisible({ timeout: 6000 })
        await expect(button).toHaveCount(1)
      } else {
        await page.waitForTimeout(1600)
        await expect(button).toHaveCount(0)
      }

      expect(conversationCalls).toEqual([])
    })
  }

  test('el flag maestro apaga la landing', async ({ page }) => {
    await mockCapabilities(page, { landing: true, students: true, admins: true, chatbot: false })
    await page.goto('/')
    await page.waitForTimeout(1600)
    await expect(page.getByRole('button', { name: CLICKY_BUTTON })).toHaveCount(0)
  })

  test('la navegación pública conserva una sola instancia', async ({ page }) => {
    await mockCapabilities(page, { landing: true, students: true, admins: true })
    await page.goto('/')
    await expect(page.getByRole('button', { name: CLICKY_BUTTON })).toHaveCount(1)

    await page.goto('/deportiva')
    await expect(page.getByRole('button', { name: CLICKY_BUTTON })).toHaveCount(1)
  })
})

test.describe('Clicky · paneles de alumnos', () => {
  for (const flags of COMBINATIONS) {
    test(`students=${flags.students} landing=${flags.landing} admins=${flags.admins}`, async ({ page }) => {
      await seedCompany(page, 'student')
      await mockCapabilities(page, flags)
      const conversationCalls = trackConversationCalls(page)

      await page.goto('/student')

      const button = page.getByRole('button', { name: CLICKY_BUTTON })
      if (flags.students) {
        await expect(button).toBeVisible({ timeout: 6000 })
        await expect(button).toHaveCount(1)
      } else {
        await page.waitForTimeout(1600)
        await expect(button).toHaveCount(0)
      }

      expect(conversationCalls).toEqual([])
    })
  }
})

test.describe('Clicky · paneles administrativos', () => {
  for (const flags of COMBINATIONS) {
    test(`admins=${flags.admins} landing=${flags.landing} students=${flags.students}`, async ({ page }) => {
      await seedCompany(page, 'admin')
      await mockCapabilities(page, flags)
      const conversationCalls = trackConversationCalls(page)

      await page.goto('/admin')

      const button = page.getByRole('button', { name: CLICKY_BUTTON })
      if (flags.admins) {
        await expect(button).toBeVisible({ timeout: 6000 })
        await expect(button).toHaveCount(1)
      } else {
        await page.waitForTimeout(1600)
        await expect(button).toHaveCount(0)
      }

      expect(conversationCalls).toEqual([])
    })
  }
})

test.describe('Clicky · SuperAdmin', () => {
  test('los tres flags persisten desde la configuración existente', async ({ page }) => {
    let saved: Record<string, unknown> = {
      chatbotEnabled: true,
      aiEnabled: false,
      landingEnabled: true,
      studentsEnabled: true,
      adminsEnabled: true,
      activeProviderId: null,
      activeModelId: null,
      timeoutSeconds: 30,
      maxTokens: 600,
      userDailyMessageLimit: 200,
      companyDailyMessageLimit: 2000,
      monthlyBudget: null,
      currency: 'USD',
      supportEmail: null,
      historyRetentionDays: 365,
      updatedAtUtc: null,
      updatedByUserId: null,
    }

    const session = await seedSession(page, {
      role: 'superadmin',
      vertical: 'Deportiva',
      slug: SESSION_SLUG,
    })
    await mockApi(page, { company: session.company, user: session.user })
    await page.route('**/api/assistant/admin/settings', async (route) => {
      const method = route.request().method()
      if (method === 'PUT') {
        saved = { ...saved, ...(route.request().postDataJSON() as Record<string, unknown>) }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(saved),
      })
    })

    await page.goto('/superadmin/assistant')
    await page.getByRole('button', { name: 'Configuración', exact: true }).first().click()

    const landingSwitch = page.getByRole('switch', { name: 'Clicky.Landing.Enabled' })
    const studentsSwitch = page.getByRole('switch', { name: 'Clicky.Students.Enabled' })
    const adminsSwitch = page.getByRole('switch', { name: 'Clicky.Admins.Enabled' })

    await expect(landingSwitch).toHaveAttribute('aria-checked', 'true')
    await expect(studentsSwitch).toHaveAttribute('aria-checked', 'true')
    await expect(adminsSwitch).toHaveAttribute('aria-checked', 'true')

    await landingSwitch.click()
    await studentsSwitch.click()

    await page.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect.poll(() => saved.landingEnabled).toBe(false)
    await expect.poll(() => saved.studentsEnabled).toBe(false)
    await expect.poll(() => saved.adminsEnabled).toBe(true)

    await page.reload()
    await page.getByRole('button', { name: 'Configuración', exact: true }).first().click()
    await expect(page.getByRole('switch', { name: 'Clicky.Landing.Enabled' })).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByRole('switch', { name: 'Clicky.Students.Enabled' })).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByRole('switch', { name: 'Clicky.Admins.Enabled' })).toHaveAttribute('aria-checked', 'true')
  })
})
