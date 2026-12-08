import { expect, test, type Page } from '@playwright/test'

const WIDGET_TIMEOUT = 20_000

const verticals = [
  { path: '/deportiva', label: 'Deportiva' },
  { path: '/educativa', label: 'Educativa' },
  { path: '/fitness', label: 'Fitness' },
  { path: '/natatorios', label: 'Natatorios' },
] as const

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
}

const CLICKY_CAPABILITIES = {
  mode: 'Anonymous',
  chatbotEnabled: true,
  landingEnabled: true,
  studentsEnabled: true,
  adminsEnabled: true,
  canExplainClassClick: true,
  canHelpWithLogin: true,
  requiresAuthenticationForInstitutionData: true,
  teacherSupported: false,
  supportedModes: ['Anonymous', 'Student', 'Admin'],
  supportedVerticals: ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
}

async function mockClickyCapabilities(page: Page) {
  await page.route('**/api/assistant/public/capabilities', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS })
      return
    }
    await route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(CLICKY_CAPABILITIES),
    })
  })
}

async function openClicky(page: Page) {
  const launcher = page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })
  await launcher.waitFor({ state: 'visible', timeout: WIDGET_TIMEOUT })
  await launcher.click()

  const chat = page.getByTestId('clicky-chat')
  await expect(chat).toBeVisible()
  return chat
}

async function mockPublicAssistant(page: Page) {
  const now = new Date().toISOString()
  let created = 0
  const conversations = new Map<string, { messages: unknown[]; token: string }>()

  await page.route('**/api/assistant/public/**', async (route) => {
    const request = route.request()
    const method = request.method()
    const pathname = new URL(request.url()).pathname

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS })
      return
    }

    if (method === 'GET' && pathname.endsWith('/capabilities')) {
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify(CLICKY_CAPABILITIES),
      })
      return
    }

    if (method === 'POST' && pathname.endsWith('/conversations')) {
      created++
      const id = 'conv-e2e'
      const token = 'token-e2e'
      conversations.set(id, { messages: [], token })
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify({
          id,
          title: 'Consulta pública',
          status: 'Active',
          mode: 'Anonymous',
          origin: 'WebPublic',
          createdAtUtc: now,
          lastActivityAtUtc: now,
          canSendMessages: true,
          anonymousToken: token,
        }),
      })
      return
    }

    if (method === 'POST' && pathname.endsWith('/messages')) {
      const conversationId = pathname.split('/').filter(Boolean).at(-2) ?? 'conv-e2e'
      const payload = request.postDataJSON() as { content?: string }
      const conversation = conversations.get(conversationId) ?? { messages: [], token: 'token-e2e' }
      const userMessage = {
        id: `user-${conversation.messages.length + 1}`,
        senderType: 'User',
        content: payload.content ?? '',
        status: 'Stored',
        createdAtUtc: now,
      }
      const assistantMessage = {
        id: `assistant-${conversation.messages.length + 1}`,
        senderType: 'Assistant',
        content: 'Respuesta de prueba para la conversación de Clicky.',
        status: 'Processed',
        createdAtUtc: now,
      }
      conversation.messages.push(userMessage, assistantMessage)
      conversations.set(conversationId, conversation)

      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify({
          conversationId,
          status: 'Active',
          requiresSupportConfirmation: false,
          hadRecoverableError: false,
          suggestedActions: [],
          userMessage,
          assistantMessage,
        }),
      })
      return
    }

    if (method === 'GET' && /\/conversations\/[^/]+$/.test(pathname)) {
      const conversationId = pathname.split('/').filter(Boolean).at(-1) ?? 'conv-e2e'
      const conversation = conversations.get(conversationId) ?? { messages: [], token: 'token-e2e' }
      await route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify({
          id: conversationId,
          title: 'Consulta pública',
          status: 'Active',
          mode: 'Anonymous',
          origin: 'WebPublic',
          createdAtUtc: now,
          lastActivityAtUtc: now,
          canSendMessages: true,
          canClose: true,
          canCreateSupportRequest: false,
          messages: {
            items: conversation.messages,
            page: 1,
            pageSize: 50,
            totalCount: conversation.messages.length,
            totalPages: 1,
          },
        }),
      })
      return
    }

    await route.fulfill({ status: 404, headers: CORS_HEADERS, body: '{}' })
  })

  return {
    get created() {
      return created
    },
  }
}

