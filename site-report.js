import {pageAddress,qualityChecks,HTML_LIMIT} from './page-quality.js'

function count(n,max=Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(n) || n<0 || n>max) throw Error('Invalid count.')
  return n
}

// Only the aggregate schema crosses the account boundary. Rebuild all text and
// grades from the current checklist and discard raw input, errors and filenames.
export function cleanPages(pages, automated=false) {
  if (!Array.isArray(pages) || !pages.length || pages.length>3) throw Error('Invalid selection.')
  const first=pageAddress(pages[0].url)
  const demo=pages[0].source==='Fictional store'
  if (demo && first!=='https://store.example/') throw Error('Invalid sample.')
  const seen=new Set()
  return pages.map(p=>{
    const url=pageAddress(p.url,first)
    if (seen.has(url)) throw Error('Duplicate page.')
    seen.add(url)
    if (p.failed) return {url,failed:true,error:'No readable HTML was available for this check.'}
    if (demo ? p.source!=='Fictional store' : !['Public HTML','Saved HTML'].includes(p.source)) throw Error('Choose a real assessment.')
    const checks=qualityChecks(p.checks.map(row=>row[1]))
    if (checks.some(([name],i)=>name!==p.checks[i][0])) throw Error('Unexpected check.')
    const total=checks.filter(([,ok])=>ok!==null).length
    const passed=checks.filter(([,ok])=>ok).length
    const result={url,source:p.source,checks,total,passed,score:Math.round(100*passed/total)}
    for (const key of ['size','images','fields','scripts','styles']) result[key]=count(p[key],HTML_LIMIT)
    if (p.elapsed!=null) result.elapsed=count(p.elapsed)
    if (p.metrics) {
      const {requests,bytes,lcp}=p.metrics
      result.metrics={requests:count(requests),bytes:count(bytes),lcp:lcp==null ? null : count(lcp)}
      if (automated) {
        result.metrics.measured=true
        for (const field of ['duration','errors','storageKeys']) result.metrics[field]=count(p.metrics[field])
      }
    }
    return result
  })
}

export const siteKey=pages=>(pages[0].source==='Fictional store'?'sample:':'site:')+pages[0].url
