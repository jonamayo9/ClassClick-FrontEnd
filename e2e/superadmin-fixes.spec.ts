import { expect, test, type Page } from '@playwright/test'
import { seedSession } from './support/session'

const companies = [
  {
    id: 'company-demo',
    name: 'Club Atlético Deportivo y Social con Nombre Muy Largo para Probar Mobile',
    slug: 'club-atletico-largo',
    isActive: true,
    operationalStatus: 'Active',
    structureType: 'Individual',
    vertical: 'Deportiva',
    createdAtUtc: new Date().toISOString(),
  },
  {
    id: 'company-group',
    name: 'Grupo Educativo del Sur',
    slug: 'grupo-educativo',
    isActive: true,
    operationalStatus: 'Configuration',
    structureType: 'Group',
    vertical: null,
    createdAtUtc: new Date().toISOString(),
  },
]

interface MockState {
  admins: Array<Record<string, unknown>>
  students: Array<Record<string, unknown>>
  invoices: Array<Record<string, unknown>>
  modules: Record<string, boolean>
  storageFiles: Array<Record<string, unknown>>
  requests: Array<{ method: string; path: string; body: unknown }>
  cancelled: boolean
  deleteJobStatus: 'Pending' | 'Processing' | 'Completed' | 'Failed'
  deleteJobStage: string
  deleteJobDetail: string
  deleteJobStageProcessed: number
  deleteJobStageTotal: number
}

function initialState(): MockState {
  return {
    admins: [
      {
        id: 'admin-1',
        email: 'ana.admin@example.test',
        firstName: 'Ana',
        lastName: 'Administradora',
        isActive: true,
        isSuperAdmin: false,
        systemRole: 'Admin',
        createdAtUtc: new Date().toISOString(),
        companies: [{ companyId: 'company-demo', companyName: companies[0].name }],
      },
      {
        id: 'admin-2',
        email: 'beto.admin@example.test',
        firstName: 'Beto',
        lastName: 'Gestor',
        isActive: false,
        isSuperAdmin: false,
        systemRole: 'Admin',
        createdAtUtc: new Date().toISOString(),
        companies: [
          { companyId: 'company-demo', companyName: companies[0].name },
          { companyId: 'company-group', companyName: companies[1].name },
        ],
      },
    ],
    students: [
      {
        id: 'student-1',
        email: 'alumno1@example.test',
        firstName: 'Lucía',
        lastName: 'Alumna',
        isActive: true,
        companies: [{ companyId: 'company-demo', companyName: companies[0].name }],
      },
      {
        id: 'student-2',
        email: 'alumno2@example.test',
        firstName: 'Mateo',
        lastName: 'Alumno',
        isActive: true,
        companies: [{ companyId: 'company-demo', companyName: companies[0].name }],
      },
    ],
    invoices: [
      {
        id: 'invoice-1',
        companyId: 'company-demo',
        companyName: companies[0].name,
        periodYear: 2026,
        periodMonth: 12,
        period: '12/2026',
        invoiceNumber: 'CC-NOPROOF-1',
        description: 'Cuota mensual',
        amount: 45000,
        totalAmount: 45000,
        basePrice: 45000,
        includedUsers: 10,
        billableUsers: 10,
        extraUsers: 0,
        extraChargeMode: 'PerUser',
        extraUserPrice: 0,
        extraFixedAmount: 0,
        baseAmount: 45000,
        extraAmount: 0,
        lateWeeks: 0,
        lateFeePercentage: 0,
        lateFeeAmount: 0,
        amountWithLateFee: 45000,
        lateFeeLabel: null,
        currency: 'ARS',
        billingMode: 1,
        status: 'Pending',
        issuedAtUtc: new Date().toISOString(),
        dueDateUtc: new Date(Date.now() + 10 * 86400000).toISOString(),
        paidAtUtc: null,
        paymentMethod: null,
        paymentReference: null,
        notes: null,
        createdBy: null,
        isAutomatic: true,
        createdAtUtc: new Date().toISOString(),
        cancelledAtUtc: null,
        cancelledByUserId: null,
        hasPaymentProof: false,
        paymentProofStatus: null,
        paymentProofSubmittedAtUtc: null,
        paymentProofReviewedAtUtc: null,
        paymentProofReviewNote: null,
        paymentProofTotalExpected: null,
      },
    ],
    modules: { payments: true, documents: true, access: false, clothing: true, matches: false },
    storageFiles: [
      {
        fileId: 'file-1',
        companyId: 'company-demo',
        companyName: companies[0].name,
        studentId: 'student-1',
        studentName: 'Lucía Alumna',
        studentEmail: 'alumno1@example.test',
        documentTypeName: 'DNI frente',
        fileName: 'dni-frente.png',
        blobName: 'company-company-demo/student-student-1/assignment-1/dni-frente.png',
        mimeType: 'image/png',
        sizeBytes: 2048,
        isCurrent: true,
        isDeletedFromStorage: false,
        uploadedAtUtc: new Date().toISOString(),
      },
    ],
    requests: [],
    cancelled: false,
    deleteJobStatus: 'Completed',
    deleteJobStage: 'completed',
    deleteJobDetail: 'Eliminación finalizada: 2 alumnos procesados.',
    deleteJobStageProcessed: 1,
    deleteJobStageTotal: 1,
  }
}

