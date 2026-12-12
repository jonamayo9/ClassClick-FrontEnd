import { expect, test } from '@playwright/test'

/**
 * Validación real contra una API local con base descartable.
 * Se ejecuta solo con CLICKY_REAL_API=1 para no romper CI sin backend.
 */
test.describe('Clicky SuperAdmin con API real', () => {
  test.skip(process.env.CLICKY_REAL_API !== '1', 'Requiere API local y base descartable')

  test('configura presupuesto por institución y lo persiste', async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('Usuario, DNI o email').fill(process.env.CLICKY_ADMIN_EMAIL ?? 'admin@classclick.com')
    await page.locator('input[type="password"]').fill(process.env.CLICKY_ADMIN_PASSWORD ?? '123456')
    await page.getByRole('button', { name: /Ingresar/ }).click()
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 })

    const accept = page.getByRole('button', { name: 'Aceptar y continuar' })
    await accept.waitFor({ state: 'visible', timeout: 20_000 }).catch(() => undefined)
    if (await accept.isVisible().catch(() => false)) {
      await page.getByRole('checkbox', { name: /Acepto la Política de Privacidad/ }).check()
      await page.getByRole('checkbox', { name: /Acepto los Términos y Condiciones/ }).check()
      await accept.click()
      await page.waitForURL((url) => !url.pathname.includes('legal'), { timeout: 30_000 })
    }

    await page.goto('/superadmin/assistant')
    await page.getByRole('button', { name: 'Instituciones' }).click()

    const row = page.locator('tr', { hasText: 'ClassClick Demo' })
    await expect(row).toBeVisible({ timeout: 15_000 })
    await row.getByRole('button', { name: 'Editar' }).click()

    await expect(page.getByText('Configuración de Clicky por institución')).toBeVisible()
    const budget = page.getByLabel('Presupuesto mensual (vacío = global)')
    await budget.fill('25')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Configuración de la institución guardada.')).toBeVisible()

    await page.reload()
    await page.getByRole('button', { name: 'Instituciones' }).click()
    const persisted = page.locator('tr', { hasText: 'ClassClick Demo' })
    await expect(persisted).toContainText('$ 25', { timeout: 15_000 })

    await page.screenshot({
      path: '../ClassClick-Backend/test-results/2026-12-11-clicky-browser/superadmin-instituciones.png',
      fullPage: true,
    })
  })
})
