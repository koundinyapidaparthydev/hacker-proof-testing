import { test, expect, start, press, noDemo, fitsScreen } from './workspace.js'

test('guest hosting explains unavailable sign-in and verification without calling the API', async ({ page }) => {
  for (const url of ['/#/sign-in', '/?verify=test-record']) {
    await page.goto(url)
    await expect(page.getByRole('heading')).toContainText(/unavailable/i)
    await expect(page.locator('form')).toHaveCount(0)
    await noDemo(page)
    await fitsScreen(page)
    await press(page.getByRole('link', { name: /Return to HackerProof/i }))
    await expect(page.getByRole('link',{name:'Try the demo'})).toBeVisible()
  }
})