async function seedSuperAdmin(page: Page, dark = false) {
  await seedSession(page, { role: 'superadmin', vertical: 'Deportiva', slug: 'superadmin-demo', name: 'ClassClick' })
  await page.addInitScript((isDark) => {
    localStorage.removeItem('classclick_companies')
    localStorage.removeItem('classclick_active_company_slug')
    localStorage.setItem('classclick_active_role', 'superadmin')
    localStorage.setItem('classclick_active_context', JSON.stringify({ companySlug: 'superadmin-demo', role: 'superadmin', mode: 'direct' }))
    if (isDark) localStorage.setItem('classclick_theme', 'dark')
    else localStorage.setItem('classclick_theme', 'light')
    const raw = localStorage.getItem('classclick_user')
    if (raw) {
      const user = JSON.parse(raw)
      localStorage.setItem('classclick_user', JSON.stringify({ ...user, companies: [] }))
    }
  }, dark)
}

async function mockApi(page: Page, state: MockState) {
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const method = request.method()

    if ((url.hostname === '127.0.0.1' || url.hostname === 'localhost') && !path.startsWith('/api/')) {
      return route.continue()
    }
    if (url.hostname === 'blob.test' || url.protocol === 'data:') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from([137, 80, 78, 71]) })
    }

    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    const body = (() => {
      try { return request.postDataJSON() } catch { return null }
    })()

    if (method !== 'GET') state.requests.push({ method, path, body })

    if (path === '/api/superadmin/admins' && method === 'GET') {
      if (url.searchParams.get('includeSuperAdmins') === 'true') {
        return json([{ id: 'sa-1', email: 'sa@example.test', firstName: 'Super', lastName: 'Admin', isActive: true, isSuperAdmin: true, systemRole: 'SuperAdmin', companies: [] }])
      }
      if (url.searchParams.get('role') === 'Student') return json(state.students)
      return json(state.admins)
    }
    if (path.startsWith('/api/superadmin/admins/') && method === 'DELETE') {
      const id = path.split('/')[4]
      state.admins = state.admins.filter((admin) => admin.id !== id)
      return route.fulfill({ status: 204 })
    }
    if (path.startsWith('/api/superadmin/admins/') && method === 'POST' && path.endsWith('/status')) {
      return json({})
    }
    if (path === '/api/superadmin/students' && method === 'GET') {
      const requestedPageSize = Number(url.searchParams.get('pageSize') ?? '20')
      return json({ items: state.students, total: state.students.length, page: 1, pageSize: requestedPageSize })
    }
    if (path === '/api/superadmin/students/export') {
      return route.fulfill({ status: 200, contentType: 'text/csv', body: 'id\n1' })
    }
    if (path === '/api/superadmin/bulk-jobs/students/delete' && method === 'POST') {
      return json({ id: 'job-delete-1', status: 'Pending', total: 2, processed: 0, succeeded: 0, failed: 0 }, 202)
    }
    if (path === '/api/superadmin/bulk-jobs/job-delete-1' && method === 'GET') {
      if (state.deleteJobStatus === 'Completed') {
        return json({
          id: 'job-delete-1', type: 'student_bulk_delete', status: 'Completed', total: 2, processed: 2, succeeded: 2, failed: 0,
          stage: 'completed', detail: state.deleteJobDetail, stageProcessed: 1, stageTotal: 1,
        })
      }
      if (state.deleteJobStatus === 'Failed') {
        return json({
          id: 'job-delete-1', type: 'student_bulk_delete', status: 'Failed', total: 2, processed: 2, succeeded: 0, failed: 2,
          stage: 'failed', detail: 'La eliminación falló y se revirtió completamente.', stageProcessed: 1, stageTotal: 1,
          lastError: 'Error de prueba',
        })
      }
      const isFilesStage = state.deleteJobStage === 'files'
      return json({
        id: 'job-delete-1', type: 'student_bulk_delete', status: state.deleteJobStatus,
        total: 2,
        processed: isFilesStage ? 2 : 0,
        succeeded: isFilesStage ? 2 : 0,
        failed: 0,
        stage: state.deleteJobStage,
        detail: state.deleteJobDetail,
        stageProcessed: state.deleteJobStageProcessed,
        stageTotal: state.deleteJobStageTotal,
      })
    }
    if (path === '/api/superadmin/companies/options') return json(companies)
    if (path === '/api/superadmin/companies/paged') {
      return json({ items: companies, total: companies.length, page: 1, pageSize: 15, totalCompanies: companies.length })
    }
    if (path === '/api/superadmin/natatorios/general-admin/pending') {
      return json({ items: [], totalCount: 0, totalPages: 0, page: 1, pageSize: 100 })
    }
    if (path === '/api/superadmin/companies/company-demo/detail') {
      return json({
        companyId: 'company-demo',
        name: companies[0].name,
        slug: 'club-atletico-largo',
        isActive: true,
        status: 'Active',
        vertical: 'Deportiva',
        structureType: 'Individual',
        parentCompanyId: null,
        parentCompanyName: null,
        childrenCount: 0,
        email: 'contacto@club.test',
        phone: '+54 11 5555-5555',
        whatsapp: '+54 11 5555-5555',
        description: 'Institución deportiva de prueba.',
        addressLine1: 'Avenida Siempre Viva 742',
        city: 'Buenos Aires',
        stateOrProvince: 'Buenos Aires',
        country: 'Argentina',
        postalCode: '1000',
        companySlugLanding: 'club-atletico',
        emailNotificationsEnabled: true,
        createdAtUtc: new Date().toISOString(),
        sitesCount: 2,
        activeMemberships: 12,
        membershipsByRole: { Admin: 1, Student: 10, Teacher: 1 },
        enabledModulesCount: 2,
        enabledModules: ['PAYMENTS', 'DOCUMENTS'],
        invoicesCount: 1,
        outstandingOriginalAmount: 45000,
        lastInvoiceAtUtc: new Date().toISOString(),
        exclusionsCount: 0,
        recentInvoices: [{ invoiceId: 'invoice-1', invoiceNumber: 'CC-NOPROOF-1', periodYear: 2026, periodMonth: 12, totalAmount: 45000, status: 'Pending', dueDateUtc: new Date().toISOString() }],
        generatedAtUtc: new Date().toISOString(),
      })
    }
    if (path === '/api/superadmin/companies/company-demo/clothing/modules' && method === 'GET') {
      return json({ companyId: 'company-demo', companyName: companies[0].name, modules: state.modules })
    }
    if (path === '/api/superadmin/companies/company-demo/clothing/modules' && method === 'PUT') {
      const incoming = (body as { modules?: Record<string, boolean> })?.modules ?? {}
      state.modules = Object.fromEntries(Object.entries(incoming).map(([key, value]) => [key.toLowerCase(), value]))
      return json({ companyId: 'company-demo', companyName: companies[0].name, modules: state.modules })
    }
    if (path === '/api/superadmin/billing/invoices' && method === 'GET') {
      return json({ items: state.invoices, total: state.invoices.length })
    }
    if (path === '/api/superadmin/billing/invoices/summary') {
      return json({ pendingProofs: 0, overdueInvoices: 0, paidThisMonth: 0, totalIssuedThisMonth: 45000 })
    }
    if (path === '/api/superadmin/billing/invoices/attention') {
      return json({
        pendingProofs: [],
        overdueInvoices: [{
          invoiceId: 'invoice-overdue-1',
          companyName: 'Empresa Demo',
          period: '11/2026',
          totalOriginal: 45000,
          totalExpected: 45000,
          dueDateUtc: new Date().toISOString(),
          daysOverdue: 5,
        }],
      })
    }
    if (path === '/api/superadmin/billing/invoices/invoice-1/cancel' && method === 'POST') {
      state.cancelled = true
      state.invoices = state.invoices.map((invoice) => invoice.id === 'invoice-1' ? { ...invoice, status: 'Cancelled' } : invoice)
      return json(state.invoices[0])
    }
    if (path === '/api/superadmin/storage/documents' && method === 'GET') {
      return json({
        provider: 'Azure Blob Storage',
        container: 'student-files',
        items: state.storageFiles,
        total: state.storageFiles.length,
        page: 1,
        pageSize: 20,
      })
    }
    if (path === '/api/superadmin/storage/documents/file-1/view') {
      return json({
        url: 'data:image/png;base64,iVBORw0KGgo=',
        fileName: 'dni-frente.png',
        contentType: 'image/png',
        blobName: state.storageFiles[0].blobName,
        isCanonical: false,
        expiresInMinutes: 15,
      })
    }
    if (path === '/api/superadmin/storage/documents/file-1/download') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from([137, 80, 78, 71]) })
    }
    if (path === '/api/superadmin/dashboard') {
      const now = new Date().toISOString()
      const invoice = {
        invoiceId: 'invoice-1', companyId: 'company-demo', companyName: 'Empresa Demo', invoiceNumber: 'CC-0001',
        periodYear: 2026, periodMonth: 12, totalAmount: 45000, currency: 'ARS', status: 'Pending',
        dueDateUtc: now, issuedAtUtc: now,
      }
      return json({
        totalCompanies: 2, activeCompanies: 2, groupCompanies: 1, childCompanies: 0, totalUsers: 14, activeUsers: 13,
        activeAdmins: 1, activeMemberships: 12, pendingBillingInvoices: 1, overdueBillingInvoices: 0, underReviewProofs: 0,
        billedCurrentMonth: 45000, billingExclusions: 0, auditEventsLast24h: 0, connectedMercadoPagoAccounts: 0,
        generatedAtUtc: now, totalStudents: 10, activeStudents: 10, activeTeachers: 1, activeGuardians: 0,
        outstandingBillingAmount: 45000, suspendedCompanies: 0, clickyEnabledCompanies: 1, clickyEstimatedCostCurrentMonth: 0.25,
        clickyMonthlyBudget: null, clickyCurrency: 'USD', failedWebhookEventsLast30d: 0, criticalAuditEventsLast30d: 0,
        pendingNatatoriosGeneralAdmin: 0,
        dau: 3, wau: 7, mau: 12, sessionEventsLast24h: 5, sessionEventsLast7d: 20, sessionEventsLast30d: 60,
        activeUsersByRole: { Admin: 1, Student: 10, Teacher: 2 },
        clickyTokensCurrentMonth: 12000, clickyRequestsCurrentMonth: 4, clickyInputTokensCurrentMonth: 8000,
        clickyOutputTokensCurrentMonth: 4000,
        clickyUsageByProvider: [{ key: 'openai · gpt-4o-mini', requests: 4, tokens: 12000, cost: 0.25 }],
        clickyUsageBySource: [{ key: 'admin_chat', requests: 4, tokens: 12000, cost: 0.25 }],
        currentMonthInvoicesCount: 1, currentMonthInvoices: [invoice],
        outstandingInvoicesCount: 1, outstandingInvoices: [invoice],
        recentFailedWebhooks: [],
      })
    }
    if (path === '/api/superadmin/audit') return json({ items: [], total: 0, page: 1, pageSize: 40 })
    if (path === '/api/superadmin/infrastructure') {
      const now = new Date().toISOString()
      return json({
        api: 'ok', database: 'ok', serverResources: 'no_disponible', connectedMercadoPagoAccounts: 0,
        webhookEventsLast24h: 0, failedWebhookEventsLast24h: 0, auditEventsLast24h: 0,
        storageConfigured: true, storageProvider: 'azure',
        schedulerRunning: false, schedulerLastCycleAtUtc: now, schedulerLastSuccessAtUtc: now,
        schedulerLastAlertRunAtUtc: now, schedulerCycles: 5, schedulerSent: 12, schedulerLastError: null,
        jobsPending: 0, jobsProcessing: 1, jobsFailedLast24h: 0, lastJobFinishedAtUtc: null,
        checkedAtUtc: now,
      })
    }
    if (path === '/api/superadmin/infrastructure/storage-usage') {
      return json({
        provider: 'azure', available: true, error: null,
        totalSizeBytes: 1610612736, totalBlobCount: 42, computedAtUtc: new Date().toISOString(),
        containers: [
          { container: 'student-files', sizeBytes: 1073741824, blobCount: 30 },
          { container: 'profile-images', sizeBytes: 536870912, blobCount: 12 },
        ],
      })
    }
    if (path === '/api/superadmin/monitoring/companies') return json([])
    if (path === '/api/superadmin/groups') return json([])
    if (path === '/api/superadmin/modules/catalog') return json({ modules: Object.keys(state.modules) })
    if (path.includes('/notifications')) return json({ items: [], unreadCount: 0 })
    if (path.startsWith('/api/superadmin/companies/') && path.endsWith('/children')) return json([])
    if (path.startsWith('/api/superadmin/companies/') && path.endsWith('/payment-methods')) return json([])
    if (path.startsWith('/api/superadmin/companies/') && path.endsWith('/clothing/settings')) {
      return json({ allowsManualProof: true, allowsMercadoPago: false, paymentAlias: null, paymentAliasHolder: null })
    }
    return json({})
  })
}

