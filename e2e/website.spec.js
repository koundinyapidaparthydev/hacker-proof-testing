import {test,expect,button,press,fitsScreen} from './workspace.js'

const start = 'https://store.example/'
const store = `<title>Market</title><meta name="description" content="Welcome">
  <meta name="viewport" content="width=device-width">
  <main><h1>Home</h1><a href="/help">Help</a><a href="/cart">Cart</a>
  <a href="/checkout">Checkout</a><a href="https://other.example/">External</a>
  <img src="/not-a-request" alt=""><script src="/never-load"></script>
  <form><label for="town">Town</label><input id="town" value="private-text"></form></main>`
const file = html => ({name:'page.html', mimeType:'text/html',buffer:Buffer.from(html)})

test('website trial ranks real sample markup, limits the selection, and resets',async({page})=>{
  await page.goto('/')
  await press(page.getByRole('link',{name:'Check a website'}))
  await press(button(page,'Try a sample store'))
  const options=page.locator('.option')
  await expect(options.first()).toContainText('Checkout')
  await options.nth(0).click()
  await options.nth(1).click()
  await expect(options.nth(2).getByRole('checkbox')).toBeDisabled()
  await fitsScreen(page)
  await press(button(page,'Rate 3 pages'))
  await expect(page.locator('.score')).toHaveText('79/100')
  await expect(page.locator('article').first()).toContainText('/checkout')
  await expect(page.locator('.rating')).toHaveText(['50/100','86/100','100/100'])
  await fitsScreen(page)
  await press(button(page,'Check my website'))
  await expect(page.getByLabel('Starting page',{exact:true})).toHaveValue('')
})
test('direct trial loads only selected public HTML, excludes failures, accepts aggregate performance data', async({page})=>{
  const requests=[]
  await page.route('https://store.example/**', async route=>{
    const request=route.request()
    requests.push([request.method(),request.url(),request.headers().cookie,request.headers().referer])
    if(request.url()===start+'checkout')return route.abort()
    return route.fulfill({status:200,contentType:'text/html',headers:{'Access-Control-Allow-Origin':'*'},body:store})
  })
  await page.goto('/website.html')
  await page.getByLabel('Starting page',{exact:true}).fill(start)
  await page.getByRole('checkbox').check()
  await press(button(page,'Find pages'))
  await expect(page.locator('.option')).toHaveCount(3)
  await page.locator('.option').first().click()
  await press(button(page,'Rate 2 pages'))
  await expect(page.locator('.score')).toHaveText('100/100')
  await expect(page.locator('.band')).toContainText('1 of 2')
  await expect(page.locator('.rating').last()).toHaveText('Unrated')
  await page.locator('input[accept=".json"]').setInputFiles({name:'summary.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({lighthouseVersion:'12.0',finalUrl:start,audits:{
      'resource-summary':{details:{items:[{resourceType:'total',requestCount:14,transferSize:81920}]}},
      'network-requests':{details:{items:[{url:'private-url'}]}}}}))})
  await expect(page.getByText(/14 requests/)).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/private-text|private-url/)
  await page.locator('input[accept=".html,.htm"]').setInputFiles(file('<h1>Checkout</h1>'))
  await expect(page.locator('.band')).toContainText('2 of 2')
  await expect(page.locator('.score')).toHaveText('67/100')
  expect(requests).toEqual([['GET',start,undefined,undefined],['GET',start+'checkout',undefined,undefined]])
  await fitsScreen(page)
})
test('saved files work offline without loading embedded resources or executing scripts',async({page})=>{
  await page.goto('/website.html')
  await page.getByLabel('Starting page',{exact:true}).fill(start)
  await page.getByRole('checkbox').check()
  await page.locator('summary').click()
  await page.getByLabel('Starting page HTML').setInputFiles(file(store+'<script>window.ran=true</script>'))
  await press(button(page,'Find pages'))
  await page.locator('.option').nth(1).click()
  await press(button(page,'Rate 2 pages'))
  await expect(page.getByText(/Choose a saved copy/)).toBeVisible()
  expect(await page.evaluate(()=>window.ran)).toBeUndefined()
  await fitsScreen(page)
})

