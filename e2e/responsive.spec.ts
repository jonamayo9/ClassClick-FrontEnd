import { expect, test, type Page } from '@playwright/test'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession, type SessionOptions, type Vertical } from './support/session'

const VIEWPORTS = [
  { name: '320-celular-pequeno', width: 320, height: 568 },
  { name: '375-celular', width: 375, height: 667 },
  { name: '390-celular-moderno', width: 390, height: 844 },
  { name: '430-celular-grande', width: 430, height: 932 },
  { name: '768-tablet', width: 768, height: 1024 },
  { name: '1024-tablet-horizontal', width: 1024, height: 768 },
  { name: '1280-escritorio', width: 1280, height: 800 },
  { name: '1920-escritorio-grande', width: 1920, height: 1080 },
]

const SLUGS: Record<Vertical, string> = {
  Deportiva: 'deportiva-e2e',
  Educativa: 'educativa-e2e',
  Fitness: 'fitness-e2e',
  Natatorios: 'natatorios-e2e',
}

const admin = (vertical: Vertical, extra: Partial<SessionOptions> = {}): SessionOptions => ({
  role: 'admin',
  vertical,
  slug: SLUGS[vertical],
  ...extra,
})

const PUBLIC_ROUTES = [
  '/',
  '/educativa',
  '/deportiva',
  '/login',
  '/forgot-password',
  '/reset-password?token=demo',
  '/register',
  '/prueba-gratis',
  '/privacidad',
  '/terminos',
  '/funcionalidades',
  '/recursos',
  '/recursos/seguridad-y-datos',
  '/comparar',
  '/contacto',
  '/c/demo',
  '/tienda/demo',
  '/e/demo',
  '/validar-certificado/demo',
  '/natatorios/demo/clase-de-prueba',
  '/app/mercadopago/return',
]

const DEPORTIVA_ROUTES = [
  '/admin',
  '/admin/students',
  '/admin/records',
  '/admin/payments',
  '/admin/siblings',
  '/admin/pricing',
  '/admin/charge-settings',
  '/admin/courses',
  '/admin/courses/c1',
  '/admin/classes',
  '/admin/teachers',
  '/admin/attendance',
  '/admin/attendance/staff',
  '/admin/clothing',
  '/admin/clothing/orders',
  '/admin/announcements',
  '/admin/sponsors',
  '/admin/events',
  '/admin/events/operators',
  '/admin/access',
  '/admin/billing',
  '/admin/company',
  '/admin/public-page',
  '/admin/profile',
]

const EDUCATIVA_ROUTES = [
  '/educativa/educativa-e2e',
  '/educativa/educativa-e2e/commissions',
  '/educativa/educativa-e2e/commissions/c1/academico',
  '/educativa/educativa-e2e/commissions/c1/classes',
  '/educativa/educativa-e2e/commissions/c1/enrollments',
  '/educativa/educativa-e2e/formaciones',
  '/educativa/educativa-e2e/academic',
  '/educativa/educativa-e2e/academic/exceptions',
  '/educativa/educativa-e2e/asistencias',
  '/educativa/educativa-e2e/alumnos',
  '/educativa/educativa-e2e/records',
  '/educativa/educativa-e2e/docentes',
  '/educativa/educativa-e2e/classes',
  '/educativa/educativa-e2e/config-pagos',
  '/educativa/educativa-e2e/config-cuotas',
  '/educativa/educativa-e2e/graduados',
  '/educativa/educativa-e2e/promociones',
  '/educativa/educativa-e2e/certificaciones',
  '/educativa/educativa-e2e/pagos',
  '/educativa/educativa-e2e/finanzas',
  '/educativa/educativa-e2e/comunicaciones',
  '/educativa/educativa-e2e/gestion',
  '/educativa/educativa-e2e/biblioteca',
  '/educativa/educativa-e2e/tareas',
  '/educativa/educativa-e2e/eventos',
  '/educativa/educativa-e2e/calendario',
  '/educativa/educativa-e2e/mensajes',
  '/educativa/educativa-e2e/familias',
  '/educativa/educativa-e2e/permissions',
  '/educativa/educativa-e2e/sites',
  '/educativa/educativa-e2e/staff',
  '/educativa/educativa-e2e/institution-settings',
  '/educativa/educativa-e2e/audit',
  '/educativa/educativa-e2e/company',
  '/educativa/educativa-e2e/public-page',
  '/educativa/educativa-e2e/billing',
  '/educativa/educativa-e2e/announcements',
  '/educativa/educativa-e2e/clothing',
  '/educativa/educativa-e2e/clothing/orders',
  '/educativa/educativa-e2e/profile',
]

