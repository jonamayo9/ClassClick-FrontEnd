import { test } from '@playwright/test'
import { writeFileSync, mkdirSync } from 'node:fs'
import { mockApi } from './support/mock-api'
import { seedSession } from './support/session'

const LABEL = process.env.PERF_LABEL || 'run'
const OUT = 'docs/perf'
mkdirSync(OUT, { recursive: true })

const VIEWPORT = { width: 390, height: 844 }

test(`perf audit ${LABEL}`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORT, serviceWorkers: 'block' })
  const page = await context.newPage()

  await page.addInitScript(() => {
    const perf: {
      lcp: number
      lcpElement: string
      cls: number
      longTasks: number
      longTaskMs: number
      fcp: number
      navStart: number
    } = { lcp: 0, lcpElement: '', cls: 0, longTasks: 0, longTaskMs: 0, fcp: 0, navStart: 0 }
    ;(window as unknown as { __ccPerf: typeof perf }).__ccPerf = perf
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          perf.lcp = entry.startTime
          const element = (entry as PerformanceEntry & { element?: Element }).element
          if (element) perf.lcpElement = `${element.tagName}.${String(element.className).slice(0, 80)}`
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    } catch { /* unsupported */ }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean }
          if (!shift.hadRecentInput) perf.cls += shift.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    } catch { /* unsupported */ }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          perf.longTasks += 1
          perf.longTaskMs += entry.duration
        }
      }).observe({ type: 'longtask', buffered: true })
    } catch { /* unsupported */ }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') perf.fcp = entry.startTime
        }
      }).observe({ type: 'paint', buffered: true })
    } catch { /* unsupported */ }
  })

  const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
  await mockApi(page, { company: session.company, user: session.user })

  const apiRequests: Array<{
    path: string
    method: string
    status: number
    startMs: number
    durationMs: number
    transferSize: number
    encodedBodySize: number
    decodedBodySize: number
  }> = []
  const startedAt = new Map<string, number>()

  page.on('request', (request) => {
    if (request.url().includes('/api/')) startedAt.set(request.url(), Date.now())
  })
  page.on('response', async (response) => {
    if (!response.url().includes('/api/')) return
    try {
      const body = await response.body()
      const request = response.request()
      apiRequests.push({
        path: new URL(response.url()).pathname + new URL(response.url()).search,
        method: request.method(),
        status: response.status(),
        startMs: startedAt.get(response.url()) ? startedAt.get(response.url())! - navStart : 0,
        durationMs: 0,
        transferSize: 0,
        encodedBodySize: body.length,
        decodedBodySize: body.length,
      })
    } catch { /* body no disponible */ }
  })

  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  let navStart = Date.now()

  const nav = page.goto('/admin')
  await page.waitForLoadState('domcontentloaded')
  navStart = await page.evaluate(() => performance.timeOrigin).catch(() => navStart)
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {})
  await nav
  await page.waitForTimeout(3500)

  const result = await page.evaluate(() => {
    const perf = (window as unknown as { __ccPerf: Record<string, number | string> }).__ccPerf
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const sum = (test: (entry: PerformanceResourceTiming) => boolean, key: 'transferSize' | 'encodedBodySize' | 'decodedBodySize') =>
      resources.filter(test).reduce((total, entry) => total + (entry[key] || 0), 0)
    const scripts = resources
      .filter((entry) => entry.initiatorType === 'script' || entry.name.endsWith('.js') || entry.name.endsWith('.mjs'))
      .map((entry) => ({
        file: entry.name.split('/').pop(),
        transfer: entry.transferSize,
        encoded: entry.encodedBodySize,
        decoded: entry.decodedBodySize,
        duration: Math.round(entry.duration),
        start: Math.round(entry.startTime),
      }))
      .sort((a, b) => b.encoded - a.encoded)
    const css = resources.filter((entry) => entry.initiatorType === 'link' || entry.name.endsWith('.css'))
    const images = resources.filter((entry) => entry.initiatorType === 'img' || /\.(png|webp|avif|jpg|jpeg|svg)$/.test(entry.name))
    const imageList = images
      .map((entry) => ({
        file: entry.name.split('/').pop(),
        encoded: entry.encodedBodySize,
        decoded: entry.decodedBodySize,
        start: Math.round(entry.startTime),
      }))
      .sort((a, b) => b.encoded - a.encoded)
    return {
      perf,
      nodeCount: document.getElementsByTagName('*').length,
      scripts,
      images: imageList,
      jsEncoded: sum((entry) => entry.initiatorType === 'script' || entry.name.endsWith('.js') || entry.name.endsWith('.mjs'), 'encodedBodySize'),
      jsTransfer: sum((entry) => entry.initiatorType === 'script' || entry.name.endsWith('.js') || entry.name.endsWith('.mjs'), 'transferSize'),
      cssEncoded: sum((entry) => css.includes(entry), 'encodedBodySize'),
      imageEncoded: sum((entry) => images.includes(entry), 'encodedBodySize'),
      resourceCount: resources.length,
      memory: (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0,
      nav: (() => {
        const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
        return entry ? {
          ttfb: Math.round(entry.responseStart),
          domContentLoaded: Math.round(entry.domContentLoadedEventEnd),
          load: Math.round(entry.loadEventEnd),
          transferSize: entry.transferSize,
        } : null
      })(),
    }
  })

  const metrics = await cdp.send('Performance.getMetrics').catch(() => null)
  const cdpMetrics = metrics
    ? Object.fromEntries(metrics.metrics.filter((metric) => [
      'TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration',
      'JSHeapUsedSize', 'JSHeapTotalSize', 'DomContentLoaded', 'FirstMeaningfulPaint',
    ].includes(metric.name)).map((metric) => [metric.name, metric.value]))
    : {}

  const initialWs = Date.now()
  const initialApi = apiRequests.filter((request) => request.method === 'GET')
  const payload = {
    label: LABEL,
    viewport: VIEWPORT,
    collectedAt: new Date().toISOString(),
    initialGetCount: initialApi.length,
    apiRequests,
    ...result,
    cdpMetrics,
    elapsedMs: initialWs - navStart,
  }
  writeFileSync(`${OUT}/${LABEL}.json`, JSON.stringify(payload, null, 2))
  console.log('PERF_RESULT', JSON.stringify({
    label: LABEL,
    initialGetCount: payload.initialGetCount,
    jsEncoded: payload.jsEncoded,
    jsTransfer: payload.jsTransfer,
    cssEncoded: payload.cssEncoded,
    imageEncoded: payload.imageEncoded,
    fcp: payload.perf.fcp,
    lcp: payload.perf.lcp,
    cls: payload.perf.cls,
    longTaskMs: payload.perf.longTaskMs,
    nodeCount: payload.nodeCount,
    api: payload.apiRequests.map((request) => request.path),
    scripts: payload.scripts.slice(0, 12),
    cdpMetrics,
  }))
  await context.close()
})

