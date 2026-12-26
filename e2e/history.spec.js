import {test,expect,button,press,fitsScreen,createAssessment,decide} from './workspace.js'

const homepage = 'https://shop.example/'
const html = '<title>Shop</title><main><h1>Private heading</h1><a href="/checkout">Checkout</a><a href="/ignore">Other</a></main>'
const saved = page=>page.getByLabel('Saved reports')
async function baseline(page) {
  await page.goto('/website.html')
  await page.locator('#site').fill(homepage)
  await page.getByRole('checkbox').check()
  await press(button(page,'Find pages'))
  await page.locator('.option').first().click()
  await press(button(page,'Rate 2 pages'))
  await press(button(page,'Save assessment'))
  await expect(saved(page)).toBeVisible()
}

test('saved sample release shows regressions, fixes, original report and deletion',async({page})=>{
  await page.goto('/website.html')
  await press(button(page,'Try a sample store'))
  await page.locator('.option').first().click()
  await press(button(page,'Rate 2 pages'))
  await press(button(page,'Save assessment'))
  await press(button(page,'Simulate next release'))
  await expect(page.locator('.comparison')).toContainText('1 regression · 1 fixed')
  await expect(page.locator('.comparison')).toContainText('Form labels')
  await expect(page.locator('.comparison')).toContainText('Search description')
  await fitsScreen(page)
  await page.reload()
  await press(page.locator('.saved-site'))
  await saved(page).selectOption('1')
  await expect(page.locator('.timestamp')).toContainText('Historical report')
  await expect(page.locator('.comparison')).toContainText('Baseline')
  await expect(page.locator('.results input')).toHaveCount(0)
  page.once('dialog',d=>d.accept())
  await press(button(page,'Delete history'))
  await expect(page.locator('#site')).toBeVisible()
  await expect(page.locator('.saved-site')).toHaveCount(0)
  expect(await page.evaluate(()=>localStorage.length)).toBe(0)
})

test('manual recheck fetches fresh approved pages, preserves prior report and handles failure',async({page})=>{
  const requests=[]
  let failed=false
  await page.route('https://shop.example/**',route=>{
    requests.push(route.request().url())
    if (failed) return route.abort()
    return route.fulfill({contentType:'text/html',headers:{'Access-Control-Allow-Origin':'*'},
      body:requests.length>2?html.replace('<title>Shop</title>',''):html})
  })
  await baseline(page)
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toMatch(/Private heading|ignore/)
  await press(button(page,'Run again'))
  await expect(page.locator('.comparison')).toContainText('2 regressions')
  failed=true
  await press(button(page,'Run again'))
  await expect(page.locator('.comparison')).toContainText('Unreadable')
  await expect(page.locator('.score')).toHaveText('—')
  await expect(page.locator('body')).not.toContainText('NaN')
  await saved(page).selectOption('2')
  await expect(page.locator('.score')).toHaveText('60/100')
  expect(requests).toEqual(Array(3).fill([homepage,homepage+'checkout']).flat())
  await fitsScreen(page)
})

test('hourly repeat runs once after an overdue interval, persists and stops',async({page})=>{
  const requests=[]
  await page.clock.install()
  await page.route('https://shop.example/**',route=>{
    requests.push(route.request().url())
    return route.fulfill({contentType:'text/html',headers:{'Access-Control-Allow-Origin':'*'},body:html})
  })
  await baseline(page)
  await page.getByLabel('Repeat checks').selectOption('Hourly')
  await page.clock.fastForward('01:00:02')
  await expect(page.locator('.timestamp')).toContainText('Scheduled')
  await expect(saved(page).locator('option')).toHaveCount(2)
  await page.goto('/')
  await page.clock.fastForward('04:00:00')
  await page.goto('/website.html')
  await expect(page.locator('.saved-site')).toContainText('3 saved')
  await press(page.locator('.saved-site'))
  await page.getByLabel('Repeat checks').selectOption('')
  await page.clock.fastForward('02:00:00')
  await expect(saved(page).locator('option')).toHaveCount(3)
  expect(requests).toEqual(Array(3).fill([homepage,homepage+'checkout']).flat())
})

test('fresh uploads stay local and compare with an older saved HTML assessment',async({page})=>{
  await page.goto('/website.html')
  for (const content of [html,html.replace('<main>','<div>').replace('</main>','</div>')]) {
    await page.locator('#site').fill(homepage)
    await page.getByRole('checkbox').check()
    await page.locator('summary').click()
    await page.getByLabel('Starting page HTML').setInputFiles({name:'private-file.html',mimeType:'text/html',buffer:Buffer.from(content)})
    await press(button(page,'Find pages'))
    await press(button(page,'Rate 1 page'))
    await press(button(page,'Save assessment'))
    await expect(page.getByLabel('Repeat checks')).toHaveCount(0)
    if (content===html) await press(button(page,'Use fresh files'))
  }
  await expect(page.locator('.comparison')).toContainText('1 regression')
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toMatch(/private-file|Private heading/)
})

test('workspace reopens historical notes separately from the current report',async({page})=>{
  await page.goto('/#/local')
  await createAssessment(page,'History Store','Website','shop.example')
  await decide(page,/Multi-factor authentication/,'Supported','Initial decision')
  await decide(page,/Multi-factor authentication/,'Needs action','Current decision')
  await press(button(page,'View report'))
  await page.reload()
  const article = page.getByRole('article')
  await expect(article).toContainText('Supported → Needs action')
  await expect(article).not.toContainText('Initial decision')
  await page.getByLabel('Report history').selectOption('1')
  await expect(article).toContainText('Historical report')
  await expect(article).toContainText('Initial decision')
  await expect(article).not.toContainText('Current decision')
  await fitsScreen(page)
  await press(button(page,'Back to review'))
  await expect(button(page,/Multi-factor authentication/)).toContainText('Needs action')
})

test('a selected historical report stays pinned while a new scheduled result arrives', async({page})=>{
  await page.clock.install()
  let phase=0
  await page.route('https://shop.example/**',route=>phase===1 ? route.abort() :
    route.fulfill({contentType:'text/html',headers:{'Access-Control-Allow-Origin':'*'},
      body:phase===0 ? html : html.replace('<title>Shop</title>','')}))
  await baseline(page)
  phase=1
  await press(button(page,'Run again'))
  await expect(page.locator('.score')).toHaveText('—')
  await page.getByLabel('Repeat checks').selectOption('Hourly')
  await saved(page).selectOption('1')
  phase=2
  await page.clock.fastForward('01:00:01')
  await expect(saved(page).locator('option')).toHaveCount(3)
  await expect(saved(page)).toHaveValue('2')
  await expect(page.locator('.score')).toHaveText('60/100')
  await saved(page).selectOption('0')
  await expect(page.locator('.comparison')).toContainText('2 regressions')
  await expect(page.locator('.comparison')).toContainText('Readable again')
  await press(button(page,'All sites'))
  await expect(page.locator('.saved-site')).toContainText('2 regressed')
})

test('a full browser store leaves the unsaved result available to print',async({page})=>{
  await page.addInitScript(()=>{
    Storage.prototype.setItem=()=>{throw new DOMException('Storage limit','QuotaExceededError')}
  })
  await page.goto('/website.html')
  await press(button(page,'Try a sample store'))
  await press(button(page,'Rate 1 page'))
  await press(button(page,'Save assessment'))
  await expect(page.getByRole('alert')).toContainText('No changes were saved')
  await expect(page.locator('.score')).toHaveText('100/100')
  await expect(button(page,/Print/)).toBeVisible()
  await expect(saved(page)).toHaveCount(0)
})