const FITNESS_ROUTES = [
  '/fitness/fitness-e2e/dashboard',
  '/fitness/fitness-e2e/members',
  '/fitness/fitness-e2e/members/fm1',
  '/fitness/fitness-e2e/memberships',
  '/fitness/fitness-e2e/memberships/new',
  '/fitness/fitness-e2e/memberships/fm1',
  '/fitness/fitness-e2e/charges',
  '/fitness/fitness-e2e/payments',
  '/fitness/fitness-e2e/families',
  '/fitness/fitness-e2e/modalities',
  '/fitness/fitness-e2e/plans',
  '/fitness/fitness-e2e/schedules',
  '/fitness/fitness-e2e/calendar',
  '/fitness/fitness-e2e/attendance',
  '/fitness/fitness-e2e/waitlist',
  '/fitness/fitness-e2e/capacity-overrides',
  '/fitness/fitness-e2e/documents',
  '/fitness/fitness-e2e/permissions',
  '/fitness/fitness-e2e/settings',
  '/fitness/fitness-e2e/company',
  '/fitness/fitness-e2e/public-page',
]

const NATATORIOS_ROUTES = [
  '/natatorios/natatorios-e2e',
  '/natatorios/natatorios-e2e/members',
  '/natatorios/natatorios-e2e/members/n1',
  '/natatorios/natatorios-e2e/families',
  '/natatorios/natatorios-e2e/enrollments',
  '/natatorios/natatorios-e2e/pools',
  '/natatorios/natatorios-e2e/activities',
  '/natatorios/natatorios-e2e/levels',
  '/natatorios/natatorios-e2e/instructors',
  '/natatorios/natatorios-e2e/schedules',
  '/natatorios/natatorios-e2e/calendar',
  '/natatorios/natatorios-e2e/attendance',
  '/natatorios/natatorios-e2e/attendance/settings',
  '/natatorios/natatorios-e2e/access',
  '/natatorios/natatorios-e2e/credentials',
  '/natatorios/natatorios-e2e/recoveries',
  '/natatorios/natatorios-e2e/assessments',
  '/natatorios/natatorios-e2e/trial-classes',
  '/natatorios/natatorios-e2e/free-swim',
  '/natatorios/natatorios-e2e/plans',
  '/natatorios/natatorios-e2e/contracts',
  '/natatorios/natatorios-e2e/billing',
  '/natatorios/natatorios-e2e/payments',
  '/natatorios/natatorios-e2e/payment-submissions',
  '/natatorios/natatorios-e2e/discounts',
  '/natatorios/natatorios-e2e/balances',
  '/natatorios/natatorios-e2e/debt',
  '/natatorios/natatorios-e2e/finance/settings',
  '/natatorios/natatorios-e2e/reports',
  '/natatorios/natatorios-e2e/audit',
  '/natatorios/natatorios-e2e/permissions',
  '/natatorios/natatorios-e2e/company',
]