async function begin(page) {
  await page.goto('/website.html')
  await page.locator('#site').fill(start)
  await page.getByRole('checkbox').check()
}

async function saved(page, html = store) {
  await begin(page)
  await page.locator('summary').click()
  await page.getByLabel('Starting page HTML').setInputFiles(file(html))
  await press(button(page,'Find pages'))
}

const reportFile = (url = start) => ({
  name:'audit.json', mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify({
    lighthouseVersion:'12.0', finalUrl:url,
    audits:{
      'resource-summary':{details:{items:[{resourceType:'total',requestCount:18,transferSize:82000}]}},
      'largest-contentful-paint':{numericValue:1570},
    },
  })),
})

test('permission must be confirmed before any site request',async({page})=>{
  const requests=[]
  await page.route(start,route=>{requests.push(route.request().url()); return route.abort()})
  await page.goto('/website.html')
  await page.locator('#site').fill(start)
  await press(button(page,'Find pages'))
  await expect(page.locator('input:required:invalid')).toHaveCount(1)
  await expect(page.locator('.stage h1')).toContainText('measure up')
  expect(requests).toEqual([])
})

test('unsafe or tracked starting addresses are rejected before fetching',async({page})=>{
  await begin(page)
  for(const address of ['http://store.example','https://user@store.example/','store.example/?ref=campaign','store.example/#section']){
    await page.locator('#site').fill(address)
    await press(button(page,'Find pages'))
    await expect(page.getByRole('alert')).toContainText('public HTTPS')
  }
  await fitsScreen(page)
})

test('a blocked first page can recover using saved HTML without another request',async({page})=>{
  let attempts=0
  await page.route(start,route=>{attempts++; return route.abort()})
  await begin(page)
  await press(button(page,'Find pages'))
  await expect(page.getByRole('alert')).toContainText('could not be read directly')
  await page.getByLabel('Starting page HTML').setInputFiles(file(store))
  await press(button(page,'Find pages'))
  await expect(page.locator('.option')).toHaveCount(3)
  expect(attempts).toBe(1)
})

test('a single page without forms or images omits both checks from the denominator',async({page})=>{
  await saved(page,'<main><h1>Store</h1></main>')
  await expect(page.locator('.option')).toHaveCount(0)
  await press(button(page,'Rate 1 page'))
  await expect(page.locator('.score')).toHaveText('40/100')
  await expect(page.locator('article li').filter({hasText:'Not applicable'})).toHaveCount(2)
  await expect(page.locator('.band')).toContainText('2 of 5')
})

test('relative links resolve against the page base and duplicate and hidden choices disappear',async({page})=>{
  await saved(page,`<base href="/offers/"><a href="cart">Basket</a><a href="/offers/cart">Duplicate</a>
    <a href="/logout">Log out</a><a hidden href="/checkout">Checkout</a>
    <a href="/brochure.pdf">Download</a><a href="/help" aria-label="Support"></a>`)
  await expect(page.locator('.option')).toHaveCount(2)
  await expect(page.locator('.option').first()).toContainText('/offers/cart')
  await expect(page.locator('.option').last()).toContainText('Support')
})

