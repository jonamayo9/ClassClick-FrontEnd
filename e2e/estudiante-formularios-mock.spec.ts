import { expect, test, type Page, type Route } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { buildSession, seedSession } from './support/session'

const SLUG = 'demo'
const FORM_PENDING = '11111111-1111-1111-1111-111111111111'
const FORM_SUBMITTED = '22222222-2222-2222-2222-222222222222'
const FORM_OVERDUE = '33333333-3333-3333-3333-333333333333'
const SUBMISSION_CREATED = '44444444-4444-4444-4444-444444444444'
const SUBMISSION_PREVIOUS = '55555555-5555-5555-5555-555555555555'
const FIELD = {
  text: 'aaaaaaaa-0000-0000-0000-000000000001',
  textarea: 'aaaaaaaa-0000-0000-0000-000000000002',
  number: 'aaaaaaaa-0000-0000-0000-000000000003',
  date: 'aaaaaaaa-0000-0000-0000-000000000004',
  select: 'aaaaaaaa-0000-0000-0000-000000000005',
  checkbox: 'aaaaaaaa-0000-0000-0000-000000000006',
  file: 'aaaaaaaa-0000-0000-0000-000000000007',
}

const CORS_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'cache-control': 'no-store',
}

const DETAIL_FIELDS_RAW = [
  {
    id: FIELD.text,
    label: 'Nombre completo',
    fieldType: 'Text',
    fieldTypeCode: 1,
    isRequired: true,
    sortOrder: 0,
    placeholder: 'Ej: Ana Pérez',
    helpText: null,
    options: [],
    minLength: 3,
    maxLength: 60,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.textarea,
    label: 'Observaciones',
    fieldType: 'TextArea',
    fieldTypeCode: 2,
    isRequired: false,
    sortOrder: 1,
    placeholder: null,
    helpText: 'Contanos cualquier dato relevante.',
    options: [],
    minLength: null,
    maxLength: 300,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.number,
    label: 'Edad',
    fieldType: 'Number',
    fieldTypeCode: 3,
    isRequired: true,
    sortOrder: 2,
    placeholder: null,
    helpText: null,
    options: [],
    minLength: null,
    maxLength: null,
    minValue: 3,
    maxValue: 99,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.date,
    label: 'Fecha de nacimiento',
    fieldType: 'Date',
    fieldTypeCode: 4,
    isRequired: true,
    sortOrder: 3,
    placeholder: null,
    helpText: null,
    options: [],
    minLength: null,
    maxLength: null,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.select,
    label: 'Grupo sanguíneo',
    fieldType: 'Select',
    fieldTypeCode: 5,
    isRequired: true,
    sortOrder: 4,
    placeholder: 'Seleccioná una opción',
    helpText: null,
    options: ['A+', 'O+', 'B-'],
    minLength: null,
    maxLength: null,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.checkbox,
    label: 'Acepto el tratamiento de datos',
    fieldType: 'Checkbox',
    fieldTypeCode: 6,
    isRequired: true,
    sortOrder: 5,
    placeholder: null,
    helpText: null,
    options: [],
    minLength: null,
    maxLength: null,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
  {
    id: FIELD.file,
    label: 'Certificado médico',
    fieldType: 'File',
    fieldTypeCode: 7,
    isRequired: true,
    sortOrder: 6,
    placeholder: null,
    helpText: 'PDF, imagen o documento de hasta 10 MB.',
    options: [],
    minLength: null,
    maxLength: null,
    minValue: null,
    maxValue: null,
    pattern: null,
    maxFileSizeMb: 10,
    isActive: true,
  },
]

const PREVIOUS_SUBMISSION = {
  id: SUBMISSION_PREVIOUS,
  formDefinitionId: FORM_SUBMITTED,
  formDefinitionVersion: 1,
  target: 'Student',
  studentUserId: 'e2e-user',
  submittedByUserId: 'e2e-user',
  submittedByRole: 'Student',
  enrollmentId: null,
  guardianStudentLinkId: null,
  status: 'Submitted',
  statusLabel: 'Enviado',
  submittedAtUtc: '2026-11-20T14:30:00.000Z',
  formTitle: 'Encuesta de convivencia',
  studentName: 'Ana Prueba',
  studentEmail: 'ana@e2e.local',
  submittedByName: 'Ana Prueba',
  answers: [
    {
      id: 'ans-1',
      fieldId: 'bbbbbbbb-0000-0000-0000-000000000001',
      label: '¿Te sentís acompañado en la institución?',
      fieldType: 'Checkbox',
      value: 'true',
      textValue: 'true',
      numberValue: null,
      dateValueUtc: null,
      booleanValue: true,
      fileName: null,
      fileUrl: null,
      fileContentType: null,
      fileSizeBytes: null,
    },
    {
      id: 'ans-2',
      fieldId: 'bbbbbbbb-0000-0000-0000-000000000002',
      label: 'Comentario',
      fieldType: 'TextArea',
      value: 'Muy buen acompañamiento docente.',
      textValue: 'Muy buen acompañamiento docente.',
      numberValue: null,
      dateValueUtc: null,
      booleanValue: null,
      fileName: null,
      fileUrl: null,
      fileContentType: null,
      fileSizeBytes: null,
    },
  ],
}

interface FormState {
  submitted: boolean
  submission: Record<string, unknown> | null
}

function buildSummary(state: FormState) {
  return {
    id: FORM_PENDING,
    title: 'Ficha médica anual',
    description: 'Completá tus datos de salud para la ciclo lectivo 2026.',
    target: 'Student',
    targetCode: 1,
    isRequired: true,
    isActive: true,
    version: 1,
    dueDateUtc: '2026-12-31T23:59:59.000Z',
    status: state.submitted ? 'Submitted' : 'Pending',
    statusLabel: state.submitted ? 'Respondido' : 'Pendiente',
    isOverdue: false,
    submissionId: state.submitted ? SUBMISSION_CREATED : null,
    submittedAtUtc: state.submitted ? String(state.submission?.submittedAtUtc ?? '') : null,
    canSubmit: !state.submitted,
    trainingId: null,
    trainingLevelId: null,
    academicCycleId: null,
    siteId: null,
    siteName: 'Sede Centro',
  }
}

function buildDetail(state: FormState) {
  return {
    ...buildSummary(state),
    enrollmentId: 'eeeeeeee-0000-0000-0000-000000000001',
    isAvailable: true,
    fields: DETAIL_FIELDS_RAW,
    mySubmission: state.submission,
  }
}

function makeSubmissionFromRequest(body: Record<string, unknown>) {
  const answersRaw = Array.isArray(body.answers) ? (body.answers as Record<string, unknown>[]) : []
  const answers = answersRaw.map((answer, index) => {
    const field = DETAIL_FIELDS_RAW.find((item) => item.id === answer.fieldId)
    const base = {
      id: `ans-created-${index}`,
      fieldId: String(answer.fieldId),
      label: field?.label ?? 'Campo',
      fieldType: field?.fieldType ?? 'Text',
      value: null as string | null,
      textValue: null as string | null,
      numberValue: null as number | null,
      dateValueUtc: null as string | null,
      booleanValue: null as boolean | null,
      fileName: null as string | null,
      fileUrl: null as string | null,
      fileContentType: null as string | null,
      fileSizeBytes: null as number | null,
    }
    switch (field?.fieldType) {
      case 'Number':
        base.value = String(answer.numberValue)
        base.textValue = String(answer.numberValue)
        base.numberValue = Number(answer.numberValue)
        break
      case 'Date':
        base.value = String(answer.dateValueUtc)
        base.textValue = String(answer.dateValueUtc)
        base.dateValueUtc = String(answer.dateValueUtc)
        break
      case 'Checkbox':
        base.value = answer.booleanValue ? 'true' : 'false'
        base.textValue = base.value
        base.booleanValue = Boolean(answer.booleanValue)
        break
      case 'File': {
        const base64 = String(answer.fileContentBase64 ?? '')
        base.value = String(answer.fileName ?? 'adjunto')
        base.textValue = base.value
        base.fileName = String(answer.fileName ?? 'adjunto')
        base.fileContentType = String(answer.fileContentType ?? 'text/plain')
        base.fileSizeBytes = Buffer.from(base64, 'base64').length
        base.fileUrl = `https://files.example.test/${encodeURIComponent(base.fileName)}`
        break
      }
      default:
        base.value = String(answer.value ?? '')
        base.textValue = String(answer.value ?? '')
    }
    return base
  })

  return {
    id: SUBMISSION_CREATED,
    formDefinitionId: FORM_PENDING,
    formDefinitionVersion: 1,
    target: 'Student',
    studentUserId: 'e2e-user',
    submittedByUserId: 'e2e-user',
    submittedByRole: 'Student',
    enrollmentId: body.enrollmentId ?? null,
    guardianStudentLinkId: null,
    status: 'Submitted',
    statusLabel: 'Enviado',
    submittedAtUtc: new Date().toISOString(),
    formTitle: 'Ficha médica anual',
    studentName: 'Ana Prueba',
    studentEmail: 'ana@e2e.local',
    submittedByName: 'Ana Prueba',
    answers,
  }
}

const SUMMARY_SUBMITTED = {
  id: FORM_SUBMITTED,
  title: 'Encuesta de convivencia',
  description: 'Tu opinión nos ayuda a mejorar la convivencia escolar.',
  target: 'Student',
  targetCode: 1,
  isRequired: false,
  isActive: true,
  version: 1,
  dueDateUtc: null,
  status: 'Submitted',
  statusLabel: 'Respondido',
  isOverdue: false,
  submissionId: SUBMISSION_PREVIOUS,
  submittedAtUtc: PREVIOUS_SUBMISSION.submittedAtUtc,
  canSubmit: false,
  trainingId: null,
  trainingLevelId: null,
  academicCycleId: null,
  siteId: null,
  siteName: 'Sede Centro',
}

const SUMMARY_OVERDUE = {
  id: FORM_OVERDUE,
  title: 'Autorización de excursión',
  description: 'Autorización para la salida educativa al museo.',
  target: 'Student',
  targetCode: 1,
  isRequired: true,
  isActive: true,
  version: 1,
  dueDateUtc: '2026-10-01T23:59:59.000Z',
  status: 'Overdue',
  statusLabel: 'Vencido',
  isOverdue: true,
  submissionId: null,
  submittedAtUtc: null,
  canSubmit: true,
  trainingId: null,
  trainingLevelId: null,
  academicCycleId: null,
  siteId: null,
  siteName: null,
}

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  })
}

