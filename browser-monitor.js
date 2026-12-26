// The host operator approves specific public pages and assets on a site they control.
// Account holders cannot add origins, pass headers or expand the list of requests.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {pageAddress,HTML_LIMIT} from './page-quality.js'

function approved(config,owner,urls,now) {
  if(!urls.length||urls.length>3)return null
  const first=pageAddress(urls[0])
  return config.find(entry=>entry.owner===owner && Date.parse(entry.until)>now &&
    urls.every(url=>pageAddress(url,first)===url && entry.pages.includes(url)))
}

let parser
async function bundle() {
  const {build}=await import('vite')
  const result=await build({configFile:false,logLevel:'silent',build:{write:false,
    lib:{entry:fileURLToPath(new URL('./page-quality.js',import.meta.url)),name:'Quality',formats:['iife']}}})
  return (Array.isArray(result)?result[0]:result).output[0].code
}

export function browserMonitor(filename,loadFile=()=>JSON.parse(readFileSync(filename,'utf8')),fixture) {
  function lookup(owner,urls,now){
    try {return approved(loadFile(),owner,urls,now)} catch{return null}
  }
  return {
    permits:(owner,urls,now)=>!!lookup(owner,urls,now),
    async measure(urls,owner) {
      const entry=lookup(owner,urls,Date.now())
      if(!entry)throw Error('Approval expired.')
      const {chromium}=await import('playwright')
      parser??=bundle()
      const code=await parser
      const browser=await chromium.launch()
      try {
        const extractor=await browser.newPage({offline:true,serviceWorkers:'block'})
        await extractor.addScriptTag({content:code})
        const results=[]
        for(const url of urls){
          const current=lookup(owner,urls,Date.now())
          if(!current)throw Error('Approval expired.')
          try {
            const measured=await measurePage(browser,url,current.assets||[],fixture)
            const report=await extractor.evaluate(({html,url})=>Quality.readPage(html,url,'Public HTML'),{html:measured.html,url})
            results.push({...report,metrics:measured.metrics})
          } catch {results.push({url,failed:true})}
        }
        return results
      }finally{await browser.close()}
    },
  }
}

export async function measurePage(browser,url,assets,fixture) {
  const allowed=new Set(assets.map(item=>pageAddress(item,url)))
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,permissions:[]})
  try {
    let requests=0,errors=0
    await ctx.routeWebSocket(/.*/,socket=>socket.close())
    const page=await ctx.newPage()
    await ctx.addInitScript(()=>{
      window.hpPaint=null
      new PerformanceObserver(entries=>{
        for(const entry of entries.getEntries())window.hpPaint=Math.round(entry.startTime)
      }).observe({type:'largest-contentful-paint',buffered:true})
    })
    await ctx.route('**/*',async route=>{
      const req=route.request()
      const main=req.resourceType()==='document'
      if(req.method()!=='GET'||req.redirectedFrom()||requests>=80||
          (main ? requests!==0 || req.url()!==url : !allowed.has(req.url())))return route.abort()
      requests++
      try{
        const response=fixture?await fixture(req.url()):await route.fetch({
          maxRedirects:0,timeout:8000,headers:{cookie:'',authorization:'',referer:''}})
        const status=fixture?response.status:response.status()
        if(status>=300){errors++;return route.abort()}
        const body=fixture?Buffer.from(response.body):await response.body()
        const type=fixture?response.type:response.headers()['content-type']
        if(body.length>HTML_LIMIT||!type||main&&!/^text\/html\b/i.test(type)){errors++;return route.abort()}
        await route.fulfill({status,body,contentType:type,headers:{'Referrer-Policy':'no-referrer',
          'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'"}})
      }catch{errors++;await route.abort().catch(()=>{})}
    })
    page.on('pageerror',()=>errors++)
    await page.goto(url,{waitUntil:'load',timeout:12000})
    await page.waitForTimeout(500)
    if(page.url()!==url)throw Error('Page moved.')
    const result=await page.evaluate(()=>{
      const nav=performance.getEntriesByType('navigation')[0]
      const bytes=[nav,...performance.getEntriesByType('resource')].reduce((n,r)=>n+r.transferSize,0)
      return {html:document.documentElement.outerHTML,bytes,duration:Math.round(nav.loadEventEnd),
        lcp:window.hpPaint,storageKeys:localStorage.length+sessionStorage.length}
    })
    if(Buffer.byteLength(result.html)>HTML_LIMIT)throw Error('Page too large.')
    const {html,...metrics}=result
    return {html,metrics:{...metrics,requests,errors}}
  }finally{await ctx.close()}
}
