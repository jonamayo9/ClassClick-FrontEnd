import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { publicRoutes } from './public-routes.mjs'

const dist = resolve(process.env.DIST_DIR || 'dist')
const port = Number(process.env.PRERENDER_PORT || 4176)
const baseUrl = `http://127.0.0.1:${port}`

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

if (process.env.SKIP_PRERENDER === '1') {
  console.log('[prerender] SKIP_PRERENDER=1, omitiendo.')
  process.exit(0)
}

if (!existsSync(join(dist, 'index.html'))) {
  console.error('[prerender] No existe dist/index.html. Ejecutá vite build primero.')
  process.exit(1)
}

// Importante: usar siempre la shell original para que las etiquetas dinámicas
// de una página no se filtren a las siguientes durante el prerenderizado.
// Si dist/index.html ya tuviera contenido de una ejecución previa, se vacía
// el contenedor #root conservando head, estilos y scripts.
const rawShell = readFileSync(join(dist, 'index.html'), 'utf8')
const rootStart = rawShell.indexOf('<div id="root">')
const scriptStart = rawShell.indexOf('<script type="module"', rootStart)
const shellTemplate =
  rootStart !== -1 && scriptStart !== -1
    ? `${rawShell.slice(0, rootStart)}<div id="root"></div>\n    ${rawShell.slice(scriptStart)}`
    : rawShell

// Vite inyecta modulepreload en tiempo de ejecución para los chunks de la
// página prerenderizada. Al guardar el HTML de la home como shell de la SPA,
// esos preloads hacen que CUALQUIER ruta descargue el JS de la landing.
// Conservamos únicamente los preloads que ya estaban en la shell original.
const allowedModulePreloads = new Set(
  [...rawShell.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map((match) => match[1]),
)

function sanitizeModulePreloads(html) {
  return html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, (tag) => {
    const href = /href="([^"]+)"/.exec(tag)?.[1]
    return href && allowedModulePreloads.has(href) ? tag : ''
  })
}

const server = createServer((request, response) => {
  try {
    const url = new URL(request.url || '/', baseUrl)
    const pathname = decodeURIComponent(url.pathname)
    let filePath = join(dist, pathname)
    let useShell = url.searchParams.has('prerender') && !extname(pathname)

    if (pathname.endsWith('/')) filePath = join(filePath, 'index.html')
    if (!useShell && (!existsSync(filePath) || !statSync(filePath).isFile())) {
      const candidate = `${filePath}.html`
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        filePath = candidate
      } else {
        useShell = true
      }
    }

    const body = useShell ? shellTemplate : readFileSync(filePath)
    response.writeHead(200, {
      'content-type': useShell ? mime['.html'] : mime[extname(filePath)] || 'application/octet-stream',
      'cache-control': 'no-store',
    })
    response.end(body)
  } catch (error) {
    response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
    response.end(String(error))
  }
})

await new Promise((resolvePromise) => server.listen(port, '127.0.0.1', resolvePromise))

let browser
try {
  const { chromium } = await import('@playwright/test')
  browser = await chromium.launch()
} catch (error) {
  console.warn('[prerender] Playwright no está disponible; se omite el prerenderizado.')
  console.warn(String(error))
  server.close()
  process.exit(0)
}