test(`perf warm cache ${LABEL}`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORT })
  const page = await context.newPage()
  await page.addInitScript(() => {
    performance.clearResourceTimings()
    try {
      new PerformanceObserver((list) => {
        const last = list.getEntries().at(-1)
        if (last) (window as unknown as { __lcp: number }).__lcp = last.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    } catch { /* unsupported */ }
  })
  const session = await seedSession(page, { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
  await mockApi(page, { company: session.company, user: session.user })

  await page.goto('/admin')
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 30000 })
  await page.waitForTimeout(1500)

  const apiCalls: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/') && request.method() === 'GET') apiCalls.push(new URL(request.url()).pathname)
  })

  await page.reload()
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 30000 })
  await page.waitForTimeout(1200)

  const result = await page.evaluate(() => {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const scripts = resources.filter((entry) => entry.initiatorType === 'script' || entry.name.endsWith('.js') || entry.name.endsWith('.mjs'))
    const images = resources.filter((entry) => entry.initiatorType === 'img' || /\.(png|webp|avif|jpg|jpeg|svg)$/.test(entry.name))
    const sum = (items: PerformanceResourceTiming[], key: 'transferSize' | 'encodedBodySize') =>
      items.reduce((total, entry) => total + (entry[key] || 0), 0)
    const lcp = performance.getEntriesByType('largest-contentful-paint').at(-1)
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    return {
      jsEncoded: sum(scripts, 'encodedBodySize'),
      jsTransfer: sum(scripts, 'transferSize'),
      imageEncoded: sum(images, 'encodedBodySize'),
      scripts: scripts
        .map((entry) => ({
          file: entry.name.split('/').pop(),
          encoded: entry.encodedBodySize,
          transfer: entry.transferSize,
          start: Math.round(entry.startTime),
        }))
        .sort((a, b) => b.encoded - a.encoded)
        .slice(0, 20),
      lcp: (window as unknown as { __lcp?: number }).__lcp ?? lcp?.startTime ?? 0,
      ttfb: nav?.responseStart ?? 0,
      domContentLoaded: nav?.domContentLoadedEventEnd ?? 0,
      load: nav?.loadEventEnd ?? 0,
      swControlled: !!navigator.serviceWorker?.controller,
      resourceCount: resources.length,
    }
  })

  const payload = { label: `${LABEL}-warm`, viewport: VIEWPORT, apiGetCount: apiCalls.length, apiCalls, ...result }
  writeFileSync(`${OUT}/${LABEL}-warm.json`, JSON.stringify(payload, null, 2))
  console.log('PERF_WARM', JSON.stringify(payload))
  await context.close()
})
