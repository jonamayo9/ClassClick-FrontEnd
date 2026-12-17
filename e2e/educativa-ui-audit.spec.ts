import { test, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { mockApi, collectErrors } from './support/mock-api'
import { seedSession, type SessionOptions } from './support/session'

/**
 * Auditoría visual/funcional de Educativa Web/PWA.
 * Recorre todas las rutas reales con mock API fiel (estructuras seguras),
 * mide overflow, errores de consola/página, contraste y genera capturas.
 * Evidencia en test-results/20261217-homologacion-educativa/<label>/.
 */

const LABEL = process.env.AUDIT_LABEL || 'before'
const OUT = path.resolve('test-results/20261217-homologacion-educativa', LABEL)
const SLUG = 'educativa-e2e'
const API_MOCK: SessionOptions = { role: 'admin', vertical: 'Educativa', slug: SLUG }

type RouteDef = { path: string; name: string; shot?: boolean; modal?: boolean }

const ADMIN_ROUTES: RouteDef[] = [
  { path: `/educativa/${SLUG}`, name: 'dashboard', shot: true },
  { path: `/educativa/${SLUG}/alumnos`, name: 'alumnos', shot: true },
  { path: `/educativa/${SLUG}/alumnos/st-1/expediente`, name: 'expediente' },
  { path: `/educativa/${SLUG}/alumnos/st-1/trayectoria`, name: 'trayectoria-admin' },
  { path: `/educativa/${SLUG}/familias`, name: 'familias' },
  { path: `/educativa/${SLUG}/invitaciones`, name: 'invitaciones' },
  { path: `/educativa/${SLUG}/records`, name: 'records' },
  { path: `/educativa/${SLUG}/formaciones`, name: 'formaciones', shot: true },
  { path: `/educativa/${SLUG}/commissions`, name: 'commissions', shot: true },
  { path: `/educativa/${SLUG}/commissions/c1/academico`, name: 'commission-academico' },
  { path: `/educativa/${SLUG}/commissions/c1/classes`, name: 'commission-classes' },
  { path: `/educativa/${SLUG}/commissions/c1/enrollments`, name: 'commission-enrollments' },
  { path: `/educativa/${SLUG}/commissions/c1/enrollments/e1`, name: 'enrollment-detail' },
  { path: `/educativa/${SLUG}/academic`, name: 'academic' },
  { path: `/educativa/${SLUG}/academic/exceptions`, name: 'academic-exceptions' },
  { path: `/educativa/${SLUG}/asistencias`, name: 'asistencias', shot: true },
  { path: `/educativa/${SLUG}/docentes`, name: 'docentes' },
  { path: `/educativa/${SLUG}/classes`, name: 'classes' },
  { path: `/educativa/${SLUG}/justificaciones`, name: 'justificaciones' },
  { path: `/educativa/${SLUG}/aula`, name: 'aula', shot: true },
  { path: `/educativa/${SLUG}/convivencia`, name: 'convivencia' },
  { path: `/educativa/${SLUG}/requisitos-documentales`, name: 'requisitos' },
  { path: `/educativa/${SLUG}/boletines`, name: 'boletines' },
  { path: `/educativa/${SLUG}/promociones-academicas`, name: 'promociones-academicas' },
  { path: `/educativa/${SLUG}/reinscripciones`, name: 'reinscripciones' },
  { path: `/educativa/${SLUG}/certificaciones`, name: 'certificaciones' },
  { path: `/educativa/${SLUG}/graduados`, name: 'graduados' },
  { path: `/educativa/${SLUG}/promociones`, name: 'promociones' },
  { path: `/educativa/${SLUG}/pagos`, name: 'pagos', shot: true },
  { path: `/educativa/${SLUG}/finanzas`, name: 'finanzas', shot: true },
  { path: `/educativa/${SLUG}/comprobantes`, name: 'comprobantes' },
  { path: `/educativa/${SLUG}/recordatorios`, name: 'recordatorios' },
  { path: `/educativa/${SLUG}/config-pagos`, name: 'config-pagos' },
  { path: `/educativa/${SLUG}/config-cuotas`, name: 'config-cuotas', shot: true },
  { path: `/educativa/${SLUG}/config-finanzas`, name: 'config-finanzas' },
  { path: `/educativa/${SLUG}/config-video`, name: 'config-video' },
  { path: `/educativa/${SLUG}/config-video`, name: 'config-video' },
  { path: `/educativa/${SLUG}/videollamadas`, name: 'videollamadas' },
  { path: `/educativa/${SLUG}/comunicaciones`, name: 'comunicaciones', shot: true },
  { path: `/educativa/${SLUG}/mensajes`, name: 'mensajes' },
  { path: `/educativa/${SLUG}/gestion`, name: 'gestion' },
  { path: `/educativa/${SLUG}/biblioteca`, name: 'biblioteca' },
  { path: `/educativa/${SLUG}/tareas`, name: 'tareas' },
  { path: `/educativa/${SLUG}/eventos`, name: 'eventos' },
  { path: `/educativa/${SLUG}/calendario`, name: 'calendario' },
  { path: `/educativa/${SLUG}/formularios`, name: 'formularios' },
  { path: `/educativa/${SLUG}/permissions`, name: 'permissions', shot: true },
  { path: `/educativa/${SLUG}/sites`, name: 'sites' },
  { path: `/educativa/${SLUG}/staff`, name: 'staff' },
  { path: `/educativa/${SLUG}/institution-settings`, name: 'institution-settings' },
  { path: `/educativa/${SLUG}/audit`, name: 'audit' },
  { path: `/educativa/${SLUG}/company`, name: 'company' },
  { path: `/educativa/${SLUG}/public-page`, name: 'public-page' },
  { path: `/educativa/${SLUG}/billing`, name: 'billing' },
  { path: `/educativa/${SLUG}/announcements`, name: 'announcements' },
  { path: `/educativa/${SLUG}/clothing`, name: 'clothing' },
  { path: `/educativa/${SLUG}/clothing/categories`, name: 'clothing-categories' },
  { path: `/educativa/${SLUG}/clothing/products`, name: 'clothing-products' },
  { path: `/educativa/${SLUG}/clothing/stock`, name: 'clothing-stock' },
  { path: `/educativa/${SLUG}/clothing/orders`, name: 'clothing-orders' },
  { path: `/educativa/${SLUG}/clothing/payment-proofs`, name: 'clothing-proofs' },
  { path: `/educativa/${SLUG}/clothing/cancellations`, name: 'clothing-cancellations' },
  { path: `/educativa/${SLUG}/clothing/delivery-zones`, name: 'clothing-zones' },
  { path: `/educativa/${SLUG}/clothing/settings`, name: 'clothing-settings' },
  { path: `/educativa/${SLUG}/access`, name: 'access' },
  { path: `/educativa/${SLUG}/profile`, name: 'profile' },
]

const STUDENT_ROUTES: RouteDef[] = [
  { path: '/estudiante', name: 'est-home', shot: true },
  { path: '/estudiante/formaciones', name: 'est-formaciones' },
  { path: '/estudiante/formaciones/e1', name: 'est-formacion-detalle' },
  { path: '/estudiante/academico', name: 'est-academico', shot: true },
  { path: '/estudiante/justificaciones', name: 'est-justificaciones' },
  { path: '/estudiante/aula', name: 'est-aula' },
  { path: '/estudiante/video', name: 'est-video' },
  { path: '/estudiante/mensajes', name: 'est-mensajes' },
  { path: '/estudiante/documentos', name: 'est-documentos' },
  { path: '/estudiante/formularios', name: 'est-formularios' },
  { path: '/estudiante/biblioteca', name: 'est-biblioteca' },
  { path: '/estudiante/tareas', name: 'est-tareas' },
  { path: '/estudiante/calendario', name: 'est-calendario' },
  { path: '/estudiante/trayectoria', name: 'est-trayectoria' },
  { path: '/estudiante/pagos', name: 'est-pagos', shot: true },
  { path: '/estudiante/certificaciones', name: 'est-certificaciones' },
  { path: '/estudiante/perfil', name: 'est-perfil' },
  { path: '/estudiante/acceso', name: 'est-acceso' },
  { path: '/estudiante/tienda', name: 'est-tienda' },
  { path: '/estudiante/tienda/pedidos', name: 'est-tienda-pedidos' },
]

const FAMILY_ROUTES: RouteDef[] = [
  { path: `/familia/${SLUG}`, name: 'fam-home', shot: true },
  { path: `/familia/${SLUG}/alumno/st-1`, name: 'fam-child' },
  { path: `/familia/${SLUG}/alumno/st-1/justificaciones`, name: 'fam-justificaciones' },
  { path: `/familia/${SLUG}/alumno/st-1/aula`, name: 'fam-aula' },
  { path: `/familia/${SLUG}/alumno/st-1/convivencia`, name: 'fam-convivencia' },
  { path: `/familia/${SLUG}/alumno/st-1/calendario`, name: 'fam-calendario' },
  { path: `/familia/${SLUG}/alumno/st-1/trayectoria`, name: 'fam-trayectoria' },
  { path: `/familia/${SLUG}/pagos`, name: 'fam-pagos', shot: true },
  { path: `/familia/${SLUG}/documentos`, name: 'fam-documentos' },
  { path: `/familia/${SLUG}/tramites`, name: 'fam-tramites' },
  { path: `/familia/${SLUG}/autorizaciones`, name: 'fam-autorizaciones' },
  { path: `/familia/${SLUG}/mensajes`, name: 'fam-mensajes' },
]

const DOCENTE_ROUTES: RouteDef[] = [
  { path: '/docente', name: 'doc-home', shot: true },
  { path: '/docente/comisiones', name: 'doc-comisiones' },
  { path: '/docente/horarios', name: 'doc-horarios' },
  { path: '/docente/planificacion', name: 'doc-planificacion' },
  { path: '/docente/notas', name: 'doc-notas' },
  { path: '/docente/examenes', name: 'doc-examenes' },
  { path: '/docente/disponibilidad', name: 'doc-disponibilidad' },
  { path: '/docente/asistencia', name: 'doc-asistencia' },
  { path: '/docente/mensajes', name: 'doc-mensajes' },
  { path: '/docente/biblioteca', name: 'doc-biblioteca' },
  { path: '/docente/video', name: 'doc-video' },
  { path: '/docente/tareas', name: 'doc-tareas' },
  { path: '/docente/calendario', name: 'doc-calendario' },
]

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
  { name: '360x800', width: 360, height: 800 },
]

