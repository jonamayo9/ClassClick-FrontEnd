import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { publicRoutes } from './public-routes.mjs'

const container = 'classclick-nginx-seo-check'
const port = Number(process.env.NGINX_TEST_PORT || 8088)
const externalBase = process.env.PUBLIC_BASE_URL
const baseUrl = externalBase || `http://127.0.0.1:${port}`
const failures = []
const results = []

function fail(message, detail = '') {
  failures.push({ message, detail })
  console.error(`FAIL ${message}${detail ? ` — ${detail}` : ''}`)
}

function ok(message) {
  console.log(`OK   ${message}`)
}

function docker(args, options = {}) {
  return execFileSync('docker', args, { stdio: 'pipe', ...options })
}

async function get(path, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    headers: { 'accept-encoding': 'gzip', ...(options.headers || {}) },
    ...options,
  })
}

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await get('/')
      if (response.status === 200) return
    } catch {
      // esperando
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500))
  }
  throw new Error('Nginx no respondió en el tiempo esperado')
}

function checkHtml(path, html, staticPage = false) {
  if (!html.includes('<h1')) fail(`${path}: sin H1 en HTML inicial`)
  if (!html.includes('<meta name="description"')) fail(`${path}: sin meta description`)
  if (!html.includes('<link rel="canonical"')) fail(`${path}: sin canonical`)
  if (!html.includes('application/ld+json')) fail(`${path}: sin JSON-LD`)
  if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) fail(`${path}: noindex inesperado`)
  if (staticPage) {
    if (!html.includes('<main') && !html.includes('<article')) fail(`${path}: sin contenido principal estático`)
  } else if (!html.includes('id="root"')) {
    fail(`${path}: sin contenedor de aplicación`)
  }
}

async function checkPublicRoute(route) {
  const response = await get(route.path)
  const html = await response.text()
  const headers = response.headers
  results.push({ path: route.path, status: response.status, type: headers.get('content-type') })

  if (response.status !== 200) fail(`${route.path}: status ${response.status}, se esperaba 200`)
  if (!headers.get('content-type')?.includes('text/html')) fail(`${route.path}: content-type ${headers.get('content-type')}`)
  if (headers.get('x-content-type-options') !== 'nosniff') fail(`${route.path}: falta X-Content-Type-Options`)
  if (!headers.get('cache-control')?.includes('no-cache')) fail(`${route.path}: cache-control ${headers.get('cache-control')}`)
  checkHtml(route.path, html, route.path === '/privacidad' || route.path === '/terminos')
  ok(`${route.path} 200 · HTML prerenderizado`)
}

async function checkRedirect(path, expectedLocation) {
  const response = await get(path)
  const location = response.headers.get('location')
  const normalized = location ? new URL(location, baseUrl) : null
  const actual = normalized ? `${normalized.pathname}${normalized.hash}` : location
  if (response.status !== 301) fail(`${path}: status ${response.status}, se esperaba 301`)
  if (actual !== expectedLocation) fail(`${path}: Location ${actual}, se esperaba ${expectedLocation}`)
  if (response.status === 301 && actual === expectedLocation) ok(`${path} → ${actual} (301)`)
}

async function checkAppShell(path) {
  const response = await get(path)
  const html = await response.text()
  if (response.status !== 200) fail(`${path}: status ${response.status}, se esperaba 200 para ruta interna SPA`)
  if (!html.includes('id="root"')) fail(`${path}: no se sirvió la shell de la SPA`)
  if (response.status === 200 && html.includes('id="root"')) ok(`${path} 200 · shell SPA`)
}

async function checkNotFound() {
  const path = `/ruta-inexistente-${Date.now()}`
  const response = await get(path)
  const html = await response.text()
  if (response.status !== 404) fail(`${path}: status ${response.status}, se esperaba 404 real`)
  if (!/noindex/i.test(html)) fail(`${path}: la página 404 no tiene noindex`)
  if (!html.includes('404')) fail(`${path}: la respuesta 404 no contiene el contenido esperado`)
  if (response.status === 404 && /noindex/i.test(html)) ok(`${path} 404 real · noindex`)
}

