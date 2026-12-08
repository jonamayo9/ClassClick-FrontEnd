import { expect, test } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

const BASE = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173'

async function prepare(page: import('@playwright/test').Page, stalePushFlag = false) {
  const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
  await mockApi(page, { company: session.company, user: session.user })
  if (stalePushFlag) {
    await page.addInitScript(() => localStorage.setItem('classclick_push_subscribed', 'true'))
  }
  return session
}

test.describe('PWA — manifest e instalabilidad', () => {
  test('manifest válido, iconos y metadatos', async ({ page, request }) => {
    await prepare(page)
    const response = await request.get(`${BASE}/manifest.json`)
    expect(response.ok()).toBe(true)
    const manifest = await response.json()

    expect(manifest.name).toBe('ClassClick')
    expect(manifest.short_name).toBe('ClassClick')
    expect(manifest.start_url).toBeTruthy()
    expect(manifest.scope).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.orientation).toBe('any')
    expect(manifest.theme_color).toBeTruthy()
    expect(manifest.background_color).toBeTruthy()

    const icons = manifest.icons as Array<{ src: string; sizes: string; purpose: string; type: string }>
    expect(icons.some((icon) => icon.sizes === '192x192' && icon.purpose.includes('any'))).toBe(true)
    expect(icons.some((icon) => icon.sizes === '512x512' && icon.purpose.includes('any'))).toBe(true)
    expect(icons.some((icon) => icon.purpose.includes('maskable'))).toBe(true)

    for (const icon of icons) {
      const iconResponse = await request.get(`${BASE}${icon.src}`)
      expect(iconResponse.ok(), `icono ${icon.src}`).toBe(true)
      expect(iconResponse.headers()['content-type']).toContain('image/png')
    }

    await page.goto('/')
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.json')
    await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', /#/)
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)
    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  })

  test('service worker se registra y controla la página', async ({ page }) => {
    await prepare(page)
    await page.goto('/')
    await page.waitForLoadState('load')

    const registration = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return null
      const reg = await navigator.serviceWorker.ready
      return {
        scope: reg.scope,
        active: !!reg.active,
        script: reg.active?.scriptURL ?? '',
      }
    })

    expect(registration).not.toBeNull()
    expect(registration!.active).toBe(true)
    expect(registration!.scope).toContain('/')
    expect(registration!.script).toContain('/service-worker.js')

    // clients.claim() toma el control sin recargar ni interrumpir formularios.
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
      .toBe(true)
  })

  test('el service worker no cachea respuestas autenticadas ni tokens', async ({ page }) => {
    await prepare(page)
    await page.goto('/admin')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)

    const result = await page.evaluate(async () => {
      const cacheNames = await caches.keys()
      const urls: string[] = []
      const possibleToken = 'e2e-token'
      let tokenFound = false
      for (const name of cacheNames) {
        const cache = await caches.open(name)
        for (const request of await cache.keys()) {
          urls.push(request.url)
          if (request.url.includes('/api/')) tokenFound = tokenFound || true
          const response = await cache.match(request)
          if (response) {
            const text = await response.clone().text().catch(() => '')
            if (text.includes(possibleToken)) tokenFound = true
          }
        }
      }
      return { cacheNames, urls, tokenFound }
    })

    expect(result.cacheNames.some((name) => name.startsWith('classclick-'))).toBe(true)
    expect(result.urls.filter((url) => url.includes('/api/')), 'API autenticada cacheada').toEqual([])
    expect(result.tokenFound, 'token encontrado en caché').toBe(false)
  })

  test('las escrituras a la API no se cachean ni se reintentan', async ({ page }) => {
    await prepare(page)
    await page.goto('/')
    await page.waitForLoadState('load')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
      .toBe(true)

    let writeRequests = 0
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().includes('/api/sw-write-probe')) {
        writeRequests += 1
      }
    })

    const status = await page.evaluate(async () => {
      const response = await fetch('/api/sw-write-probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: 1 }),
      })
      return response.status
    })

    expect(status).toBe(200)
    expect(writeRequests, 'la escritura se envió más de una vez').toBe(1)

    const cachedUrls = await page.evaluate(async () => {
      const urls: string[] = []
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        urls.push(...(await cache.keys()).map((request) => request.url))
      }
      return urls
    })

    expect(cachedUrls.filter((url) => url.includes('/api/sw-write-probe'))).toEqual([])
  })

  test('la shell y los assets quedan disponibles para uso offline', async ({ page, context }) => {
    await prepare(page)
    await page.goto('/admin/students')
    await page.waitForLoadState('load')
    await expect(page.getByRole('heading', { level: 1, name: 'Alumnos' })).toBeVisible()
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
      .toBe(true)

    // Segunda carga ya controlada por el SW: los assets de la ruta visitada se
    // guardan en Cache Storage además de la shell.
    await page.reload({ waitUntil: 'load' })
    await expect(page.getByRole('heading', { level: 1, name: 'Alumnos' })).toBeVisible()
    await expect
      .poll(async () => page.evaluate(async () => {
        const cacheName = (await caches.keys()).find((key) => key.startsWith('classclick-'))
        if (!cacheName) return false
        const cache = await caches.open(cacheName)
        return !!(await cache.match('/'))
      }), { timeout: 10000 })
      .toBe(true)

    await context.setOffline(true)
    try {
      await page.goto('/admin/students', { waitUntil: 'domcontentloaded', timeout: 15000 })
      await expect(page.getByRole('heading', { level: 1, name: 'Alumnos' })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Sin conexión' })).toHaveCount(0)
    } finally {
      await context.setOffline(false)
    }
  })

  test('modo offline informa correctamente y se recupera al reconectar', async ({ page, context }) => {
    await prepare(page)
    await page.goto('/')
    await page.waitForLoadState('load')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
      .toBe(true)

    // Sin shell cacheado, la navegación offline debe mostrar la pantalla de aviso.
    await page.evaluate(async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
    })

    await context.setOffline(true)
    let bodyText = ''
    try {
      await page.goto('/admin', { waitUntil: 'domcontentloaded', timeout: 15000 })
      bodyText = await page.locator('body').innerText()
    } catch {
      bodyText = await page.locator('body').innerText().catch(() => '')
    }
    expect(bodyText).toMatch(/Sin conexión/i)

    await context.setOffline(false)
    await page.goto('/')
    await expect
      .poll(async () => (await page.locator('body').innerText()).trim().length, { timeout: 15000 })
      .toBeGreaterThan(20)
  })
})

