// Each run records only the inputs needed to reproduce its report.
export const periods = { Hourly: 3600000, Daily: 86400000, Weekly: 604800000 }
export const maxRuns = 30
export function totals(pages) {
  const rated = pages.filter(page => !page.failed)
  const earned = rated.reduce((sum,page) => sum+page.passed,0)
  const total = rated.reduce((sum,page) => sum+page.total,0)
  return { rated, earned, total, score:total ? Math.round(100*earned/total) : null }
}

export function snapshot(pages, trigger, at=Date.now()) {
  return { at, trigger, pages:pages.map(page => {
    const {url,failed,error,source,checks,passed,total,score,images,fields,scripts,styles,size,elapsed,metrics} = page
    return failed ? {url,failed,error} :
      {url,source,checks,passed,total,score,images,fields,scripts,styles,size,elapsed,metrics}
  }) }
}

export function canRepeat(run) {
  return run.pages.every(p => p.failed || p.source === 'Public HTML')
}
export function appendRun(site, run, demo=false) {
  const runs = [run,...(site?.runs || [])].slice(0,maxRuns)
  const repeat = canRepeat(run) && !demo && site?.repeat
  return {demo,runs,repeat:repeat || '',next:repeat ? run.at+periods[repeat] : null}
}

const signed = n => (n>0?'+':'')+n
const status = ok => ok == null ? 'N/A' : ok ? 'Passed' : 'Needs work'
export function changes(run, previous, older=[]) {
  const diffs = []
  let comparable = true
  const old = new Map(previous.pages.map(p=>[p.url,p]))
  for (const page of run.pages) {
    const {url} = page
    let before = old.get(url)
    old.delete(url)
    const add = (kind,detail) => diffs.push({url,kind,detail})
    if (!before || before.failed || page.failed) {
      comparable = false
      if (page.failed) {
        add('Unreadable', 'No checks could be verified')
        continue
      }
      if (!before) {
        add('Page added','First results in this comparison')
        continue
      }
      // Compare across read failures only while the page remained in scope.
      for (const past of older) {
        before = past.pages.find(p=>p.url===url)
        if (!before || !before.failed) {
          if (before) add('Readable again','Compared with '+new Date(past.at).toLocaleString())
          break
        }
      }
      if (!before || before.failed) {
        add('Readable again','No earlier results available')
        continue
      }
    }
    if (before.source !== page.source) {
      comparable = false
      add('Source changed',before.source+' → '+page.source)
    }
    const checks = new Map(before.checks)
    for (const [title,ok] of page.checks) {
      const was = checks.get(title)
      checks.delete(title)
      if (was === ok) continue
      const scope = was == null || ok == null
      if (scope) comparable = false
      add(scope ? 'Coverage' : ok ? 'Fixed' : 'Regression', title+' · '+status(was)+' → '+status(ok))
    }
    for (const title of checks.keys()) {
      comparable = false
      add('Coverage',title+' no longer checked')
    }
    for (const [key,label] of [['size','HTML bytes'],['images','images'],['fields','form fields'],['scripts','linked scripts'],['styles','stylesheets']]) {
      if (page[key] !== before[key]) add('Footprint', signed(page[key]-before[key])+' '+label)
    }
    if (page.metrics && before.metrics && Boolean(page.metrics.measured)!==Boolean(before.metrics.measured)) {
      add('Source changed','Different measurement tools. Network differences omitted.')
      continue
    }
    const measurement=page.metrics?.measured||before.metrics?.measured?'Browser':'Lighthouse'
    if (!!page.metrics !== !!before.metrics) add(measurement,page.metrics?'Measurements added':'No fresh measurements')
    if (page.metrics && before.metrics) {
      for (const [key,label] of [['requests','requests'],['bytes','bytes transferred'],['lcp','ms to largest contentful paint'],['duration','ms to load'],['errors','errors'],['storageKeys','storage keys']]) {
        const a = before.metrics[key], b = page.metrics[key]
        if (a !== b) add(measurement, a == null || b == null ? 'Paint measurement coverage changed' : signed(b-a)+' '+label)
      }
    }
  }
  for (const url of old.keys()) diffs.push({url,kind:'Page removed',detail:'Outside this assessment'})
  const delta = comparable && !old.size ? totals(run.pages).score-totals(previous.pages).score : null
  const priority = ['Regression','Unreadable','Fixed','Readable again','Page removed','Page added','Coverage','Source changed','Browser','Lighthouse','Footprint']
  diffs.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind))
  const count = kind => diffs.filter(d=>d.kind===kind).length
  return {diffs,delta,regressions:count('Regression'),fixed:count('Fixed')}
}
