import {
  test, expect, button, portfolio, start, progress, press, openTool, fitsScreen, noDemo, createAssessment, decide,
} from './workspace.js'

test('both home URLs and workspace routes open a real, empty portfolio', async ({ page, isMobile, browserName }, info) => {
  expect(info.project.name).toContain(`${browserName}-${isMobile ? 'phone' : 'desktop'}`)
  for (const url of ['/', '/#/', '/#/workspace', '/#/local']) {
    await page.goto(url)
    await expect(start(page)).toContainText('Start your first assessment')
    await expect(start(page).getByRole('button')).toHaveCount(4)
    await noDemo(page)
    await fitsScreen(page)
    if (isMobile) {
      expect(await page.evaluate(() => innerWidth)).toBeLessThanOrEqual(430)
      // WebKit can report zero maxTouchPoints even while delivering real touch events.
      await page.evaluate(() => {
        window.tapped = false
        window.addEventListener('touchstart', event => { window.tapped = event.isTrusted }, { once: true })
      })
    }
    await press(button(page, 'New assessment'))
    if (isMobile) expect(await page.evaluate(() => window.tapped)).toBe(true)
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('radio')).toHaveCount(4)
    await press(button(dialog, 'Cancel'))
  }
  await openTool(page, 'Methodology')
  await expect(page.getByRole('dialog')).toContainText('Unreviewed')
  await noDemo(page)
})

test('demo edits, sample report, reset and exit never change the guest portfolio', async ({ page }) => {
  await page.goto('/#/local')
  await createAssessment(page, 'Guest records', 'Website', 'guest.example')
  await page.goto('/#/demo')
  await expect(page.getByRole('heading', { name: 'Northstar Commerce' })).toBeVisible()
  await expect(progress(page)).toContainText('9 of 12 controls reviewed')
  await fitsScreen(page)
  await decide(page, /Backup & recovery/, 'Supported', 'Temporary sample edit')
  await expect(progress(page)).toContainText('10 of 12 controls reviewed')
  await press(button(page, 'View sample report'))
  const report = page.getByRole('article')
  await expect(report).toContainText('Sample data')
  await expect(report).toContainText('Temporary sample edit')
  await press(button(page, 'Back to review'))
  await press(button(page, 'Reset'))
  await expect(progress(page)).toContainText('9 of 12 controls reviewed')
  await press(page.getByRole('link', { name: 'Exit demo' }))
  await expect(page).toHaveURL(/#\/$/)
  await expect(portfolio(page)).toContainText('Guest records')
  await noDemo(page)
  await press(button(portfolio(page), /Guest records/))
  await expect(progress(page)).toContainText('0 of 12 controls reviewed')
  await press(button(page, 'View report'))
  await expect(report).toContainText('Guest records')
  await expect(report).not.toContainText('Temporary sample edit')
})

test('install instructions, offline shell reload and offline changes survive reconnection', async ({ page, context }) => {
  await page.goto('/#/local')
  await openTool(page, 'Install app')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Android')
  await expect(dialog).toContainText('iPhone')
  await expect(dialog.getByRole('status')).toContainText('Offline shell ready')
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe('activated')
  await press(button(dialog, 'Close'))
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('main')).toContainText(/you are offline/i)
  await createAssessment(page, 'Offline records', 'Hardware', 'Mobile devices')
  await decide(page, /Physical custody/, 'Supported', 'Offline review')
  await context.setOffline(false)
  await page.reload()
  await expect(progress(page)).toContainText('1 of 8 controls reviewed')
  await press(button(page, 'View report'))
  await expect(page.getByRole('article')).toContainText('Offline review')
})

test('portable HTML opens directly in guest mode without install or account access', async ({ page }) => {
  await page.goto('/hackerproof.html')
  await expect(start(page)).toContainText('Start your first assessment')
  await noDemo(page)
  await expect(button(page, 'Sign in')).toHaveCount(0)
  await openTool(page, 'Install app')
  await expect(page.getByRole('dialog')).toContainText('not installable')
  await expect(page.locator('link[rel=manifest]')).toHaveCount(0)
})

test('both video guides play inline, pause and close with a transcript', async ({ page }) => {
  await page.goto('/')
  for (const [title, transcript] of [
    ['Create an assessment', 'Choose the asset type'],
    ['Review evidence', 'Open a control'],
  ]) {
    await press(button(page, `Play ${title}`))
    const dialog = page.getByRole('dialog', { name: title })
    const video = dialog.locator('video')
    await expect(video).toBeVisible()
    await expect(dialog).toContainText(transcript)
    await expect(video).toHaveJSProperty('controls', true)
    await expect(video).toHaveJSProperty('playsInline', true)
    await fitsScreen(page)
    // Native media controls live in a browser-specific shadow tree. Drive the actual decoder.
    await video.evaluate(player => player.play())
    await expect.poll(() => video.evaluate(player => player.currentTime)).toBeGreaterThan(0.25)
    const metadata = await video.evaluate(player => {
      player.pause()
      return { duration: player.duration, width: player.videoWidth, paused: player.paused }
    })
    expect(metadata.width).toBeGreaterThan(0)
    expect(metadata.duration).toBeCloseTo(16, 0)
    expect(metadata.paused).toBe(true)
    await expect(dialog.getByRole('alert')).toHaveCount(0)
    await press(button(dialog, 'Close'))
    await expect(page.locator('video')).toHaveCount(0)
  }
})

test('workspace views survive reload and browser back', async ({ page }) => {
  await page.goto('/#/local')
  await openTool(page, 'Settings')
  await expect(page).toHaveURL(/view=settings$/)
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await openTool(page, 'Action center')
  await expect(page.getByRole('heading', { name: 'Action center' })).toBeVisible()
  await expect(page).toHaveURL(/view=actions$/)
  await page.goBack()
  await expect(page).toHaveURL(/view=settings$/)
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await fitsScreen(page)
})