test.describe('PWA — actualización segura', () => {
  test('el install no activa por la fuerza y la actualización espera confirmación', async ({ request }) => {
    const response = await request.get(`${BASE}/service-worker.js`)
    expect(response.ok()).toBe(true)
    const source = await response.text()

    const installBlock = source.match(/addEventListener\('install'[\s\S]*?\n\}\)/)
    expect(installBlock).not.toBeNull()
    expect(installBlock![0]).not.toContain('skipWaiting')

    expect(source).toContain("event.data?.type === 'SKIP_WAITING'")
    expect(source).toContain('self.skipWaiting()')
    expect(source).toContain('offlineResponse')
    expect(source).toContain("url.pathname.startsWith('/api')")
    expect(source).toContain("request.headers.has('Authorization')")
    expect(source).toContain("request.method !== 'GET'")
    expect(source).toContain('isCacheableResponse')
    expect(source).toContain("cache: 'no-store'")
    expect(source).toContain('trimCache')
    // Las peticiones no manejadas no se reenvían con respondWith(fetch(...)):
    // eso evita interceptaciones redundantes y posibles duplicados.
    expect(source).not.toContain('respondWith(fetch(request))')
  })
})

test.describe('PWA — notificaciones', () => {
  test('el estado visual refleja la suscripción real y no queda desactualizado', async ({ page, context }) => {
    await context.grantPermissions(['notifications'], { origin: BASE })
    await prepare(page, true)
    await page.goto('/admin')
    await page.waitForLoadState('load')
    await page.waitForTimeout(800)

    const permission = await page.evaluate(() => Notification.permission)

    await page.getByRole('button', { name: 'Notificaciones' }).click()
    const panel = page.getByRole('dialog', { name: 'Notificaciones' })
    await expect(panel).toBeVisible()
    await expect(panel.getByText('Notificaciones push')).toBeVisible()

    if (permission === 'denied') {
      // Chromium headless deniega notificaciones: se valida el mensaje correcto
      // y que un estado local obsoleto no muestre "Activadas".
      await expect(panel.getByText('Bloqueadas por el navegador. Habilitalas en la configuración del sitio.')).toBeVisible()
    } else {
      await expect(panel.getByText('Desactivadas en este dispositivo.')).toBeVisible()
    }
    await expect(panel.getByText('Activadas en este dispositivo.')).toHaveCount(0)

    // La marca local obsoleta se corrige al leer el estado real.
    expect(
      await page.evaluate(() => localStorage.getItem('classclick_push_subscribed')),
    ).toBeNull()
  })
})