test.describe('Clicky comercial en landings públicas', () => {
  test('el inicio muestra una sola instancia y las acciones comerciales', async ({ page }) => {
    await mockClickyCapabilities(page)
    await page.goto('/')
    await page.waitForTimeout(1500)
    await expect(page.getByTestId('clicky-chat')).toHaveCount(0)
    const chat = await openClicky(page)

    await expect(chat).toContainText(
      '¡Hola! Soy Clicky, el asistente de ClassClick. Puedo ayudarte a conocer nuestras soluciones, funcionalidades, precios y cómo contratar.',
    )
    await expect(chat).toContainText('¿Qué tipo de institución administrás?')

    for (const label of [
      '¿Qué es ClassClick?',
      'Ver soluciones',
      'Consultar precios',
      'Solicitar demo',
      'Quiero contratar',
    ]) {
      await expect(chat.getByRole('button', { name: label, exact: true }).first()).toBeVisible()
    }

    await expect(page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })).toHaveCount(0)
    await expect(page.getByTestId('clicky-chat')).toHaveCount(1)
  })

  for (const vertical of verticals) {
    test(`${vertical.path} abre a Clicky con contexto ${vertical.label}`, async ({ page }) => {
      const pageErrors: Error[] = []
      page.on('pageerror', (error) => pageErrors.push(error))

      await mockClickyCapabilities(page)
      await page.goto(vertical.path)
      const chat = await openClicky(page)

      await expect(chat).toContainText(`ClassClick ${vertical.label}`)
      await expect(page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })).toHaveCount(0)

      await chat.getByRole('button', { name: 'Solicitar demo', exact: true }).first().click()
      const dialog = page.getByRole('dialog', { name: 'Solicitar demo' })
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('combobox')).toHaveValue(vertical.label)
      await expect(dialog.getByRole('link', { name: 'Escribinos por acá' })).toBeVisible()

      expect(pageErrors).toEqual([])
    })
  }

  test('la conversación se mantiene al navegar y al recargar', async ({ page }) => {
    const assistant = await mockPublicAssistant(page)

    await page.goto('/')
    const chat = await openClicky(page)
    await chat.getByRole('button', { name: '¿Qué es ClassClick?', exact: true }).click()

    await expect(chat).toContainText('Respuesta de prueba para la conversación de Clicky.')
    await expect.poll(() => assistant.created).toBe(1)

    await page.getByRole('link', { name: /ClassClick Fitness/i }).first().click()
    await expect(page).toHaveURL(/\/fitness$/)

    await expect(page.getByTestId('clicky-chat')).toBeVisible()
    await expect(page.getByTestId('clicky-chat')).toContainText(
      'Respuesta de prueba para la conversación de Clicky.',
    )

    await page.reload()
    const reopened = await openClicky(page)
    await expect(reopened).toContainText('Respuesta de prueba para la conversación de Clicky.')
    await expect.poll(() => assistant.created).toBe(1)
  })

  test('las acciones rápidas envían el contexto comercial correcto', async ({ page }) => {
    const sentMessages: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/messages')) {
        const body = request.postDataJSON() as { content?: string }
        if (body.content) sentMessages.push(body.content)
      }
    })
    await mockPublicAssistant(page)

    await page.goto('/deportiva')
    const chat = await openClicky(page)

    await chat.getByRole('button', { name: 'Quiero contratar', exact: true }).click()
    await expect.poll(() => sentMessages.at(-1)).toBe('Quiero contratar para Deportiva')

    await chat.getByPlaceholder('Escribí tu consulta...').fill('¿Puedo cobrar con Mercado Pago?')
    await chat.getByRole('button', { name: 'Enviar mensaje' }).click()
    await expect.poll(() => sentMessages.at(-1)).toBe('¿Puedo cobrar con Mercado Pago?')
  })

  test('el chat es usable en móvil sin desbordar y se cierra correctamente', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockClickyCapabilities(page)
    await page.goto('/natatorios')
    const chat = await openClicky(page)

    const box = await chat.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(391)
    await expect(chat.getByPlaceholder('Escribí tu consulta...')).toBeVisible()

    await chat.getByRole('button', { name: 'Cerrar chat' }).click()
    await expect(page.getByRole('button', { name: 'Abrir chat con Clicky', exact: true })).toBeVisible()
  })
})