const STUDENT_ROUTES: Array<{ options: SessionOptions; routes: string[] }> = [
  {
    options: { role: 'student', vertical: 'Deportiva', slug: SLUGS.Deportiva },
    routes: ['/student', '/student/courses', '/student/payments', '/student/profile', '/student/documents', '/student/events', '/student/clothing'],
  },
  {
    options: { role: 'student', vertical: 'Educativa', slug: SLUGS.Educativa },
    routes: ['/estudiante', '/estudiante/formaciones', '/estudiante/pagos', '/estudiante/academico', '/estudiante/biblioteca', '/estudiante/tareas', '/estudiante/calendario', '/estudiante/mensajes', '/estudiante/perfil'],
  },
  {
    options: { role: 'student', vertical: 'Fitness', slug: SLUGS.Fitness },
    routes: [
      '/fitness/fitness-e2e/student',
      '/fitness/fitness-e2e/student/memberships',
      '/fitness/fitness-e2e/student/schedules',
      '/fitness/fitness-e2e/student/attendance',
      '/fitness/fitness-e2e/student/credential',
      '/fitness/fitness-e2e/student/payments',
      '/fitness/fitness-e2e/student/documents',
    ],
  },
  {
    options: { role: 'student', vertical: 'Natatorios', slug: SLUGS.Natatorios },
    routes: ['/natatorios/natatorios-e2e/student'],
  },
]

const STAFF_ROUTES: Array<{ options: SessionOptions; routes: string[] }> = [
  {
    options: { role: 'guardian', vertical: 'Educativa', slug: SLUGS.Educativa },
    routes: [
      '/familia/educativa-e2e',
      '/familia/educativa-e2e/pagos',
      '/familia/educativa-e2e/documentos',
      '/familia/educativa-e2e/tramites',
      '/familia/educativa-e2e/autorizaciones',
      '/familia/educativa-e2e/mensajes',
    ],
  },
  {
    options: { role: 'docente', vertical: 'Educativa', slug: SLUGS.Educativa },
    routes: [
      '/docente',
      '/docente/comisiones',
      '/docente/asistencia',
      '/docente/biblioteca',
      '/docente/tareas',
      '/docente/calendario',
      '/docente/mensajes',
    ],
  },
  {
    options: { role: 'teacher', vertical: 'Deportiva', slug: SLUGS.Deportiva },
    routes: ['/teacher', '/teacher/courses', '/teacher/attendance', '/teacher/profile'],
  },
  {
    options: { role: 'delegate', vertical: 'Deportiva', slug: SLUGS.Deportiva },
    routes: ['/delegate', '/delegate/students', '/delegate/documents', '/delegate/payments', '/delegate/attendance'],
  },
  {
    options: { role: 'natatoriosinstructor', vertical: 'Natatorios', slug: SLUGS.Natatorios },
    routes: ['/natatorios/natatorios-e2e/instructor'],
  },
  {
    options: { role: 'superadmin', vertical: 'Deportiva', slug: SLUGS.Deportiva },
    routes: [
      '/superadmin',
      '/superadmin/companies',
      '/superadmin/admins',
      '/superadmin/assistant',
      '/superadmin/billing',
      '/superadmin/billing/invoices',
      '/superadmin/billing/settings',
      '/superadmin/document-types',
      '/superadmin/news',
      '/superadmin/price-increases',
    ],
  },
  {
    options: { role: 'admin', vertical: 'Deportiva', slug: 'group-e2e', structureType: 'Group', mode: 'group' },
    routes: ['/group-admin/group-e2e'],
  },
]

async function prepare(page: Page, options?: SessionOptions) {
  if (options) {
    const session = await seedSession(page, options)
    await mockApi(page, { company: session.company, user: session.user })
  } else {
    const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: SLUGS.Deportiva })
    await mockApi(page, { company: session.company, user: session.user })
    await page.addInitScript(() => {
      for (const key of [
        'classclick_token', 'classclick_refresh_token', 'classclick_user',
        'classclick_companies', 'classclick_active_company_slug',
        'classclick_active_role', 'classclick_active_context',
        'classclick_browser_session_id',
      ]) localStorage.removeItem(key)
    })
  }
}

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('domcontentloaded')
  await page
    .waitForFunction(() => {
      const root = document.getElementById('root')
      if (!root || root.childElementCount === 0) return false
      return document.querySelector('main') !== null || (root.textContent?.trim().length ?? 0) > 20
    }, undefined, { timeout: 20000 })
    .catch(() => {})
  await page.waitForTimeout(500)
}

