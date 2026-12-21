import {
  test, expect, button, controls, progress, portfolio, start, press, openTool, fitsScreen, noDemo, createAssessment, decide,
} from './workspace.js'

const cases = [
  {
    type: 'Website', site: 'Store.example/catalog?campaign=ignore', label: 'https://store.example',
    control: 'Multi-factor authentication', next: 'Require MFA', total: 12,
  },
  {
    type: 'Mobile app', site: 'https://play.google.com/store/apps/details?id=example.check&hl=en',
    label: 'https://play.google.com/store/apps/details?id=example.check',
    control: 'Permission requests', next: 'Ask the product owner', total: 8,
  },
  {
    type: 'Hardware', site: ' Workshop fleet ', label: 'Workshop fleet',
    control: 'Physical custody', next: 'Assign a custodian', total: 8,
  },
  {
    type: 'Firewall', site: ' Office policy ', label: 'Office policy',
    control: 'Traffic policy approval', next: 'Assign business ownership', total: 8,
  },
]

for (const { type, site, label, control, next, total } of cases) {
  test(`${type}: create, save, reload, plan, report and delete`, async ({ page }) => {
    const company = `Review ${type}`
    const note = `Awaiting ${type} documentation`
    await page.goto('/#/workspace')
    await createAssessment(page, company, type, site)
    await expect(progress(page)).toContainText(`0 of ${total} controls reviewed`)
    await expect(controls(page).getByRole('button')).toHaveCount(total)
    await noDemo(page)
    await fitsScreen(page)
    const title = new RegExp(control)
    await decide(page, title, 'Needs action', note)
    await page.reload()
    await expect(progress(page)).toContainText(`1 of ${total} controls reviewed`)
    await expect(button(controls(page), title)).toContainText('Needs action')
    await page.getByRole('searchbox').fill('unmatched search')
    await expect(controls(page)).toContainText('No matching controls')
    await page.getByRole('searchbox').clear()
    await page.getByRole('combobox', { name: 'Filter by review status' }).selectOption('action')
    await expect(controls(page).getByRole('button')).toHaveCount(1)
    await press(button(page, /Action plan\s*1$/))
    const plan = page.getByRole('region', { name: 'Action plan' })
    await expect(button(plan, title)).toContainText(next)
    await press(button(page, 'View report'))
    const article = page.getByRole('article')
    await expect(article.getByText(label, { exact: true })).toBeVisible()
    await expect(article).toContainText(note)
    await expect(article).toContainText(`${control} · Needs action`)
    await expect(article).toContainText(next)
    await expect(article).toContainText(`1 of ${total} controls reviewed`)
    await expect(button(page, /Print.*PDF/)).toBeVisible()
    await expect(page).toHaveURL(/\/report$/)
    await page.reload()
    await expect(article).toContainText(note)
    await noDemo(page)
    await fitsScreen(page)
    await press(button(page, 'Back to review'))
    await openTool(page, 'Portfolio')
    const card = button(portfolio(page), new RegExp(company))
    await expect(card).toContainText(`1 of ${total} reviewed`)
    await press(card)
    await press(button(page, 'Delete assessment'))
    await press(button(page.getByRole('dialog'), 'Delete assessment'))
    await expect(start(page)).toContainText('Start your first assessment')
    await page.reload()
    await expect(start(page)).toContainText('Start your first assessment')
  })
}

test('invalid listing and blank decision notes cannot be saved', async ({ page }) => {
  await page.goto('/#/local')
  await press(button(page, 'Mobile app'))
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Company name').fill('Phone review')
  const site = dialog.locator('input[name=site]')
  await site.fill('https://store.example/download')
  await expect(dialog.getByRole('checkbox')).not.toBeChecked()
  await press(button(dialog, 'Create assessment'))
  await expect(dialog.locator('input[type=checkbox]:invalid')).toHaveCount(1)
  await dialog.getByRole('checkbox').check()
  await press(button(dialog, 'Create assessment'))
  await expect(dialog.getByRole('alert')).toContainText('direct HTTPS listing')
  await site.fill('https://apps.apple.com/us/app/test/id123456789?mt=8')
  await press(button(dialog, 'Create assessment'))
  await expect(page.getByRole('main')).toContainText('https://apps.apple.com/app/id123456789')
  await press(button(controls(page), /Permission requests/))
  await dialog.getByRole('radio', { name: 'Supported' }).check()
  await dialog.getByRole('textbox').fill('   ')
  await press(button(dialog, 'Save review'))
  await expect(dialog.getByRole('alert')).toContainText('Add a short evidence reference')
  await press(button(dialog, 'Cancel'))
  await expect(progress(page)).toContainText('0 of 8 controls reviewed')
})

test('portfolio filters and search narrow multiple saved assessments', async ({ page }) => {
  await page.goto('/#/local')
  await createAssessment(page, 'First company', 'Hardware', 'Devices')
  await press(button(page, 'Back to portfolio'))
  await createAssessment(page, 'Second company', 'Website', 'office.example')
  await decide(page, /Multi-factor authentication/, 'Needs action', 'Review planned')
  await press(button(page, 'Back to portfolio'))
  const list = portfolio(page)
  await expect(list).toContainText('First company')
  await expect(list).toContainText('Second company')
  await press(button(list, /Needs action/))
  await expect(list).not.toContainText('First company')
  await expect(list).toContainText('Second company')
  await list.getByRole('searchbox').fill('Devices')
  await expect(list).toContainText('No matching assessments')
  await press(button(list, 'Clear filters'))
  await expect(list).toContainText('First company')
  await expect(list).toContainText('Second company')
  await list.getByRole('searchbox').fill('Office.example')
  await expect(list).not.toContainText('First company')
  await press(button(list, /Second company/))
  await expect(progress(page)).toContainText('1 of 12 controls reviewed')
})

test('import rejects mismatched JSON and preserves existing manual decisions', async ({ page }) => {
  await page.goto('/#/local')
  await createAssessment(page, 'Import review', 'Website', 'import.example')
  await decide(page, /Multi-factor authentication/, 'Supported', 'Manual decision from review 11')
  await press(button(page, 'Import evidence'))
  const dialog = page.getByRole('dialog')
  const upload = assetType => dialog.locator('input[type=file]').setInputFiles({
    name: `${assetType}.json`, mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      version: 1, assetType, asOf: '2024-02-29', controls: { mfa: false, transport: false, access: true },
    })),
  })
  await upload('hardware')
  await expect(dialog.getByRole('alert')).toContainText('template for this asset type')
  await expect(button(dialog, /^Apply/)).toBeDisabled()
  await upload('website')
  await expect(dialog).toContainText('2 to apply')
  await expect(dialog).toContainText('Skipped')
  await dialog.getByRole('checkbox').check()
  await press(button(dialog, 'Apply 2 decisions'))
  await expect(progress(page)).toContainText('3 of 12 controls reviewed')
  await page.reload()
  await press(button(page, 'View report'))
  const article = page.getByRole('article')
  await expect(article).toContainText('2 supported · 1 need action · 9 unreviewed')
  await expect(article).toContainText('Manual decision from review 11')
  await expect(article).toContainText('Encryption in transit · Needs action')
  await expect(article).toContainText('JSON attestation · false as of 2024-02-29')
  await expect(article).toContainText('Role-based access · Supported')
  await expect(article).toContainText('JSON attestation · true as of 2024-02-29')
})