interface RouteResult {
  role: string
  name: string
  path: string
  finalPath: string
  overflow: number
  consoleErrors: string[]
  pageErrors: string[]
  httpErrors: string[]
  h1: string
  mainWidth: number
  viewportWidth: number
  contentWidth: number
  emojiText: string[]
  contrastFailures: number
  contrastSamples: string[]
}

async function applyTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    try { localStorage.setItem('themePreference', t) } catch { /* */ }
  }, theme)
}

/** Escanea contraste de texto visible (WCAG AA aproximado, sin gradientes/imágenes). */
async function scanContrast(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    function parseColor(c: string): [number, number, number, number] | null {
      if (!c) return null
      const m = c.match(/rgba?\(([^)]+)\)/)
      if (m) {
        const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number)
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
      }
      // Tailwind 4 usa oklch()/color-mix(): se resuelve el color real por canvas.
      if (!ctx) return null
      try {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = '#000000'
        ctx.fillStyle = c
        ctx.fillRect(0, 0, 1, 1)
        const d = ctx.getImageData(0, 0, 1, 1).data
        return [d[0], d[1], d[2], d[3] / 255]
      } catch {
        return null
      }
    }
    function lum(r: number, g: number, b: number) {
      const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    function ratio(a: number[], b: number[]) {
      const l1 = lum(a[0], a[1], a[2]), l2 = lum(b[0], b[1], b[2])
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }
    function bgOf(el: Element | null): [number, number, number, number] | null {
      let cur: Element | null = el
      let gradient = false
      while (cur) {
        const cs = getComputedStyle(cur)
        if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('gradient')) gradient = true
        const c = parseColor(cs.backgroundColor)
        if (c && c[3] > 0.5) return gradient ? null : c
        cur = cur.parentElement
      }
      return gradient ? null : [255, 255, 255, 1]
    }
    const fails: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let node: Node | null
    const seen = new Set<string>()
    while ((node = walker.nextNode())) {
      const text = (node.textContent || '').trim()
      if (!text || text.length < 2) continue
      const el = node.parentElement
      if (!el) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.5) continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      if (el.closest('[aria-hidden="true"]')) continue
      const fg = parseColor(cs.color)
      const bg = bgOf(el)
      if (!fg || !bg) continue
      const size = parseFloat(cs.fontSize)
      const bold = Number(cs.fontWeight) >= 700
      const large = size >= 24 || (size >= 18.66 && bold)
      const required = large ? 3 : 4.5
      const r = ratio(fg, bg)
      if (r < required) {
        const key = `${cs.color}|${bg.join(',')}|${size}`
        if (!seen.has(key)) {
          seen.add(key)
          fails.push(`${text.slice(0, 40)} :: ${cs.color} on rgb(${bg[0]},${bg[1]},${bg[2]}) = ${r.toFixed(2)} (req ${required})`)
        }
      }
    }
    return fails
  })
}