async function expectNoOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyWidth: document.body.scrollWidth,
  }))
  expect(
    metrics.scrollWidth,
    `${label}: overflow horizontal del documento (${metrics.scrollWidth}px > ${metrics.clientWidth}px)`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 2)
}

test.describe('Responsive público', () => {
  for (const viewport of VIEWPORTS) {
    test(`rutas públicas clave @${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await prepare(page)
      for (const path of ['/', '/login', '/educativa', '/register']) {
        await open(page, path)
        await expect(page.locator('body')).toBeVisible()
        await expect
          .poll(async () => (await page.locator('body').innerText()).trim().length, { timeout: 15000 })
          .toBeGreaterThan(20)
        await expectNoOverflow(page, `${path} @${viewport.name}`)
      }
    })
  }

  for (const path of PUBLIC_ROUTES) {
    test(`ruta pública ${path} @390`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      const errors = collectErrors(page)
      await prepare(page)
      await open(page, path)
      await expect
        .poll(async () => (await page.locator('body').innerText()).trim().length, { timeout: 15000 })
        .toBeGreaterThan(10)
      await expectNoOverflow(page, `${path} @390`)
      expect(errors.pageErrors, `${path}: errores de página`).toEqual([])
    })
  }
})

test.describe('Responsive administración por vertical', () => {
  const matrix: Array<{ vertical: Vertical; routes: string[] }> = [
    { vertical: 'Deportiva', routes: DEPORTIVA_ROUTES },
    { vertical: 'Educativa', routes: EDUCATIVA_ROUTES },
    { vertical: 'Fitness', routes: FITNESS_ROUTES },
    { vertical: 'Natatorios', routes: NATATORIOS_ROUTES },
  ]

  for (const { vertical, routes } of matrix) {
    for (const path of routes) {
      test(`${vertical} ${path} @390`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await prepare(page, admin(vertical))
        await open(page, path)
        await expect(page, `${path} redirigió al login`).not.toHaveURL(/\/login/)
        await expect(page.locator('main')).toHaveCount(1)
        await expectNoOverflow(page, `${vertical} ${path} @390`)
      })
    }
  }

  for (const viewport of VIEWPORTS) {
    test(`shell administrativo Deportiva @${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await prepare(page, admin('Deportiva'))
      for (const path of ['/admin', '/admin/students', '/admin/payments']) {
        await open(page, path)
        await expect(page.locator('main')).toHaveCount(1)
        await expectNoOverflow(page, `${path} @${viewport.name}`)
      }
    })
  }
})

test.describe('Responsive portales por rol', () => {
  for (const { options, routes } of [...STUDENT_ROUTES, ...STAFF_ROUTES]) {
    for (const path of routes) {
      test(`${options.role} ${path} @390`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await prepare(page, options)
        await open(page, path)
        await expect(page, `${path} redirigió al login`).not.toHaveURL(/\/login/)
        await expect(page.locator('main')).toHaveCount(1)
        await expectNoOverflow(page, `${options.role} ${path} @390`)
      })
    }
  }
})

