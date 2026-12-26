import { expect, test as base } from '@playwright/test'

export { expect }

export const test = base.extend({
  page: async ({ page, context, baseURL }, use, info) => {
    const failures = []
    page.on('pageerror', error => failures.push(`${error.message}\n${error.stack ?? ''}`))
    await context.route(/^https?:/, route => {
      const url = new URL(route.request().url())
      if (url.origin !== baseURL || (info.project.metadata.target === 'firebase' && url.pathname.startsWith('/api/'))) {
        failures.push(`Unexpected request: ${url.origin}${url.pathname}`)
        return route.abort()
      }
      return route.continue()
    })
    await use(page)
    expect(failures, 'Uncaught errors or unexpected network access').toEqual([])
  },
})

export const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' })
export const controls = page => page.getByRole('region', { name: 'Security controls' })
export const progress = page => page.getByRole('region', { name: 'Review progress' })
export const portfolio = page => page.getByRole('region', { name: 'Asset portfolio' })
export const start = page => page.getByRole('region', { name: 'Start a review' })

export async function press(locator) {
  if (test.info().project.use.hasTouch) await locator.tap()
  else await locator.click()
}

export async function openTool(page, name) {
  const label = name === 'Portfolio' ? 'Overview' : name
  if (await page.evaluate(() => matchMedia('(max-width: 900px)').matches)) {
    await press(button(page, 'Menu'))
  }
  await press(button(page.getByRole('navigation', { name: 'Workspace' }), label))
}

export async function fitsScreen(page) {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement
    const modal = document.querySelector('dialog[open]')
    return Math.max(root.scrollWidth - root.clientWidth, modal ? modal.scrollWidth - modal.clientWidth : 0)
  }), { message: 'Unexpected horizontal scrolling' }).toBeLessThanOrEqual(1)
}

export async function noDemo(page) {
  await expect(page.locator('body')).not.toContainText(/\bdemo\b|fictional|northstar|sample (data|report)/i, { useInnerText: true })
  await expect(page.locator('a[href$="#/demo"]:visible')).toHaveCount(0)
}

export async function createAssessment(page, company, type, site) {
  await press(button(page, 'New assessment'))
  const dialog = page.getByRole('dialog', { name: 'New assessment' })
  await press(dialog.getByText(type, { exact: true }))
  await expect(dialog.getByRole('radio', { name: type })).toBeChecked()
  await dialog.getByLabel('Company name').fill(company)
  await dialog.locator('input[name=site]').fill(site)
  await dialog.getByRole('checkbox').check()
  await fitsScreen(page)
  await press(button(dialog, 'Create assessment'))
  await expect(page.getByRole('heading', { name: company, exact: true })).toBeVisible()
}

export async function decide(page, title, status, note) {
  await press(button(controls(page), title))
  const dialog = page.getByRole('dialog', { name: title })
  await dialog.getByRole('radio', { name: status }).check()
  await dialog.getByRole('textbox').fill(note)
  await press(button(dialog, 'Save review'))
  await expect(dialog).toBeHidden()
  await expect(button(controls(page), title)).toContainText(status)
}
