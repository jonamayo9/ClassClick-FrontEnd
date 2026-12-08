import { expect, test } from '@playwright/test'
import { publicRoutes } from '../scripts/public-routes.mjs'

const SITE = 'https://classclick.com.ar'

test.describe('SEO público', () => {
  for (const route of publicRoutes) {
    test(`${route.path} tiene HTML prerenderizado y metadatos`, async ({ request }) => {
      const response = await request.get(route.path, { failOnStatusCode: false })
      expect(response.status()).toBe(200)
      expect(response.headers()['x-robots-tag'] || '').not.toMatch(/noindex/i)

      const html = await response.text()
      expect(html).toMatch(/<h1[\s>]/i)
      expect(html).toMatch(/<meta[^>]+name="description"[^>]+content="[^"]{40,}"/i)
      expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="[^"]+"/i)
      expect(html).toMatch(/<script[^>]+type="application\/ld\+json"/i)
      expect(html).toMatch(/<meta[^>]+name="viewport"[^>]+content="[^"]*width=device-width/i)
      expect(html).not.toMatch(/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i)

      const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || ''
      expect(title.length).toBeGreaterThan(20)
      expect(title).toMatch(/ClassClick/)
    })
  }

  test('el sitemap contiene exactamente las rutas públicas', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.status()).toBe(200)
    const xml = await response.text()
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
    expect(locs).toHaveLength(publicRoutes.length)
    for (const route of publicRoutes) {
      expect(locs).toContain(`${SITE}${route.path}`)
    }
  })

  test('robots bloquea rutas privadas y declara el sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt')
    expect(response.status()).toBe(200)
    const body = await response.text()
    expect(body).toMatch(/Sitemap:\s*https:\/\/classclick\.com\.ar\/sitemap\.xml/i)
    expect(body).toMatch(/Disallow:\s*\/admin/i)
    expect(body).toMatch(/Disallow:\s*\/login/i)
  })

  test('las rutas internas no se indexan', async ({ request }) => {
    for (const path of ['/admin', '/login', '/student', '/fitness/demo/dashboard']) {
      const response = await request.get(path)
      expect(response.status()).toBe(200)
      expect(response.headers()['x-robots-tag'] || '').toMatch(/noindex/i)
    }
  })

  test('la ruta inexistente responde 404 real y noindex', async ({ request }) => {
    const response = await request.get(`/seo-e2e-inexistente-${Date.now()}`, { failOnStatusCode: false })
    expect(response.status()).toBe(404)
    const html = await response.text()
    expect(html).toMatch(/noindex/i)
  })

  test('la redirección de URL antigua es 301 y sin cadena', async ({ request }) => {
    const response = await request.get('/educacion', { maxRedirects: 0 })
    expect(response.status()).toBe(301)
    expect(response.headers()['location']).toContain('/educativa')

    const target = await request.get('/educativa')
    expect(target.status()).toBe(200)
  })

  test('todas las rutas públicas responden sin overflow a 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const route of publicRoutes) {
      await page.goto(route.path, { waitUntil: 'domcontentloaded' })
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(metrics.scrollWidth, `${route.path} overflow`).toBeLessThanOrEqual(metrics.clientWidth + 1)
    }
  })
})