test('manual page selection refuses other sites and duplicates and accepts same-site paths',async({page})=>{
  await saved(page)
  const input=page.getByLabel('Add same-site page')
  for(const path of ['https://other.example/pay','/','/checkout','/checkout']){
    await input.fill(path)
    await press(button(page,'Add page'))
    if(path!=='/checkout')await expect(page.getByRole('alert')).toBeVisible()
  }
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.option input:checked')).toHaveCount(1)
  await input.fill('/delivery')
  await press(button(page,'Add page'))
  await expect(page.locator('.option input:checked')).toHaveCount(2)
  await expect(button(page,'Add page')).toBeDisabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('changing the chosen pages removes old results and recomputes the weighted score',async({page})=>{
  await page.goto('/website.html')
  await press(button(page,'Try a sample store'))
  const option=page.locator('.option')
  await option.first().click()
  await press(button(page,'Rate 2 pages'))
  await expect(page.locator('.score')).toHaveText('75/100')
  await press(button(page,'Change pages'))
  await option.first().click()
  await option.nth(1).click()
  await press(button(page,'Rate 2 pages'))
  await expect(page.locator('.score')).toHaveText('92/100')
  await expect(page.locator('article h3')).toHaveText(['/cart','Homepage'])
})

test('oversize and empty markup fail cleanly and a corrected upload works',async({page})=>{
  await saved(page,'x'.repeat(2_000_001))
  await expect(page.getByRole('alert')).toContainText('2 MB')
  const input=page.getByLabel('Starting page HTML')
  await input.setInputFiles(file('<title>Empty page</title>'))
  await press(button(page,'Find pages'))
  await expect(page.getByRole('alert')).toContainText('No readable page content')
  await input.setInputFiles(file(store))
  await press(button(page,'Find pages'))
  await expect(page.locator('.fixed')).toBeVisible()
})

test('invalid JSON and a report for a different URL never change the grade',async({page})=>{
  await saved(page)
  await press(button(page,'Rate 1 page'))
  const upload=page.locator('input[accept=".json"]')
  await upload.setInputFiles({...reportFile(),buffer:Buffer.from('not json')})
  await expect(page.getByRole('alert')).toContainText('JSON export')
  await upload.setInputFiles(reportFile(start+'cart'))
  await expect(page.getByRole('alert')).toContainText('exact page')
  await expect(page.locator('.score')).toHaveText('100/100')
  await expect(page.getByText(/18 requests/)).toHaveCount(0)
})

test('valid Lighthouse totals stay with the starting page when another page is added',async({page})=>{
  await saved(page)
  await press(button(page,'Rate 1 page'))
  await page.locator('input[accept=".json"]').setInputFiles(reportFile())
  await expect(page.getByText(/18 requests/)).toContainText('1570 ms')
  await press(button(page,'Change pages'))
  await page.locator('.option').first().click()
  await press(button(page,'Rate 2 pages'))
  await expect(page.locator('.results')).toContainText('Unrated')
  await expect(page.locator('article').filter({hasText:'Homepage'})).toContainText('18 requests',{timeout:2000})
})

test('a failed replacement report keeps the earlier valid measurements',async({page})=>{
  await saved(page)
  await press(button(page,'Rate 1 page'))
  const upload=page.locator('input[accept=".json"]')
  await upload.setInputFiles(reportFile())
  await expect(page.getByText(/18 requests/)).toBeVisible()
  await upload.setInputFiles(reportFile(start+'checkout'))
  await expect(page.getByRole('alert')).toContainText('exact page')
  await expect(page.locator('article')).toContainText('18 requests',{timeout:2000})
})

test('the printed report retains scores and omits controls and file inputs',async({page})=>{
  await saved(page)
  await press(button(page,'Rate 1 page'))
  await page.emulateMedia({media:'print'})
  await expect(page.locator('.score')).toBeVisible()
  await expect(page.locator('article .rating')).toHaveText('100/100')
  await expect(page.locator('.actions')).toBeHidden()
  await expect(page.locator('input[type=file]')).toBeHidden()
})

test('no customer markup or selections persist after a reload',async({page})=>{
  await saved(page)
  await press(button(page,'Rate 1 page'))
  await expect(page.locator('.score')).toBeVisible()
  await page.reload()
  await expect(page.locator('.score')).toHaveCount(0)
  await expect(page.locator('#site')).toHaveValue('')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length])).toEqual([0,0])
})