const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  serviceWorkers: 'block',
})
const page = await context.newPage()
const failures = []
let diagnostics = []
page.on('pageerror', (error) => diagnostics.push(`pageerror: ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') diagnostics.push(`console: ${message.text()}`)
})

// El prerender guarda el DOM ya renderizado por el cliente, por lo que dos
// nodos de texto adyacentes en React se serializan como uno solo. Al hidratar,
// React compara nodo por nodo y falla con el error #418. Detectamos esos casos
// mientras el árbol todavía es el del cliente para no publicar HTML roto.
async function findAdjacentTextNodes() {
  return page.evaluate(() => {
    const root = document.getElementById('root')
    if (!root) return []
    const out = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const next = node.nextSibling
      if (!next || next.nodeType !== 3) continue
      const left = (node.nodeValue || '').trim()
      const right = (next.nodeValue || '').trim()
      if (!left && !right) continue
      const parent = node.parentElement
      out.push({
        tag: parent?.tagName ?? '',
        text: (parent?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
      })
    }
    return out
  })
}

const textNodeWarnings = []

async function renderRoute(path) {
  diagnostics = []
  await page.goto(`${baseUrl}${path}?prerender=1`, { waitUntil: 'networkidle', timeout: 45000 })
  await page.waitForSelector('h1', { timeout: 15000 })
  await page.waitForTimeout(250)
  const adjacent = await findAdjacentTextNodes()
  if (adjacent.length > 0) textNodeWarnings.push({ path, adjacent })
  const rawHtml = await page.evaluate(() => `<!doctype html>\n${document.documentElement.outerHTML}`)
  // Vite inyecta modulepreloads con la URL absoluta del servidor de prerender.
  // Se convierten a rutas relativas para que funcionen en el dominio real.
  const normalized = rawHtml
    .replaceAll(baseUrl, '')
    .replaceAll(`http://localhost:${port}`, '')
  const pageHtml = normalized.replace('<div id="root">', `<div id="root" data-prerender-route="${path}">`)
  // Sólo la home se usa como fallback de la SPA. En el resto de páginas
  // prerenderizadas los preloads propios sí son útiles.
  const html = path === '/' ? sanitizeModulePreloads(pageHtml) : pageHtml

  const target = path === '/' ? join(dist, 'index.html') : join(dist, path.replace(/^\//, ''), 'index.html')
  mkdirSync(resolve(target, '..'), { recursive: true })
  writeFileSync(target, html, 'utf8')
  return html.length
}

console.log(`[prerender] Generando ${publicRoutes.length} rutas públicas...`)
for (const route of publicRoutes) {
  try {
    const size = await renderRoute(route.path)
    console.log(`[prerender] OK ${route.path} (${Math.round(size / 1024)} KB)`)
  } catch (error) {
    failures.push({ path: route.path, error: String(error) })
    console.error(`[prerender] FAIL ${route.path}: ${String(error)}`)
    if (diagnostics.length > 0) {
      console.error(`[prerender] Diagnóstico ${route.path}:\n${diagnostics.slice(-8).join('\n')}`)
    }
  }
}

try {
  await renderRoute('/404')
  writeFileSync(join(dist, '404.html'), readFileSync(join(dist, '404', 'index.html')), 'utf8')
  rmSync(join(dist, '404'), { recursive: true, force: true })
  console.log('[prerender] OK /404')
} catch (error) {
  console.warn(`[prerender] No se pudo generar 404.html: ${String(error)}`)
}

if (textNodeWarnings.length > 0) {
  console.warn('[prerender] AVISO: nodos de texto adyacentes que fallarán al hidratar (error #418 de React).')
  for (const warning of textNodeWarnings) {
    console.warn(`[prerender] ${warning.path}`)
    for (const item of warning.adjacent.slice(0, 10)) {
      console.warn(`  <${item.tag.toLowerCase()}> ${item.text}`)
    }
  }
}

const today = new Date().toISOString().slice(0, 10)
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicRoutes
  .map(
    (route) =>
      `  <url><loc>https://classclick.com.ar${route.path}</loc><lastmod>${today}</lastmod><changefreq>${route.changefreq}</changefreq><priority>${route.priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`
writeFileSync(join(dist, 'sitemap.xml'), sitemap, 'utf8')
console.log(`[prerender] Sitemap generado en dist/sitemap.xml (${publicRoutes.length} URLs).`)

await context.close()
await browser.close()
server.close()

if (failures.length > 0) {
  console.error(`[prerender] ${failures.length} rutas fallaron.`)
  if (process.env.PRERENDER_STRICT === '1') process.exit(1)
} else {
  console.log('[prerender] Prerenderizado completo.')
}