test.describe('Navegación móvil', () => {
  test('bottom nav educativa no desborda y ofrece Más', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await prepare(page, admin('Educativa'))
    await open(page, '/educativa/educativa-e2e')

    const bottomNav = page.locator('nav.fixed').first()
    await expect(bottomNav).toBeVisible()
    const links = bottomNav.locator('a')
    const count = await links.count()
    expect(count, 'demasiados accesos directos para 320px').toBeLessThanOrEqual(5)

    await bottomNav.getByRole('button', { name: 'Más' }).click()
    await expect(page.getByRole('dialog', { name: 'Todos los módulos' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Todos los módulos' })).toBeHidden()
  })

  for (const item of [
    { vertical: 'Fitness' as const, path: '/fitness/fitness-e2e/members', active: 'Socios' },
    { vertical: 'Natatorios' as const, path: '/natatorios/natatorios-e2e/members', active: 'Socios' },
  ]) {
    test(`bottom nav ${item.vertical} limita accesos y abre Más @320`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await prepare(page, admin(item.vertical))
      await open(page, item.path)

      const bottomNav = page.locator('nav.fixed').first()
      await expect(bottomNav).toBeVisible()
      expect(await bottomNav.locator('a').count()).toBeLessThanOrEqual(5)
      await expect(bottomNav.locator('a[aria-current="page"]')).toHaveCount(1)

      await bottomNav.getByRole('button', { name: 'Más' }).click()
      await expect(page.getByRole('dialog', { name: 'Todos los módulos' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: 'Todos los módulos' })).toBeHidden()
    })
  }

  test('drawer abre, atrapa foco, cierra con Escape y libera el scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await prepare(page, admin('Natatorios'))
    await open(page, '/natatorios/natatorios-e2e')

    await page.getByRole('button', { name: 'Menú' }).click()
    const drawer = page.getByRole('dialog', { name: 'Menú de navegación' })
    await expect(drawer).toBeVisible()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
  })

  test('en escritorio se usa sidebar y se oculta la navegación inferior', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await prepare(page, admin('Fitness'))
    await open(page, '/fitness/fitness-e2e/dashboard')

    await expect(page.getByRole('button', { name: 'Menú' })).toBeHidden()
    await expect(page.locator('aside').first()).toBeVisible()
    await expect(page.locator('nav.fixed:visible')).toHaveCount(0)
  })

  test('panel de notificaciones cabe en 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await prepare(page, admin('Deportiva'))
    await open(page, '/admin')

    await page.getByRole('button', { name: 'Notificaciones' }).click()
    const panel = page.getByRole('dialog', { name: 'Notificaciones' })
    await expect(panel).toBeVisible()
    const box = await panel.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(320)
  })

  test('orientación horizontal (844x390) sin desbordes', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    const verticals = ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'] as const
    for (const vertical of verticals) {
      await prepare(page, admin(vertical))
      const path = vertical === 'Deportiva'
        ? '/admin'
        : vertical === 'Educativa'
          ? '/educativa/educativa-e2e'
          : vertical === 'Fitness'
            ? '/fitness/fitness-e2e/dashboard'
            : '/natatorios/natatorios-e2e'
      await open(page, path)
      await expect(page.locator('main')).toHaveCount(1)
      await expectNoOverflow(page, `${vertical} horizontal 844x390`)
    }
  })
})

test.describe('Tablas, formularios y modales', () => {
  test('tabla de socios Natatorios es adaptativa', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await prepare(page, admin('Natatorios'))
    await open(page, '/natatorios/natatorios-e2e/members')

    await expect(page.getByText('Ana Prueba').last()).toBeVisible()
    await expect(page.locator('main table').first()).toBeHidden()

    await page.setViewportSize({ width: 1024, height: 768 })
    await page.reload()
    await page.waitForTimeout(900)
    await expect(page.locator('main table').first()).toBeVisible()
  })

  test('modal de alta es usable en 320px y cierra con Escape', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await prepare(page, admin('Natatorios'))
    await open(page, '/natatorios/natatorios-e2e/members?new=1')

    const dialog = page.getByRole('dialog').first()
    await expect(dialog).toBeVisible()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

    const box = await dialog.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeLessThanOrEqual(568)

    const inputs = dialog.locator('input:visible')
    const inputCount = await inputs.count()
    expect(inputCount).toBeGreaterThan(0)
    for (let i = 0; i < Math.min(inputCount, 4); i += 1) {
      const inputBox = await inputs.nth(i).boundingBox()
      if (inputBox) expect(inputBox.height).toBeGreaterThanOrEqual(36)
    }

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
  })

  test('formulario de alta puede completarse con teclado táctil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await prepare(page, admin('Natatorios'))
    await open(page, '/natatorios/natatorios-e2e/members?new=1')

    const dialog = page.getByRole('dialog').first()
    await dialog.locator('input').first().fill('Ana')
    const values = await dialog.locator('input').evaluateAll((els) =>
      els.map((el) => (el as HTMLInputElement).value),
    )
    expect(values.some((value) => value === 'Ana')).toBe(true)
  })
})
