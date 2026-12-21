// Run the same built checker against a team's own local HTML exports.
// The isolated browser cannot access the network or an existing browser profile.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,lstatSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {HTML_LIMIT,pageAddress} from './page-quality.js'
import {changes,totals} from './history.js'

const [, , config, mode] = process.argv
const watch = mode==='--watch'
if (!config || (mode && !watch)) throw Error('Usage: node release-check.js path/to/pages.json [--watch]')
const root = dirname(resolve(config))
const job = JSON.parse(readFileSync(config,'utf8'))
if (!Array.isArray(job) || job.length<1 || job.length>3) throw Error('Choose one to three pages.')
const urls = job.map(({url})=>pageAddress(url,pageAddress(job[0].url)))
if (new Set(urls).size!==urls.length) throw Error('Choose distinct pages.')
const files = job.map(({file})=>{
  if (typeof file!=='string' || !/^[a-zA-Z0-9_-]+\.html?$/.test(file)) throw Error('Use HTML filenames in the same folder as the configuration.')
  return join(root,file)
})
const output = join(root,'.hackerproof','reports')
mkdirSync(output,{recursive:true,mode:0o700})
const state = join(output,'history.json')
const checker = readFileSync(new URL('./dist/website.html',import.meta.url),'utf8')
  .replace('<meta name="hp-account-server" content="same-origin">','')
const storageKey = 'hackerproof:page-history:v1'
const id = 'site:'+urls[0]
const prior = existsSync(state)?JSON.parse(readFileSync(state,'utf8')):{}
if (Object.keys(prior).some(k=>k!==id) || prior[id]?.repeat) throw Error('Use a separate private folder for each starting URL.')
const stop = new AbortController()
for (const name of ['SIGINT','SIGTERM']) process.once(name,()=>stop.abort())
const browser = await chromium.launch({handleSIGINT:false,handleSIGTERM:false})
try {
  const page = await browser.newPage({offline:true, reducedMotion:'reduce', serviceWorkers:'block'})
  page.setDefaultTimeout(7000)
  const origin = 'https://checker.invalid/'
  await page.route('**/*',route=>route.request().url()===origin
    ? route.fulfill({contentType:'text/html',body:checker}) : route.abort())
  await page.goto(origin)
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[storageKey,prior])
  let version=''
  do {
    try {
      const current = files.map(file=>{
        const stat=lstatSync(file)
        if (!stat.isFile() || !stat.size || stat.size>HTML_LIMIT) throw Error('Each input must be a regular HTML file up to 2 MB.')
        return stat.mtimeMs+'-'+stat.size
      }).join(',')
      if (version===current) continue
      const inputs=files.map(file=>({name:'page.html',mimeType:'text/html',buffer:readFileSync(file)}))
      await page.reload()
      await page.locator('#site').fill(urls[0])
      await page.getByRole('checkbox').check()
      await page.locator('summary').click()
      await page.getByLabel('Starting page HTML').setInputFiles(inputs[0])
      const click = name=>page.getByRole('button',{name,exact:true}).click()
      await click('Find pages')
      for (const url of urls.slice(1)) {
        await page.getByLabel('Add same-site page').fill(url)
        await click('Add page')
      }
      await click('Rate '+urls.length+' page'+(urls.length===1?'':'s'))
      for (const input of inputs.slice(1)) {
        const pending = page.locator('input[accept=".html,.htm"]')
        const count = await pending.count()
        await pending.first().setInputFiles(input)
        await pending.nth(count-1).waitFor({state:'detached'})
      }
      await click('Save assessment')
      await page.locator('.comparison').waitFor()
      const data = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey)
      const [last,previous,...older] = data[id].runs
      if (last.pages.length!==urls.length || last.pages.some((p,i)=>p.failed || p.url!==urls[i])) throw Error('Incomplete release report.')
      const diff = previous && changes(last,previous,older)
      const name = new Date(last.at).toISOString().replaceAll(':','-')+'.pdf'
      const pdf = await page.pdf({format:'A4',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'14mm',right:'14mm'}})
      writeFileSync(join(output,name),pdf,{mode:0o600,flag:'wx'})
      writeFileSync(state+'.tmp',JSON.stringify(data),{mode:0o600})
      renameSync(state+'.tmp',state)
      version=current
      console.log(name,totals(last.pages).score+'/100',diff?diff.regressions+' regressed, '+diff.fixed+' fixed':'Baseline')
      for (const d of diff?.diffs||[]) console.log(d.kind,new URL(d.url).pathname,d.detail)
      process.exitCode = diff?.regressions ? 2 : 0
    } catch (error) {
      if (!watch) throw error
      console.error('Unable to check this build.',error.message)
      // Restore the last committed state if an export failed.
      const saved = existsSync(state) ? readFileSync(state,'utf8') : '{}'
      await page.evaluate(([key,text])=>localStorage.setItem(key,text),[storageKey,saved])
    } finally {
      if (watch && !stop.signal.aborted) await wait(5000,null,{signal:stop.signal}).catch(err=>{if (!stop.signal.aborted) throw err})
    }
  } while(watch && !stop.signal.aborted)
} finally {
  await browser.close()
}