async function mockStudentForms(page: Page) {
  const state: FormState = { submitted: false, submission: null }
  const posted: Record<string, unknown>[] = []
  const session = buildSession({ role: 'student', vertical: 'Educativa', slug: SLUG })
  await seedSession(page, { role: 'student', vertical: 'Educativa', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })

  await page.route('**/api/educativa/student/**/forms**', async (route) => {
    const request = route.request()
    const method = request.method()
    const path = new URL(request.url()).pathname
    const base = `/api/educativa/student/${SLUG}/forms`

    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS_HEADERS })

    if (method === 'GET' && path === base) {
      return json(route, [buildSummary(state), SUMMARY_SUBMITTED, SUMMARY_OVERDUE])
    }
    if (method === 'GET' && path === `${base}/submissions`) {
      const submissions = state.submission
        ? [state.submission, PREVIOUS_SUBMISSION]
        : [PREVIOUS_SUBMISSION]
      return json(route, submissions)
    }
    if (method === 'GET' && path === `${base}/${FORM_PENDING}`) {
      return json(route, buildDetail(state))
    }
    if (method === 'GET' && path === `${base}/${FORM_SUBMITTED}`) {
      return json(route, {
        ...SUMMARY_SUBMITTED,
        enrollmentId: null,
        isAvailable: true,
        fields: [],
        mySubmission: PREVIOUS_SUBMISSION,
      })
    }
    if (method === 'GET' && path === `${base}/${FORM_OVERDUE}`) {
      return json(route, {
        ...SUMMARY_OVERDUE,
        enrollmentId: null,
        isAvailable: true,
        fields: [],
        mySubmission: null,
      })
    }
    if (method === 'POST' && path === `${base}/${FORM_PENDING}/submissions`) {
      const body = (request.postDataJSON() ?? {}) as Record<string, unknown>
      posted.push(body)
      if (state.submitted) {
        return json(route, { message: 'Ya enviaste este formulario. Las respuestas enviadas no se pueden editar.' }, 409)
      }
      state.submitted = true
      state.submission = makeSubmissionFromRequest(body)
      return json(route, state.submission)
    }
    if (method === 'GET' && path === `${base}/submissions/${SUBMISSION_CREATED}`) {
      return state.submission ? json(route, state.submission) : json(route, { message: 'No encontrada.' }, 404)
    }
    return json(route, { message: 'No encontrado.' }, 404)
  })

  return { state, posted }
}