test.describe('SuperAdmin correcciones producción', () => {
  test('admins: lista visible, botones legibles y eliminación definitiva', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/admins')
    await expect(page.getByRole('heading', { name: 'Administradores' })).toBeVisible()
    await expect(page.locator('table').getByText('Ana Administradora')).toBeVisible()

    const readable = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button')).filter((el) => (el as HTMLElement).offsetParent !== null)
      return buttons
        .filter((el) => {
          const cls = typeof el.className === 'string' ? el.className.split(/\s+/) : []
          return cls.includes('bg-slate-800') && cls.includes('text-white')
        })
        .map((el) => ({ text: (el.textContent ?? '').trim(), color: getComputedStyle(el).color }))
    })
    expect(readable.length).toBeGreaterThan(0)
    for (const item of readable) {
      expect(item.color, `Color de texto de botón "${item.text}"`).toBe('rgb(255, 255, 255)')
    }

    const row = page.locator('tr', { hasText: 'Ana Administradora' })
    await row.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await expect(page.getByRole('alertdialog')).toContainText('Eliminar administrador')
    const deleteResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/admins/admin-1') && res.request().method() === 'DELETE')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar administrador' }).click()
    await deleteResponse
    await expect(page.locator('table').getByText('Ana Administradora')).toHaveCount(0)
    expect(state.requests.some((r) => r.method === 'DELETE' && r.path === '/api/superadmin/admins/admin-1')).toBe(true)

    await page.getByRole('button', { name: 'Cambiar tema claro/oscuro' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    const darkReadable = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button')).filter((el) => (el as HTMLElement).offsetParent !== null)
      return buttons
        .filter((el) => {
          const cls = typeof el.className === 'string' ? el.className.split(/\s+/) : []
          return cls.includes('bg-slate-800') && cls.includes('text-white')
        })
        .map((el) => ({ text: (el.textContent ?? '').trim(), color: getComputedStyle(el).color }))
    })
    expect(darkReadable.length).toBeGreaterThan(0)
    for (const item of darkReadable) {
      const isWhite = item.color === 'rgb(255, 255, 255)' || item.color.startsWith('oklab(0.999') || item.color === 'oklch(1 0 0)'
      expect(isWhite, `Color de texto de botón en oscuro "${item.text}" (${item.color})`).toBe(true)
    }
  })

  test('factura sin comprobante permite cancelar y marcar como pagada', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/billing/invoices')
    const row = page.locator('tbody tr').filter({ hasText: '12/2026' })
    await expect(row).toBeVisible()
    await expect(row.getByRole('button', { name: 'Marcar como pagada' })).toBeVisible()
    await row.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('No hace falta que tenga un comprobante adjunto')
    await page.getByLabel('Motivo de la cancelación (opcional)').fill('Acuerdo comercial')
    const cancelResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/billing/invoices/invoice-1/cancel'))
    await page.getByRole('button', { name: 'Confirmar cancelación' }).click()
    await cancelResponse
    expect(state.cancelled).toBe(true)
    const request = state.requests.find((r) => r.path === '/api/superadmin/billing/invoices/invoice-1/cancel')
    expect(request?.body).toEqual({ reason: 'Acuerdo comercial' })
    await expect(page.getByText('Factura cancelada. El período queda excluido de futuras generaciones.')).toBeVisible()
    await expect(page.locator('tbody tr').filter({ hasText: '12/2026' })).toContainText('Cancelada')
  })

  test('alumnos: eliminación masiva en segundo plano con job y progreso', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/students')
    await expect(page.getByText('Lucía Alumna').first()).toBeVisible()
    await page.getByRole('checkbox', { name: 'Seleccionar todos los de esta página' }).check()
    await expect(page.getByRole('button', { name: 'Eliminar seleccionados (2)' })).toBeVisible()
    await page.getByRole('button', { name: 'Eliminar seleccionados (2)' }).click()
    await expect(page.getByRole('alertdialog')).toContainText('¿Eliminar definitivamente 2 alumnos')
    await expect(page.getByRole('alertdialog')).toContainText('única transacción')
    const jobResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/bulk-jobs/students/delete'))
    await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar 2' }).click()
    await jobResponse
    const request = state.requests.find((r) => r.path === '/api/superadmin/bulk-jobs/students/delete')
    expect(request).toBeDefined()
    const body = request!.body as { items: Array<{ userId: string; companyId: string }>; idempotencyKey?: string }
    expect(body.idempotencyKey?.length ?? 999).toBeLessThanOrEqual(128)
    const items = body.items
    expect(items).toHaveLength(2)
    expect(items).toEqual(expect.arrayContaining([
      { userId: 'student-1', companyId: 'company-demo' },
      { userId: 'student-2', companyId: 'company-demo' },
    ]))
    await expect(page.getByText(/Eliminación masiva de alumnos: (Pendiente|Procesando|Completado)/)).toBeVisible()
  })

  test('alumnos: paginado 20/50/100/200 y job persistente al refrescar', async ({ page }) => {
    const state = initialState()
    state.deleteJobStatus = 'Processing'
    state.deleteJobStage = 'database'
    state.deleteJobDetail = 'Eliminando registros de 2 alumnos en una única transacción...'
    state.deleteJobStageProcessed = 0
    state.deleteJobStageTotal = 1
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/students')
    await expect(page.getByText('Lucía Alumna').first()).toBeVisible()

    const sizeRequest = page.waitForRequest((req) => req.url().includes('/api/superadmin/students?') && req.url().includes('pageSize=200'))
    await page.getByLabel('Registros por página').click()
    await page.getByRole('option', { name: '200', exact: true }).click()
    await sizeRequest
    await expect(page.getByText('Alumnos (2)')).toBeVisible()

    await page.getByRole('checkbox', { name: 'Seleccionar todos los de esta página' }).check()
    await page.getByRole('button', { name: 'Eliminar seleccionados (2)' }).click()
    const jobResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/bulk-jobs/students/delete'))
    await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar 2' }).click()
    await jobResponse
    await expect(page.getByText('Eliminación masiva de alumnos: Procesando')).toBeVisible()
    const progressBox = await page.getByText('Eliminación masiva de alumnos: Procesando').boundingBox()
    const studentsHeading = await page.getByRole('heading', { name: /Alumnos \(/ }).boundingBox()
    const firstStudentBox = await page.getByText('Lucía Alumna').first().boundingBox()
    expect(progressBox && studentsHeading && firstStudentBox && progressBox.y > studentsHeading.y && progressBox.y < firstStudentBox.y).toBe(true)

    await page.reload()
    await expect(page.getByText('Eliminación masiva de alumnos: Procesando')).toBeVisible()
    await expect(page.getByText('Eliminando registros de 2 alumnos en una única transacción...')).toBeVisible()
    await expect(page.getByText('Transacción única en curso; los alumnos se actualizarán al confirmar la base de datos.')).toBeVisible()

    state.deleteJobStage = 'files'
    state.deleteJobStageProcessed = 1
    state.deleteJobStageTotal = 3
    state.deleteJobDetail = 'Datos eliminados. Limpiando 3 archivos en Azure Blob Storage...'
    await expect(page.getByText('Archivos: 1/3 (33%)')).toBeVisible({ timeout: 8_000 })

    state.deleteJobStatus = 'Completed'
    state.deleteJobDetail = 'Eliminación finalizada: 2 alumnos procesados.'
    state.deleteJobStageProcessed = 1
    state.deleteJobStageTotal = 1
    state.students = []
    await expect(page.getByText('Eliminación masiva de alumnos: Completado')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('Eliminación finalizada: 2 alumnos procesados.')).toBeVisible()
    await expect(page.getByText('Sin alumnos registrados.')).toBeVisible()
  })

  test('detalle de empresa en español y edición de módulos', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/companies/company-demo/detail')
    await expect(page.getByRole('heading', { name: companies[0].name })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Datos de la empresa' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Módulos habilitados' })).toBeVisible()
    await expect(page.getByText('Pagos y cuotas')).toBeVisible()
    await expect(page.getByText('Alumno', { exact: true })).toBeVisible()
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\b(Active|Pending|Student|Teacher|PAYMENTS)\b/)

    await page.getByRole('switch', { name: 'Desactivar módulo Pagos y cuotas' }).click()
    await expect(page.getByText('Tenés cambios sin guardar.')).toBeVisible()
    const saveResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/companies/company-demo/clothing/modules') && res.request().method() === 'PUT')
    await page.getByRole('button', { name: 'Guardar módulos' }).click()
    await saveResponse
    const request = state.requests.find((r) => r.method === 'PUT' && r.path === '/api/superadmin/companies/company-demo/clothing/modules')
    expect(request).toBeDefined()
    expect((request!.body as { modules: Record<string, boolean> }).modules.payments).toBe(false)
    await expect(page.getByText('Módulos actualizados.')).toBeVisible()
  })

  test('documentos en Azure: listado, vista previa y descarga', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin/storage/documents')
    await expect(page.getByRole('heading', { name: 'Documentos en Azure Blob Storage' })).toBeVisible()
    await expect(page.locator('table').getByText('dni-frente.png')).toBeVisible()
    const row = page.locator('tr', { hasText: 'Lucía Alumna' })
    const viewResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/storage/documents/file-1/view'))
    await row.getByRole('button', { name: 'Ver' }).click()
    await viewResponse
    const dialog = page.getByRole('dialog', { name: 'dni-frente.png' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('img', { name: 'Vista previa de dni-frente.png' })).toBeVisible()
    await expect(dialog.getByText(state.storageFiles[0].blobName as string)).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).first().click()

    const downloadResponse = page.waitForResponse((res) => res.url().endsWith('/api/superadmin/storage/documents/file-1/download'))
    await row.getByRole('button', { name: 'Descargar' }).click()
    await downloadResponse
  })

  test('dashboard muestra métricas reales, alertas comprensibles y modales de detalle', async ({ page }) => {
    const state = initialState()
    await seedSuperAdmin(page)
    await mockApi(page, state)
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto('/superadmin')

    await expect(page.getByText('Almacenamiento Azure Blob')).toBeVisible()
    await expect(page.getByText(/Configurado · 1,5\s?GB usados en 42 archivo\(s\)/)).toBeVisible()
    await expect(page.getByText(/Jobs: 0 pendientes · 1 en curso · 0 fallidos \(24 h\)/)).toBeVisible()
    await expect(page.getByText('Sin endpoint de estado de storage')).toHaveCount(0)
    await expect(page.getByText('Sin fuente de estado de jobs')).toHaveCount(0)
    await expect(page.getByText('Sin fuente de eventos de actividad de sesiones')).toHaveCount(0)
    await expect(page.getByText('Costo real Clicky')).toHaveCount(0)
    await expect(page.getByText('Se muestra cuando el proveedor exponga costos reales')).toHaveCount(0)

    const storageKpi = page.getByRole('button', { name: /Almacenamiento usado: ver detalle/ })
    await expect(storageKpi).toContainText(/1,5\s?GB/)
    await storageKpi.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Detalle por contenedor')).toBeVisible()
    await expect(dialog.getByText('student-files')).toBeVisible()
    await expect(dialog.getByText('1 GB')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar' }).click()

    await page.getByRole('button', { name: /Alertas activas: ver detalle/ }).click()
    await expect(dialog.getByText('Factura comercial vencida')).toBeVisible()
    await expect(dialog.getByText(/Empresa Demo · período 11\/2026/)).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar' }).click()

    await page.getByRole('button', { name: /DAU · usuarios activos diarios: ver detalle/ }).click()
    await expect(dialog.getByText(/Fuente real: tabla de tokens de sesión/)).toBeVisible()
    await expect(dialog.getByText('5', { exact: true }).first()).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar' }).click()

    await page.getByRole('button', { name: /Facturación mensual: ver detalle/ }).click()
    await expect(dialog.getByText('CC-0001')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar' }).click()

    await page.getByRole('button', { name: /Tokens Clicky del mes: ver detalle/ }).click()
    await expect(dialog.getByText('openai · gpt-4o-mini')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cerrar' }).click()
  })

  test('mobile sin desbordes horizontales en pantallas corregidas', async ({ page }) => {
    test.setTimeout(120_000)
    const state = initialState()
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(`console: ${msg.text()}`)
    })
    await seedSuperAdmin(page)
    await mockApi(page, state)

    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport)
      for (const route of [
        '/superadmin/admins',
        '/superadmin/students',
        '/superadmin/companies',
        '/superadmin/billing/invoices',
        '/superadmin/companies/company-demo/detail',
        '/superadmin/storage/documents',
      ]) {
        await page.goto(route)
        await page.waitForTimeout(350)
        const report = await page.evaluate(() => {
          const w = window.innerWidth
          const viewportRight = w + 1
          const isClippedByAncestor = (el: Element) => {
            let parent = el.parentElement
            while (parent && parent !== document.body) {
              const style = getComputedStyle(parent)
              if (['hidden', 'clip', 'auto', 'scroll'].includes(style.overflowX)) return true
              parent = parent.parentElement
            }
            return false
          }
          const offenders = Array.from(document.querySelectorAll('.sa-view-root *'))
            .filter((el) => {
              const r = el.getBoundingClientRect()
              if (r.width === 0 && r.height === 0) return false
              return r.right > viewportRight && !isClippedByAncestor(el)
            })
            .slice(0, 5)
            .map((el) => ({
              tag: el.tagName,
              cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80),
              text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60),
              right: Math.round(el.getBoundingClientRect().right),
            }))
          return { scrollWidth: document.documentElement.scrollWidth, innerWidth: w, offenders }
        })
        expect(report.scrollWidth, `overflow en ${route} @ ${viewport.width}px: ${JSON.stringify(report)}`).toBeLessThanOrEqual(report.innerWidth + 1)
        expect(report.offenders, `elementos fuera de viewport en ${route} @ ${viewport.width}px`).toEqual([])
      }
    }
    expect(errors).toEqual([])
  })
})
