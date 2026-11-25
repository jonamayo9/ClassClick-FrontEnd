import { test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { mockApi } from './support/mock-api'
import { seedSession, type SessionOptions } from './support/session'

const OUT = 'docs/audit-screenshots'
mkdirSync(OUT, { recursive: true })

async function setup(page: import('@playwright/test').Page, options: SessionOptions) {
  const session = await seedSession(page, options)
  await mockApi(page, { company: session.company, user: session.user })
}

const admin = (vertical: SessionOptions['vertical']): SessionOptions => ({
  role: 'admin',
  vertical,
  slug: vertical === 'Deportiva' ? 'deportiva-e2e'
    : vertical === 'Educativa' ? 'educativa-e2e'
      : vertical === 'Fitness' ? 'fitness-e2e'
        : 'natatorios-e2e',
})

async function shot(page: import('@playwright/test').Page, name: string) {
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/${name}.png` })
}

test.describe('Evidencia visual de correcciones', () => {
  test('header administrativo en 320px', async ({ page }) => {
    await setup(page, admin('Deportiva'))
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/admin')
    await page.waitForTimeout(1500)
    await shot(page, '01-admin-320-header')
  })

  test('navegación inferior Educativa en 320px', async ({ page }) => {
    await setup(page, admin('Educativa'))
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/educativa/educativa-e2e')
    await page.waitForTimeout(1500)
    await shot(page, '02-educativa-320-bottom-nav')
  })

  test('tabla adaptativa Natatorios en 390px', async ({ page }) => {
    await setup(page, admin('Natatorios'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/natatorios/natatorios-e2e/members')
    await page.waitForTimeout(1500)
    await shot(page, '03-natatorios-390-cards')
  })

  test('modal de alta en 320px', async ({ page }) => {
    await setup(page, admin('Natatorios'))
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/natatorios/natatorios-e2e/members?new=1')
    await page.waitForTimeout(1200)
    await shot(page, '04-natatorios-320-modal')
  })

  test('panel de notificaciones en 320px', async ({ page }) => {
    await setup(page, admin('Deportiva'))
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/admin')
    await page.waitForTimeout(1200)
    await page.getByRole('button', { name: 'Notificaciones' }).click()
    await shot(page, '05-notificaciones-320')
  })

  test('landing pública en 390px', async ({ page }) => {
    const session = await seedSession(page, admin('Deportiva'))
    await mockApi(page, { company: session.company, user: session.user })
    await page.addInitScript(() => localStorage.clear())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForTimeout(1200)
    await shot(page, '06-landing-390')
  })

  test('dashboard Deportiva en 1920px', async ({ page }) => {
    await setup(page, admin('Deportiva'))
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/admin')
    await page.waitForTimeout(1200)
    await shot(page, '07-admin-1920')
  })
})
