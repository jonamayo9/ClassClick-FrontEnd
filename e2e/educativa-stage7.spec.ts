import { expect, test, type Page } from '@playwright/test'

const env = process.env
const apiBase = env.E2E_API_URL || 'https://localhost:7117'

async function login(page: Page, email?: string, password?: string) {
  if (!email || !password) return false
  await page.goto('/login')
  await page.getByPlaceholder('Usuario, DNI o email').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: /ingresar|iniciar sesión/i }).click()
  await page.waitForLoadState('networkidle')
  return true
}

async function token(page: Page) {
  return page.evaluate(() => localStorage.getItem('classclick_token'))
}

test.describe('Educativa Stage 7 — portales', () => {
  test('sesión expirada / no autenticada redirige al login', async ({ page }) => {
    await page.context().clearCookies()
    await page.goto('/educativa/demo/finanzas')
    await expect(page).toHaveURL(/\/login/)
  })

  test('token inválido redirige al login', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('classclick_token', 'token-invalido')
      localStorage.setItem('classclick_user', JSON.stringify({ id: 'x', email: 'x@x.test', systemRole: 'Student' }))
    })
    await page.goto('/estudiante')
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 })
  })

  test('alumno: recorrido completo de su portal', async ({ page }) => {
    const email = env.E2E_STUDENT_EMAIL
    test.skip(!email, 'Requiere E2E_STUDENT_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_STUDENT_PASSWORD)
    const slug = env.E2E_STUDENT_SLUG || 'e2e-educativa'

    await page.goto('/estudiante')
    await expect(page.getByText('Portal del alumno')).toBeVisible()
    await expect(page.getByText('Tareas pendientes')).toBeVisible()

    await page.goto('/estudiante/academico')
    await expect(page.getByText(/Materias, notas y exámenes/i)).toBeVisible()

    await page.goto('/estudiante/biblioteca')
    await expect(page.getByRole('heading', { name: 'Biblioteca' })).toBeVisible()
    await expect(page.getByText('Material E2E')).toBeVisible()

    await page.goto('/estudiante/tareas')
    await expect(page.getByRole('heading', { name: /Tareas y actividades/i })).toBeVisible()
    await expect(page.getByText('Tarea E2E')).toBeVisible()

    await page.goto('/estudiante/calendario')
    await expect(page.getByRole('heading', { name: /calendario/i })).toBeVisible()

    await page.goto('/estudiante/trayectoria')
    await expect(page.getByRole('heading', { name: /Trayectoria académica/i })).toBeVisible()
    await expect(page.getByText('Plan E2E')).toBeVisible()

    await page.goto('/estudiante/certificaciones')
    await expect(page.getByRole('heading', { name: /Certificaciones/i }).first()).toBeVisible()

    await page.goto('/estudiante/pagos')
    await expect(page.getByRole('heading', { name: /Pagos/i }).first()).toBeVisible()

    await page.goto('/estudiante/mensajes')
    await expect(page.getByRole('heading', { name: /Mensajes/i }).first()).toBeVisible()

    // Aislamiento: el alumno no puede consultar el portal familiar de otro alumno.
    const jwt = await token(page)
    const forbidden = await page.request.get(`${apiBase}/api/educativa/family/${slug}/children`, {
      headers: { Authorization: `Bearer ${jwt}` },
    })
    expect([401, 403]).toContain(forbidden.status())
  })

  test('familia: hijos, permisos, documentos, autorizaciones y pagos', async ({ page }) => {
    const email = env.E2E_FAMILY_EMAIL
    test.skip(!email, 'Requiere E2E_FAMILY_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_FAMILY_PASSWORD)
    const slug = env.E2E_FAMILY_SLUG || 'e2e-educativa'

    await page.goto(`/familia/${slug}`)
    await expect(page.getByText(/Portal de familias|mis alumnos/i).first()).toBeVisible()

    // Obtener un hijo real del vínculo.
    const jwt = await token(page)
    const childrenRes = await page.request.get(`${apiBase}/api/educativa/family/${slug}/children`, {
      headers: { Authorization: `Bearer ${jwt}` },
    })
    expect(childrenRes.status()).toBe(200)
    const children = await childrenRes.json()
    expect(children.length).toBeGreaterThan(0)
    const childId = children[0].studentUserId

    await page.goto(`/familia/${slug}/alumno/${childId}`)
    await expect(page.getByRole('heading', { name: /Alumno|Hermano/i }).first()).toBeVisible()
    await expect(page.getByText(/Calificaciones|Asistencia/i).first()).toBeVisible()

    await page.goto(`/familia/${slug}/alumno/${childId}/calendario`)
    await expect(page.getByRole('heading', { name: /calendario/i })).toBeVisible()

    await page.goto(`/familia/${slug}/alumno/${childId}/trayectoria`)
    await expect(page.getByRole('heading', { name: /Trayectoria académica/i })).toBeVisible()

    await page.goto(`/familia/${slug}/documentos`)
    await expect(page.getByRole('heading', { name: /Documentación familiar/i })).toBeVisible()

    await page.goto(`/familia/${slug}/autorizaciones`)
    await expect(page.getByRole('heading', { name: /Autorizaciones/i })).toBeVisible()

    await page.goto(`/familia/${slug}/pagos`)
    await expect(page.getByText(/Cuotas y pagos familiares/i)).toBeVisible()
    await expect(page.getByText(/Pagar seleccionadas con Mercado Pago/i)).toBeVisible()

    await page.goto(`/familia/${slug}/tramites`)
    await expect(page.getByRole('heading', { name: /Trámites y solicitudes/i })).toBeVisible()

    await page.goto(`/familia/${slug}/mensajes`)
    await expect(page.getByRole('heading', { name: /Mensajes/i }).first()).toBeVisible()
  })

  test('familia sin CanPay no puede iniciar pagos', async ({ page }) => {
    const email = env.E2E_FAMILY_NOPAY_EMAIL
    test.skip(!email, 'Requiere E2E_FAMILY_NOPAY_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_FAMILY_NOPAY_PASSWORD)
    const slug = env.E2E_FAMILY_NOPAY_SLUG || 'e2e-educativa'

    await page.goto(`/familia/${slug}/pagos`)
    await expect(page.getByText(/Sin permiso de pago/i).first()).toBeVisible()

    const jwt = await token(page)
    const childrenRes = await page.request.get(`${apiBase}/api/educativa/family/${slug}/children`, {
      headers: { Authorization: `Bearer ${jwt}` },
    })
    const children = await childrenRes.json()
    const child = children.find((c: { canPay?: boolean }) => c.canPay === false)
    expect(child).toBeTruthy()
    const obligations = await page.request.get(
      `${apiBase}/api/educativa/family/${slug}/children/${child.studentUserId}/obligations`,
      { headers: { Authorization: `Bearer ${jwt}` } },
    )
    expect(obligations.status()).toBe(200)
    const rows = await obligations.json()
    if (rows.length > 0) {
      const attempt = await page.request.post(
        `${apiBase}/api/educativa/family/${slug}/obligations/grouped/mercadopago/checkout`,
        {
          headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
          data: { obligationIds: [rows[0].id] },
        },
      )
      expect([400, 401, 403, 409]).toContain(attempt.status())
    }
  })

  test('docente: biblioteca, tareas, calendario y clases', async ({ page }) => {
    const email = env.E2E_TEACHER_EMAIL
    test.skip(!email, 'Requiere E2E_TEACHER_EMAIL/PASSWORD.')
    await login(page, email, env.E2E_TEACHER_PASSWORD)

    await page.goto('/docente')
    await expect(page.getByText(/Mi espacio académico/i)).toBeVisible()

    await page.goto('/docente/biblioteca')
    await expect(page.getByRole('heading', { name: /Biblioteca educativa/i })).toBeVisible()
    await expect(page.getByText('Material E2E')).toBeVisible()

    await page.goto('/docente/tareas')
    await expect(page.getByRole('heading', { name: /Tareas y entregas/i })).toBeVisible()
    await expect(page.getByText('Tarea E2E')).toBeVisible()

    await page.goto('/docente/calendario')
    await expect(page.getByRole('heading', { name: /calendario/i })).toBeVisible()

    await page.goto('/docente/asistencia')
    await expect(page.getByText(/Mis clases/i).first()).toBeVisible()

    await page.goto('/docente/mensajes')
    await expect(page.getByRole('heading', { name: /Mensajes/i }).first()).toBeVisible()
  })

  test('docente sin asignación no ve materiales de otros docentes', async ({ page }) => {
    const email = env.E2E_TEACHER_NOASSIGN_EMAIL
    test.skip(!email, 'Requiere E2E_TEACHER_NOASSIGN_EMAIL/PASSWORD.')
    await login(page, email, env.E2E_TEACHER_NOASSIGN_PASSWORD)

    await page.goto('/docente/biblioteca')
    await expect(page.getByText('Material E2E')).toHaveCount(0)
  })

  test('administración: recorrido de gestión', async ({ page }) => {
    const email = env.E2E_ADMIN_EMAIL
    test.skip(!email, 'Requiere E2E_ADMIN_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_ADMIN_PASSWORD)
    const slug = env.E2E_ADMIN_SLUG || 'e2e-educativa'
    await page.goto(`/educativa/${slug}/biblioteca`)
    await expect(page.getByRole('heading', { name: /Biblioteca educativa/i })).toBeVisible()

    await page.goto(`/educativa/${slug}/tareas`)
    await expect(page.getByRole('heading', { name: /Tareas y entregas/i })).toBeVisible()

    await page.goto(`/educativa/${slug}/eventos`)
    await expect(page.getByRole('heading', { name: /Eventos institucionales/i })).toBeVisible()

    await page.goto(`/educativa/${slug}/calendario`)
    await expect(page.getByRole('heading', { name: /Calendario institucional/i })).toBeVisible()

    await page.goto(`/educativa/${slug}/finanzas`)
    await expect(page.getByRole('heading', { name: /Finanzas/i })).toBeVisible()

    await page.goto(`/educativa/${slug}/alumnos`)
    await expect(page.getByRole('heading', { name: /Alumnos/i }).first()).toBeVisible()

    await page.goto(`/educativa/${slug}/commissions`)
    await expect(page.getByRole('heading', { name: /Comisiones/i }).first()).toBeVisible()

    await page.goto(`/educativa/${slug}/certificaciones`)
    await expect(page.getByRole('heading', { name: /Certificaciones/i }).first()).toBeVisible()

    await page.goto(`/educativa/${slug}/comunicaciones`)
    await expect(page.getByRole('heading', { name: /Comunicaciones/i }).first()).toBeVisible()

    await page.goto(`/educativa/${slug}/permissions`)
    await expect(page.getByRole('heading', { name: /Permisos/i }).first()).toBeVisible()

    // Institución incorrecta: el mismo admin no puede operar otro slug.
    const jwt = await token(page)
    const wrong = await page.request.get(`${apiBase}/api/educativa/otra-institucion/academic/subjects`, {
      headers: { Authorization: `Bearer ${jwt}` },
    })
    expect([401, 403, 404]).toContain(wrong.status())
  })

  test('SuperAdmin global accede al panel sin afectar roles institucionales', async ({ page }) => {
    const email = env.E2E_SUPER_EMAIL
    test.skip(!email, 'Requiere E2E_SUPER_EMAIL/PASSWORD.')
    await login(page, email, env.E2E_SUPER_PASSWORD)
    await page.goto('/superadmin')
    await expect(page.getByRole('heading', { name: /Dashboard general/i }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Empresas/i }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Usuarios y admins/i }).first()).toBeVisible()
  })

  test('administrador restringido por sede inicia sesión y ve su institución', async ({ page }) => {
    const email = env.E2E_RESTRICTED_EMAIL
    test.skip(!email, 'Requiere E2E_RESTRICTED_EMAIL/PASSWORD/SLUG.')
    await login(page, email, env.E2E_RESTRICTED_PASSWORD)
    const slug = env.E2E_RESTRICTED_SLUG || 'e2e-educativa'
    await page.goto(`/educativa/${slug}`)
    await expect(page.getByText(/E2E Educativa/i).first()).toBeVisible()
  })
})
