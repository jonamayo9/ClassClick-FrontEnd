import { expect, test } from '@playwright/test'
import { mockApi } from './support/mock-api'
import { buildSession, type SessionOptions } from './support/session'

const cases: Array<{ name: string; path: string; options?: SessionOptions }> = [
  { name: 'login', path: '/login' },
  { name: 'landing pública', path: '/' },
  { name: 'dashboard Deportiva', path: '/admin', options: { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' } },
  { name: 'dashboard Educativa', path: '/educativa/educativa-e2e', options: { role: 'admin', vertical: 'Educativa', slug: 'educativa-e2e' } },
  { name: 'socios Fitness', path: '/fitness/fitness-e2e/members', options: { role: 'admin', vertical: 'Fitness', slug: 'fitness-e2e' } },
  { name: 'socios Natatorios', path: '/natatorios/natatorios-e2e/members', options: { role: 'admin', vertical: 'Natatorios', slug: 'natatorios-e2e' } },
  { name: 'modal alta de socio', path: '/natatorios/natatorios-e2e/members?new=1', options: { role: 'admin', vertical: 'Natatorios', slug: 'natatorios-e2e' } },
]

for (const item of cases) {
  test(`etiquetas, nombres accesibles y duplicados — ${item.name}`, async ({ page }) => {
    const session = buildSession(item.options ?? { role: 'admin', vertical: 'Deportiva', slug: 'deportiva-e2e' })
    if (item.options) {
      await page.addInitScript((data) => {
        localStorage.setItem('classclick_browser_session_id', 'e2e-session')
        sessionStorage.setItem('classclick_tab_session_id', 'e2e-session')
        localStorage.setItem('classclick_token', data.storage.token)
        localStorage.setItem('classclick_refresh_token', data.storage.refreshToken)
        localStorage.setItem('classclick_user', JSON.stringify(data.user))
        localStorage.setItem('classclick_companies', JSON.stringify([data.company]))
        localStorage.setItem('classclick_active_company_slug', data.storage.slug)
        localStorage.setItem('classclick_active_role', data.storage.role)
        localStorage.setItem('classclick_active_context', JSON.stringify({ companySlug: data.storage.slug, role: data.storage.role, mode: 'direct' }))
      }, session)
    } else {
      await page.addInitScript(() => localStorage.clear())
    }
    await mockApi(page, { company: session.company, user: session.user })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(item.path)
    await page.waitForTimeout(1500)

    const report = await page.evaluate(() => {
      const visible = (el: Element) => (el as HTMLElement).offsetParent !== null
      const nameOf = (el: Element) => {
        const aria = el.getAttribute('aria-label')?.trim()
        if (aria) return aria
        const labelledby = el.getAttribute('aria-labelledby')
        if (labelledby) {
          return labelledby.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()
        }
        const title = el.getAttribute('title')?.trim()
        if (title) return title
        return (el.textContent ?? '').replace(/\s+/g, ' ').trim()
      }
      const buttons = Array.from(document.querySelectorAll('button,[role="button"]'))
        .filter(visible)
        .filter((el) => !nameOf(el))
        .map((el) => el.outerHTML.slice(0, 160))
      const links = Array.from(document.querySelectorAll('a[href]'))
        .filter(visible)
        .filter((el) => !nameOf(el))
        .map((el) => el.outerHTML.slice(0, 160))
      const images = Array.from(document.querySelectorAll('img'))
        .filter(visible)
        .filter((el) => !el.hasAttribute('alt'))
        .map((el) => el.outerHTML.slice(0, 160))
      const inputs = Array.from(document.querySelectorAll('input,select,textarea'))
        .filter(visible)
        .filter((el) => {
          if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false
          if (el.getAttribute('placeholder') || el.getAttribute('title')) return false
          if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false
          if (el.closest('label')) return false
          return true
        })
        .map((el) => el.outerHTML.slice(0, 160))
      const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id)
      const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index)
      return {
        buttons: [...new Set(buttons)],
        links: [...new Set(links)],
        images: [...new Set(images)],
        inputs: [...new Set(inputs)],
        duplicateIds: [...new Set(duplicateIds)],
      }
    })

    expect(report.buttons, 'botones sin nombre accesible').toEqual([])
    expect(report.links, 'enlaces sin nombre accesible').toEqual([])
    expect(report.images, 'imágenes sin atributo alt').toEqual([])
    expect(report.inputs, 'campos sin etiqueta, placeholder o aria-label').toEqual([])
    expect(report.duplicateIds, 'ids duplicados en la página').toEqual([])
  })
}