async function auditRoutes(
  page: Page,
  role: string,
  routes: RouteDef[],
  results: RouteResult[],
  screenshotMode: 'none' | 'key' | 'all',
) {
  const errors = collectErrors(page)
  const httpErrors: string[] = []
  page.on('response', (res) => {
    if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`)
  })
  for (const route of routes) {
    errors.consoleErrors.length = 0
    errors.pageErrors.length = 0
    httpErrors.length = 0
    let finalPath = route.path
    try {
      await page.goto(route.path, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(350)
      finalPath = new URL(page.url()).pathname
      const metrics = await page.evaluate(() => {
        const main = document.querySelector('main')
        const mainRect = main?.getBoundingClientRect()
        const h1 = document.querySelector('main h1')?.textContent?.trim() || document.querySelector('h1')?.textContent?.trim() || ''
        const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu
        const bodyText = document.body.innerText || ''
        const emojis = Array.from(new Set(bodyText.match(emojiRe) || [])).slice(0, 8)
        let contentWidth = 0
        if (main) {
          for (const child of Array.from(main.querySelectorAll(':scope > div > div, :scope > div > section')) as HTMLElement[]) {
            const r = child.getBoundingClientRect()
            if (r.width > contentWidth) contentWidth = r.width
          }
        }
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          h1,
          mainWidth: mainRect?.width ?? 0,
          viewportWidth: window.innerWidth,
          contentWidth,
          emojis,
        }
      })
      const contrast = await scanContrast(page)
      results.push({
        role,
        name: route.name,
        path: route.path,
        finalPath,
        overflow: metrics.overflow,
        consoleErrors: [...errors.consoleErrors],
        pageErrors: [...errors.pageErrors],
        httpErrors: [...httpErrors],
        h1: metrics.h1,
        mainWidth: Math.round(metrics.mainWidth),
        viewportWidth: metrics.viewportWidth,
        contentWidth: Math.round(metrics.contentWidth),
        emojiText: metrics.emojis,
        contrastFailures: contrast.length,
        contrastSamples: contrast.slice(0, 6),
      })
      if (screenshotMode === 'all' || (screenshotMode === 'key' && route.shot)) {
        await page.screenshot({ path: path.join(OUT, 'shots', `${role}-${route.name}.png`), fullPage: true })
      }
    } catch (e) {
      results.push({
        role, name: route.name, path: route.path, finalPath,
        overflow: -1, consoleErrors: [...errors.consoleErrors], pageErrors: [...errors.pageErrors, String(e)],
        httpErrors: [...httpErrors], h1: '', mainWidth: 0, viewportWidth: 0, contentWidth: 0, emojiText: [],
        contrastFailures: 0, contrastSamples: [],
      })
    }
  }
}

test.describe('Educativa UI audit', () => {
  test.setTimeout(600_000)

  test('inventario completo de rutas (1440x900, claro)', async ({ browser }) => {
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true })
    const results: RouteResult[] = []

    const roles: Array<{ role: string; session: SessionOptions; routes: RouteDef[] }> = [
      { role: 'admin', session: { role: 'admin', vertical: 'Educativa', slug: SLUG }, routes: ADMIN_ROUTES },
      { role: 'estudiante', session: { role: 'student', vertical: 'Educativa', slug: SLUG }, routes: STUDENT_ROUTES },
      { role: 'familia', session: { role: 'guardian', vertical: 'Educativa', slug: SLUG }, routes: FAMILY_ROUTES },
      { role: 'docente', session: { role: 'docente', vertical: 'Educativa', slug: SLUG }, routes: DOCENTE_ROUTES },
    ]

    for (const entry of roles) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
      const page = await context.newPage()
      await applyTheme(page, 'light')
      const session = await seedSession(page, entry.session)
      await mockApi(page, { company: session.company, user: session.user })
      await auditRoutes(page, entry.role, entry.routes, results, 'key')
      await context.close()
    }

    fs.writeFileSync(path.join(OUT, 'audit-routes.json'), JSON.stringify(results, null, 2))
    console.log(`[audit] rutas=${results.length} overflow=${results.filter(r => r.overflow > 2).length} console=${results.filter(r => r.consoleErrors.length + r.pageErrors.length > 0).length} emoji=${results.filter(r => r.emojiText.length > 0).length} contrast=${results.filter(r => r.contrastFailures > 0).length}`)
  })

  test('viewports y temas en pantallas clave', async ({ browser }) => {
    fs.mkdirSync(path.join(OUT, 'matrix'), { recursive: true })
    const keys: Array<{ role: string; session: SessionOptions; routes: RouteDef[] }> = [
      { role: 'admin', session: { role: 'admin', vertical: 'Educativa', slug: SLUG }, routes: ADMIN_ROUTES.filter((r) => r.shot) },
      { role: 'estudiante', session: { role: 'student', vertical: 'Educativa', slug: SLUG }, routes: STUDENT_ROUTES.filter((r) => r.shot) },
      { role: 'familia', session: { role: 'guardian', vertical: 'Educativa', slug: SLUG }, routes: FAMILY_ROUTES.filter((r) => r.shot) },
      { role: 'docente', session: { role: 'docente', vertical: 'Educativa', slug: SLUG }, routes: DOCENTE_ROUTES.filter((r) => r.shot) },
    ]
    const report: Array<{ role: string; name: string; viewport: string; theme: string; overflow: number; consoleErrors: number; contrastFailures: number }> = []
    for (const theme of ['light', 'dark'] as const) {
      for (const vp of VIEWPORTS) {
        for (const entry of keys) {
          if (entry.role !== 'admin' && vp.name !== '1440x900' && vp.name !== '390x844') continue
          const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme })
          const page = await context.newPage()
          await applyTheme(page, theme)
          const session = await seedSession(page, entry.session)
          await mockApi(page, { company: session.company, user: session.user })
          const errors = collectErrors(page)
          for (const route of entry.routes) {
            errors.consoleErrors.length = 0
            errors.pageErrors.length = 0
            await page.goto(route.path, { waitUntil: 'domcontentloaded', timeout: 30000 })
            await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {})
            await page.waitForTimeout(250)
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
            const contrast = await scanContrast(page)
            report.push({
              role: entry.role, name: route.name, viewport: vp.name, theme,
              overflow, consoleErrors: errors.consoleErrors.length + errors.pageErrors.length,
              contrastFailures: contrast.length,
            })
            if (vp.name === '1440x900' || vp.name === '390x844') {
              await page.screenshot({ path: path.join(OUT, 'matrix', `${theme}-${vp.name}-${entry.role}-${route.name}.png`), fullPage: false })
            }
          }
          await context.close()
        }
      }
    }
    fs.mkdirSync(path.join(OUT, 'matrix'), { recursive: true })
    fs.writeFileSync(path.join(OUT, 'audit-matrix.json'), JSON.stringify(report, null, 2))
    console.log(`[matrix] casos=${report.length} overflow=${report.filter(r => r.overflow > 2).length} console=${report.filter(r => r.consoleErrors > 0).length} contrast=${report.filter(r => r.contrastFailures > 0).length}`)
  })
})