async function mockStudentHome(page: Page) {
  const session = buildSession({ role: 'student', vertical: 'Educativa', slug: SLUG })
  await seedSession(page, { role: 'student', vertical: 'Educativa', slug: SLUG })
  await mockApi(page, { company: session.company, user: session.user })
  await page.route(`**/api/educativa/student/${SLUG}/dashboard`, (route) =>
    json(route, {
      summary: {
        pendingAssignments: 1,
        pendingDocuments: 2,
        unreadNotifications: 0,
        unreadMessages: 1,
        pendingTotal: 1500,
      },
      nextClasses: [],
    }),
  )
  await page.route(`**/api/educativa/student/${SLUG}/enrollments`, (route) => json(route, []))
  await page.route(`**/api/educativa/student/${SLUG}/forms`, (route) =>
    json(route, [
      {
        ...SUMMARY_OVERDUE,
        id: FORM_PENDING,
        status: 'Pending',
        statusLabel: 'Pendiente',
        isOverdue: false,
        canSubmit: true,
        dueDateUtc: '2026-12-31T23:59:59.000Z',
      },
    ]),
  )
}

test.describe('Portal alumno · formularios dinámicos (mocks fieles al contrato)', () => {
  test('listado, validación, envío con adjunto, respuestas e historial', async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))
    const { posted } = await mockStudentForms(page)

    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto('/estudiante/formularios')

    await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Ficha médica anual' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Encuesta de convivencia' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Autorización de excursión' })).toBeVisible()
    await expect(page.getByText('Pendiente').first()).toBeVisible()
    await expect(page.getByText('Enviado').first()).toBeVisible()
    await expect(page.getByText('Vencido').first()).toBeVisible()
    await expect(page.getByText('Obligatorio').first()).toBeVisible()
    await expect(page.getByText(/Fecha límite: 31\/12\/2026/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Historial de respuestas' })).toBeVisible()
    await expect(page.getByText('Encuesta de convivencia').last()).toBeVisible()

    await page.screenshot({ path: 'test-results/formularios-mock/01-listado-1366.png', fullPage: true })

    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
    expect(noOverflow).toBe(true)

    // Abrir detalle del formulario pendiente
    const pendingCard = page.locator('div.rounded-2xl', { has: page.getByRole('heading', { name: 'Ficha médica anual' }) }).first()
    await pendingCard.getByRole('button', { name: 'Responder' }).click()
    await expect(page.getByRole('heading', { name: 'Ficha médica anual' })).toBeVisible()
    await expect(page.getByText('Completá tus datos de salud para la ciclo lectivo 2026.')).toBeVisible()

    // Validaciones sin completar
    await page.getByRole('button', { name: 'Enviar respuestas' }).click()
    await expect(page.getByText('Este campo es obligatorio.').first()).toBeVisible()
    await expect(page.getByText('Debés marcar esta opción.')).toBeVisible()
    await expect(page.getByText('Adjuntá un archivo.')).toBeVisible()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)

    // Completar campos dinámicos
    await page.getByLabel(/Nombre completo/).fill('Ana Prueba')
    await expect(page.locator(`#form-field-${FIELD.text}-error`)).toHaveCount(0)
    await page.getByLabel(/Observaciones/).fill('Sin alergias conocidas.')
    await page.getByLabel(/Edad/).fill('34')
    await page.getByLabel(/Fecha de nacimiento/).fill('1992-05-10')
    await page.getByLabel(/Grupo sanguíneo/).selectOption('O+')
    await page.getByRole('switch', { name: 'Acepto el tratamiento de datos' }).click()
    await page.getByLabel(/Certificado médico/).setInputFiles({
      name: 'certificado.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hola'),
    })
    await expect(page.getByText('certificado.txt')).toBeVisible()

    // Confirmación de envío
    await page.getByRole('button', { name: 'Enviar respuestas' }).click()
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toBeVisible()
    await expect(confirm.getByText(/no se pueden editar/)).toBeVisible()

    const postPromise = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/educativa/student/${SLUG}/forms/${FORM_PENDING}/submissions`) &&
        response.request().method() === 'POST',
    )
    await confirm.getByRole('button', { name: 'Enviar respuestas' }).click()
    const response = await postPromise
    expect(response.status()).toBe(200)

    // Respuestas enviadas visibles y no editables
    await expect(page.getByRole('heading', { name: 'Respuestas enviadas' })).toBeVisible()
    await expect(page.getByText('Ana Prueba').first()).toBeVisible()
    await expect(page.getByText('O+')).toBeVisible()
    await expect(page.getByText('Sí').first()).toBeVisible()
    await expect(page.getByText('certificado.txt')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Abrir archivo' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviar respuestas' })).toHaveCount(0)
    await page.screenshot({ path: 'test-results/formularios-mock/04-enviado-1366.png', fullPage: true })

    // Contrato del payload enviado
    expect(posted).toHaveLength(1)
    const payload = posted[0]
    expect(payload.enrollmentId).toBe('eeeeeeee-0000-0000-0000-000000000001')
    const answers = payload.answers as Record<string, unknown>[]
    expect(answers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fieldId: FIELD.text, value: 'Ana Prueba' }),
        expect.objectContaining({ fieldId: FIELD.textarea, value: 'Sin alergias conocidas.' }),
        expect.objectContaining({ fieldId: FIELD.number, numberValue: 34 }),
        expect.objectContaining({ fieldId: FIELD.select, value: 'O+' }),
        expect.objectContaining({ fieldId: FIELD.checkbox, booleanValue: true }),
        expect.objectContaining({
          fieldId: FIELD.file,
          fileName: 'certificado.txt',
          fileContentType: 'text/plain',
          fileContentBase64: 'aG9sYQ==',
        }),
      ]),
    )
    const dateAnswer = answers.find((item) => item.fieldId === FIELD.date)
    expect(dateAnswer?.dateValueUtc).toBe('1992-05-10T00:00:00.000Z')

    // Volver: listado actualizado e historial con la nueva respuesta
    await page.getByRole('button', { name: /Volver a mis formularios/ }).click()
    await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()
    const updatedCard = page.locator('div.rounded-2xl', { has: page.getByRole('heading', { name: 'Ficha médica anual' }) }).first()
    await expect(updatedCard.getByText('Enviado', { exact: true })).toBeVisible()
    await expect(updatedCard.getByRole('button', { name: 'Ver respuestas' })).toBeVisible()

    // Historial: abrir una respuesta enviada
    const historySection = page.locator('section', { has: page.getByRole('heading', { name: 'Historial de respuestas' }) })
    await expect(historySection.getByRole('button', { name: 'Ver respuestas' })).toHaveCount(2)
    await historySection.getByRole('button', { name: 'Ver respuestas' }).last().click()
    const modal = page.getByRole('dialog', { name: 'Respuesta enviada' })
    await expect(modal).toBeVisible()
    await expect(modal.getByText('Muy buen acompañamiento docente.')).toBeVisible()
    await expect(modal.getByText('Sí')).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('responsive 390/320 y modo oscuro sin overflow', async ({ page }) => {
    await mockStudentForms(page)
    await page.addInitScript(() => localStorage.setItem('themePreference', 'dark'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/estudiante/formularios')
    await expect(page.getByRole('heading', { name: 'Mis formularios' })).toBeVisible()

    for (const viewport of [
      { width: 390, height: 844, name: '390' },
      { width: 320, height: 568, name: '320' },
    ]) {
      await page.setViewportSize(viewport)
      await page.waitForTimeout(150)
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }))
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1)
      await page.screenshot({
        path: `test-results/formularios-mock/02-listado-dark-${viewport.name}.png`,
        fullPage: true,
      })
    }

    const card = page.locator('div.rounded-2xl', { has: page.getByRole('heading', { name: 'Ficha médica anual' }) }).first()
    await card.getByRole('button', { name: 'Responder' }).click()
    await expect(page.getByRole('heading', { name: 'Ficha médica anual' })).toBeVisible()
    for (const viewport of [
      { width: 390, height: 844, name: '390' },
      { width: 320, height: 568, name: '320' },
    ]) {
      await page.setViewportSize(viewport)
      await page.waitForTimeout(150)
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }))
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1)
      await page.screenshot({
        path: `test-results/formularios-mock/03-detalle-dark-${viewport.name}.png`,
        fullPage: true,
      })
    }
  })

  test('estados vacío, error y sin permisos', async ({ page }) => {
    const session = buildSession({ role: 'student', vertical: 'Educativa', slug: SLUG })
    await seedSession(page, { role: 'student', vertical: 'Educativa', slug: SLUG })
    await mockApi(page, { company: session.company, user: session.user })

    let mode: 'empty' | 'error' | 'forbidden' = 'empty'
    await page.route('**/api/educativa/student/**/forms**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: CORS_HEADERS })
      }
      if (path.endsWith('/submissions')) return json(route, [])
      if (mode === 'empty') return json(route, [])
      if (mode === 'forbidden') return json(route, { message: 'Sin permisos.' }, 403)
      return json(route, { message: 'Error interno simulado.' }, 500)
    })

    await page.goto('/estudiante/formularios')
    await expect(page.getByText('Sin formularios')).toBeVisible()

    mode = 'error'
    await page.reload()
    await expect(page.getByText('No se pudieron cargar los formularios.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()

    mode = 'forbidden'
    await page.reload()
    await expect(page.getByText('Sin permisos')).toBeVisible()
  })

  test('home del alumno muestra acceso a formularios pendientes', async ({ page }) => {
    await mockStudentHome(page)
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto('/estudiante')
    await expect(page.getByText('Portal del alumno')).toBeVisible()
    const link = page.getByRole('link', { name: /Formularios pendientes/ })
    await expect(link).toBeVisible()
    await expect(link.getByText('1')).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/estudiante\/formularios$/)
  })

  test('admin formularios: listado, edición con enums y unpublish según contrato', async ({ page }) => {
    const session = buildSession({ role: 'admin', vertical: 'Educativa', slug: SLUG })
    await seedSession(page, { role: 'admin', vertical: 'Educativa', slug: SLUG })
    await mockApi(page, { company: session.company, user: session.user })

    const formId = '66666666-6666-6666-6666-666666666666'
    let active = false
    let updateBody: Record<string, unknown> | null = null
    let publishAction: string | null = null
    const adminForm = () => ({
      id: formId,
      title: 'Ficha médica anual',
      description: 'Datos de salud del alumno',
      target: 'Student',
      targetCode: 1,
      trainingId: null,
      trainingLevelId: null,
      academicCycleId: null,
      siteId: null,
      siteName: null,
      isRequired: true,
      dueDateUtc: '2026-12-31T23:59:59.000Z',
      isActive: active,
      version: 2,
      createdByUserId: 'admin',
      createdAtUtc: '2026-11-01T12:00:00.000Z',
      updatedAtUtc: '2026-11-02T12:00:00.000Z',
      submissionsCount: 4,
      fields: [
        {
          id: FIELD.text,
          label: 'Nombre completo',
          fieldType: 'Text',
          fieldTypeCode: 1,
          isRequired: true,
          sortOrder: 0,
          placeholder: null,
          helpText: null,
          options: [],
          minLength: null,
          maxLength: null,
          minValue: null,
          maxValue: null,
          pattern: null,
          maxFileSizeMb: 10,
          isActive: true,
        },
        {
          id: FIELD.textarea,
          label: 'Observaciones',
          fieldType: 'TextArea',
          fieldTypeCode: 2,
          isRequired: false,
          sortOrder: 1,
          placeholder: null,
          helpText: null,
          options: [],
          minLength: null,
          maxLength: null,
          minValue: null,
          maxValue: null,
          pattern: null,
          maxFileSizeMb: 10,
          isActive: true,
        },
        {
          id: FIELD.select,
          label: 'Grupo sanguíneo',
          fieldType: 'Select',
          fieldTypeCode: 5,
          isRequired: true,
          sortOrder: 2,
          placeholder: null,
          helpText: null,
          options: ['A+', 'O+'],
          minLength: null,
          maxLength: null,
          minValue: null,
          maxValue: null,
          pattern: null,
          maxFileSizeMb: 10,
          isActive: true,
        },
      ],
    })

    await page.route(`**/api/educativa/${SLUG}/forms**`, async (route) => {
      const request = route.request()
      const method = request.method()
      const path = new URL(request.url()).pathname
      const base = `/api/educativa/${SLUG}/forms`
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS_HEADERS })
      if (method === 'GET' && path === base) return json(route, [adminForm()])
      if (method === 'GET' && path === `${base}/${formId}`) return json(route, adminForm())
      if (method === 'PUT' && path === `${base}/${formId}`) {
        updateBody = (request.postDataJSON() ?? {}) as Record<string, unknown>
        active = Boolean(updateBody.isActive)
        return json(route, adminForm())
      }
      if (method === 'POST' && path === `${base}/${formId}/unpublish`) {
        publishAction = 'unpublish'
        active = false
        return json(route, adminForm())
      }
      if (method === 'POST' && path === `${base}/${formId}/publish`) {
        publishAction = 'publish'
        active = true
        return json(route, adminForm())
      }
      return json(route, { message: 'No encontrado.' }, 404)
    })

    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto(`/educativa/${SLUG}/formularios`)
    await expect(page.getByRole('heading', { name: 'Formularios dinámicos' })).toBeVisible()
    await expect(page.getByRole('cell', { name: /Ficha médica anual/ })).toBeVisible()
    await expect(page.getByText('Obligatorio').first()).toBeVisible()
    await expect(page.getByText('Inactivo').first()).toBeVisible()
    await expect(page.getByText('4').first()).toBeVisible()

    // Editar: el detalle debe mapear Text/TextArea/Select a los tipos del formulario
    await page.getByRole('button', { name: 'Acciones' }).first().click()
    await page.getByRole('button', { name: 'Editar' }).click()
    await expect(page.getByRole('dialog', { name: 'Editar formulario' })).toBeVisible()
    await expect(page.getByLabel(/Nombre \*/)).toHaveValue('Ficha médica anual')
    await expect(page.getByRole('combobox', { name: 'Tipo de campo 1' })).toContainText('Texto')
    await expect(page.getByRole('combobox', { name: 'Tipo de campo 2' })).toContainText('Texto largo')
    await expect(page.getByRole('combobox', { name: 'Tipo de campo 3' })).toContainText('Opción única')

    // Guardar mantiene el estado inactivo del formulario (no lo republica solo)
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect.poll(() => updateBody).not.toBeNull()
    expect(updateBody?.title).toBe('Ficha médica anual')
    expect(updateBody?.isActive).toBe(false)
    expect(updateBody?.target).toBe('Student')
    const sentFields = updateBody?.fields as Record<string, unknown>[]
    expect(sentFields[0].fieldType).toBe('Text')
    expect(sentFields[1].fieldType).toBe('TextArea')
    expect(sentFields[2].fieldType).toBe('Select')

    // Publicar y despublicar usan POST /publish y /unpublish
    await page.getByRole('button', { name: 'Acciones' }).first().click()
    await page.getByRole('button', { name: 'Publicar' }).click()
    await expect.poll(() => publishAction).toBe('publish')
    await expect(page.getByText('Activo', { exact: true }).first()).toBeVisible()

    await page.getByRole('button', { name: 'Acciones' }).first().click()
    await page.getByRole('button', { name: 'Despublicar' }).click()
    await expect.poll(() => publishAction).toBe('unpublish')
    await expect(page.getByText('Inactivo').first()).toBeVisible()
  })
})
