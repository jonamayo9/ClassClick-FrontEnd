import { writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { chromium } from '@playwright/test'
import { publicRoutes } from './public-routes.mjs'

const baseUrl = process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:8088'
const expectedSitemapBase = 'https://classclick.com.ar'
const failures = []
const warnings = []
const rows = []
const statusCache = new Map()

function fail(path, message) {
  failures.push({ path, message })
  console.error(`FAIL ${path}: ${message}`)
}

function warn(path, message) {
  warnings.push({ path, message })
  console.warn(`WARN ${path}: ${message}`)
}

async function fetchPath(path) {
  const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' })
  const body = await response.text()
  return { response, body }
}

function text(node) {
  return (node?.textContent || '').replace(/\s+/g, ' ').trim()
}

function parseJsonLd(dom) {
  const scripts = [...dom.window.document.querySelectorAll('script[type="application/ld+json"]')]
  const parsed = []
  for (const script of scripts) {
    try {
      parsed.push(JSON.parse(script.textContent || ''))
    } catch {
      fail('JSON-LD', `JSON inválido en ${dom.window.document.title}`)
    }
  }
  return parsed
}

function typesOf(jsonLd) {
  return jsonLd.flatMap((item) => {
    const type = item?.['@type']
    if (Array.isArray(type)) return type
    return type ? [type] : []
  })
}

function canonicalExpected(path) {
  return path === '/' ? `${expectedSitemapBase}/` : `${expectedSitemapBase}${path}`
}

async function checkInternalLinks(path, html, dom) {
  const links = [...dom.window.document.querySelectorAll('a[href]')]
    .map((anchor) => anchor.getAttribute('href') || '')
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
    .map((href) => href.split('#')[0].split('?')[0])
    .filter((href) => href && !href.startsWith('/api') && !href.startsWith('/assets'))

  for (const link of new Set(links)) {
    if (!statusCache.has(link)) {
      try {
        const { response } = await fetchPath(link)
        statusCache.set(link, response.status)
      } catch {
        statusCache.set(link, 0)
      }
    }
    const status = statusCache.get(link)
    if (status >= 400 || status === 0) fail(path, `enlace interno roto ${link} (${status})`)
  }
  return new Set(links).size
}

function shingles(textValue, size = 5) {
  const words = textValue.toLowerCase().replace(/[^a-záéíóúñü0-9\s]/gi, ' ').split(/\s+/).filter(Boolean)
  const set = new Set()
  for (let i = 0; i + size <= words.length; i += 1) set.add(words.slice(i, i + size).join(' '))
  return set
}

function similarity(a, b) {
  if (a.size === 0 || b.size === 0) return 0
  let intersection = 0
  for (const item of a) if (b.has(item)) intersection += 1
  return intersection / (a.size + b.size - intersection)
}

for (const route of publicRoutes) {
  const { response, body } = await fetchPath(route.path)
  if (response.status !== 200) {
    fail(route.path, `status ${response.status}`)
    continue
  }
  if (/noindex/i.test(response.headers.get('x-robots-tag') || '')) {
    fail(route.path, 'X-Robots-Tag noindex inesperado en página pública')
  }

  const dom = new JSDOM(body)
  const doc = dom.window.document
  const title = doc.title.trim()
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || ''
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || ''
  const robots = doc.querySelector('meta[name="robots"]')?.getAttribute('content') || ''
  const viewport = doc.querySelector('meta[name="viewport"]')?.getAttribute('content') || ''
  const h1s = [...doc.querySelectorAll('h1')].map(text)
  const h2s = [...doc.querySelectorAll('h2')].map(text)
  const h3s = [...doc.querySelectorAll('h3')].map(text)
  const images = [...doc.querySelectorAll('img')]
  const imagesWithoutAlt = images.filter((img) => !img.hasAttribute('alt'))
  const imagesEmptyAlt = images.filter((img) => img.getAttribute('alt') === '')
  const jsonLd = parseJsonLd(dom)
  const jsonLdTypes = typesOf(jsonLd)
  const mainText = text(doc.querySelector('main') || doc.body)
  const internalLinks = await checkInternalLinks(route.path, body, dom)

  if (!title) fail(route.path, 'sin title')
  if (title.length > 70) warn(route.path, `title largo (${title.length})`)
  if (!description) fail(route.path, 'sin meta description')
  if (description.length > 170) warn(route.path, `description larga (${description.length})`)
  if (h1s.length !== 1) fail(route.path, `H1 count ${h1s.length}`)
  if (h2s.length === 0) warn(route.path, 'sin H2')
  if (h2s.length === 0 && h3s.length > 0) warn(route.path, 'H3 sin H2')
  if (canonical !== canonicalExpected(route.path)) fail(route.path, `canonical ${canonical}, esperado ${canonicalExpected(route.path)}`)
  if (!/index/i.test(robots) || /noindex/i.test(robots)) fail(route.path, `robots ${robots || 'sin directiva'}`)
  if (!viewport.includes('width=device-width')) fail(route.path, 'viewport móvil ausente')

  for (const [key, selectors] of [
    ['og:title', ['meta[property="og:title"]']],
    ['og:description', ['meta[property="og:description"]']],
    ['og:url', ['meta[property="og:url"]']],
    ['og:image', ['meta[property="og:image"]']],
    ['twitter:card', ['meta[name="twitter:card"]', 'meta[property="twitter:card"]']],
    ['twitter:title', ['meta[name="twitter:title"]', 'meta[property="twitter:title"]']],
    ['twitter:description', ['meta[name="twitter:description"]', 'meta[property="twitter:description"]']],
    ['twitter:image', ['meta[name="twitter:image"]', 'meta[property="twitter:image"]']],
  ]) {
    if (!selectors.some((selector) => doc.querySelector(selector)?.getAttribute('content'))) fail(route.path, `falta ${key}`)
  }

  if (imagesWithoutAlt.length > 0) fail(route.path, `${imagesWithoutAlt.length} imágenes sin atributo alt`)
  if (jsonLd.length === 0) fail(route.path, 'sin datos estructurados')
  if (!jsonLdTypes.some((type) => ['WebPage', 'CollectionPage', 'ContactPage', 'Article'].includes(type))) {
    fail(route.path, `sin tipo de página estructurado (${jsonLdTypes.join(', ')})`)
  }
  if (!jsonLdTypes.includes('Organization')) fail(route.path, 'sin Organization')
  if (jsonLdTypes.includes('FAQPage')) {
    const faq = jsonLd.find((item) => item?.['@type'] === 'FAQPage')
    const questions = (faq?.mainEntity || []).map((question) => question.name)
    if (questions.length === 0) fail(route.path, 'FAQPage sin preguntas')
    if (questions.length > 0 && !questions.some((question) => mainText.includes(question))) {
      fail(route.path, 'FAQPage no coincide con preguntas visibles')
    }
  }
  if (jsonLdTypes.includes('Article')) {
    const article = jsonLd.find((item) => item?.['@type'] === 'Article')
    for (const field of ['headline', 'datePublished', 'dateModified', 'author']) {
      if (!article?.[field]) fail(route.path, `Article sin ${field}`)
    }
  }
  if (route.path !== '/' && !jsonLdTypes.includes('BreadcrumbList') && !['/privacidad', '/terminos'].includes(route.path)) {
    warn(route.path, 'sin BreadcrumbList')
  }

  rows.push({
    path: route.path,
    status: response.status,
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    canonical,
    robots,
    h1: h1s[0] || '',
    h1Count: h1s.length,
    h2Count: h2s.length,
    h3Count: h3s.length,
    images: images.length,
    imagesWithoutAlt: imagesWithoutAlt.length,
    imagesEmptyAlt: imagesEmptyAlt.length,
    internalLinks,
    jsonLdTypes: [...new Set(jsonLdTypes)],
    mainTextLength: mainText.length,
    shingles: shingles(mainText),
  })
}

const sitemapResponse = await fetch(`${baseUrl}/sitemap.xml`)
const sitemap = await sitemapResponse.text()
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
for (const route of publicRoutes) {
  const expected = `${expectedSitemapBase}${route.path}`
  if (!sitemapLocs.includes(expected)) fail('/sitemap.xml', `falta ${route.path}`)
}
for (const loc of sitemapLocs) {
  const path = loc.replace(expectedSitemapBase, '') || '/'
  if (!publicRoutes.some((route) => route.path === path)) fail('/sitemap.xml', `URL extra ${loc}`)
}

for (const [key, label] of [['title', 'title'], ['description', 'description'], ['h1', 'H1']]) {
  const map = new Map()
  for (const row of rows) {
    const value = row[key]
    if (!map.has(value)) map.set(value, [])
    map.get(value).push(row.path)
  }
  for (const [value, paths] of map) if (paths.length > 1) fail('duplicados', `${label} repetido en ${paths.join(', ')}: ${value}`)
}

const similar = []
for (let i = 0; i < rows.length; i += 1) {
  for (let j = i + 1; j < rows.length; j += 1) {
    const score = similarity(rows[i].shingles, rows[j].shingles)
    if (score >= 0.72) similar.push({ a: rows[i].path, b: rows[j].path, score: Math.round(score * 100) / 100 })
  }
}

const privatePaths = ['/admin', '/login', '/student', '/fitness/demo/dashboard']
for (const path of privatePaths) {
  const { response } = await fetchPath(path)
  const robotsHeader = response.headers.get('x-robots-tag') || ''
  if (!/noindex/i.test(robotsHeader)) fail(path, `ruta privada sin X-Robots-Tag noindex (${robotsHeader || 'sin cabecera'})`)
}
const homeResponse = await fetch(`${baseUrl}/`)
if (/noindex/i.test(homeResponse.headers.get('x-robots-tag') || '')) fail('/', 'home con X-Robots-Tag noindex')

const notFoundPath = `/seo-audit-inexistente-${Date.now()}`
const notFound = await fetch(`${baseUrl}${notFoundPath}`)
const notFoundHtml = await notFound.text()
if (notFound.status !== 404) fail(notFoundPath, `404 esperado, recibido ${notFound.status}`)
if (!/noindex/i.test(notFoundHtml)) fail(notFoundPath, '404 sin noindex')

const redirect = await fetch(`${baseUrl}/educacion`, { redirect: 'manual' })
if (redirect.status !== 301) fail('/educacion', `redirect ${redirect.status}`)

const browser = await chromium.launch()
const context = await browser.newContext()
const page = await context.newPage()
for (const width of [390, 1440]) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
  for (const route of publicRoutes) {
    await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(120)
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    if (metrics.scrollWidth > metrics.clientWidth + 1) {
      fail(route.path, `overflow horizontal @${width} (${metrics.scrollWidth}>${metrics.clientWidth})`)
    }
  }
}
await browser.close()

const output = {
  generatedAt: new Date().toISOString(),
  baseUrl,
  pages: rows.map(({ shingles: _shingles, ...row }) => row),
  sitemap: { count: sitemapLocs.length, urls: sitemapLocs },
  duplicates: failures.filter((failure) => failure.path === 'duplicados'),
  similarContent: similar,
  failures,
  warnings,
}
writeFileSync('test-results/seo-audit.json', JSON.stringify(output, null, 2), 'utf8')

console.log('\n[seo-audit] Resumen')
console.log(JSON.stringify({
  pages: rows.length,
  sitemap: sitemapLocs.length,
  failures: failures.length,
  warnings: warnings.length,
  duplicateTitles: failures.filter((failure) => failure.path === 'duplicados' && failure.message.includes('title')).length,
  duplicateDescriptions: failures.filter((failure) => failure.path === 'duplicados' && failure.message.includes('description')).length,
  duplicateH1: failures.filter((failure) => failure.path === 'duplicados' && failure.message.includes('H1')).length,
  similarContent: similar.slice(0, 10),
}, null, 2))
if (failures.length > 0) process.exit(1)