async function checkAsset() {
  const html = readFileSync(resolve('dist/index.html'), 'utf8')
  const match = html.match(/src="(\/assets\/[^"]+\.js)"/)
  if (!match) {
    fail('No se encontró el asset principal en dist/index.html')
    return
  }
  const response = await get(match[1])
  const cache = response.headers.get('cache-control') || ''
  const encoding = response.headers.get('content-encoding') || ''
  if (response.status !== 200) fail(`${match[1]}: status ${response.status}`)
  if (!cache.includes('immutable')) fail(`${match[1]}: cache-control ${cache}`)
  if (!encoding.includes('gzip')) fail(`${match[1]}: sin compresión gzip (${encoding || 'sin content-encoding'})`)
  if (response.status === 200 && cache.includes('immutable') && encoding.includes('gzip')) {
    ok(`${match[1]} 200 · gzip · cache inmutable`)
  }
}

async function checkSitemapAndRobots() {
  const sitemap = await get('/sitemap.xml')
  const sitemapText = await sitemap.text()
  if (sitemap.status !== 200) fail(`/sitemap.xml: status ${sitemap.status}`)
  for (const route of publicRoutes) {
    if (!sitemapText.includes(`https://classclick.com.ar${route.path}`)) {
      fail(`/sitemap.xml: falta ${route.path}`)
    }
  }
  if (!sitemapText.includes('https://classclick.com.ar/')) fail('/sitemap.xml: falta la home')

  const robots = await get('/robots.txt')
  const robotsText = await robots.text()
  if (robots.status !== 200) fail(`/robots.txt: status ${robots.status}`)
  if (!/Sitemap:\s*https:\/\/classclick\.com\.ar\/sitemap\.xml/i.test(robotsText)) {
    fail('/robots.txt: sin referencia al sitemap')
  }
  if (!/Disallow:\s*\/admin/i.test(robotsText)) fail('/robots.txt: no bloquea /admin')

  if (sitemap.status === 200 && robots.status === 200) ok('/sitemap.xml y /robots.txt válidos')
}

let started = false
try {
  if (!externalBase) {
    try {
      execFileSync('docker', ['info'], { stdio: 'ignore' })
    } catch {
      console.log('[nginx-check] Docker no está disponible; se omite la prueba local de Nginx.')
      process.exit(0)
    }

    try { docker(['rm', '-f', container]) } catch { /* no existía */ }
    const dist = resolve('dist')
    const conf = resolve('infra/nginx/classclick.conf')
    docker([
      'run', '-d', '--name', container,
      '-p', `${port}:8080`,
      '-v', `${dist}:/usr/share/nginx/html:ro`,
      '-v', `${conf}:/etc/nginx/conf.d/default.conf:ro`,
      'nginx:alpine',
    ])
    started = true
  }

  await waitForServer()
  console.log(`[nginx-check] Validando ${baseUrl}`)

  for (const route of publicRoutes) {
    await checkPublicRoute(route)
  }

  await checkRedirect('/educacion', '/educativa')
  await checkRedirect('/deportes', '/deportiva')
  await checkRedirect('/gimnasios', '/fitness')
  await checkRedirect('/natatorio', '/natatorios')
  await checkRedirect('/funciones', '/funcionalidades')
  await checkRedirect('/contact', '/contacto')

  await checkAppShell('/admin')
  await checkAppShell('/fitness/demo/dashboard')
  await checkAppShell('/natatorios/demo/clase-de-prueba')
  await checkAppShell('/login')

  await checkNotFound()
  await checkSitemapAndRobots()
  await checkAsset()
} catch (error) {
  fail('Error ejecutando la validación Nginx', String(error))
} finally {
  if (started) {
    try { docker(['rm', '-f', container]) } catch { /* ignorar */ }
  }
}

console.log('\n[nginx-check] Resumen')
console.log(JSON.stringify({ baseUrl, checks: results.length, failures }, null, 2))
if (failures.length > 0) process.exit(1)
