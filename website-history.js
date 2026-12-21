import {useAccountSites} from './account-sites'
import {useEffect, useRef, useState} from 'react'
import {pageAddress, publicPage, readPage} from './page-quality'
import {samplePages,sampleStart} from './quality-sample'
import {appendRun,canRepeat,periods,snapshot} from './history'

const key = 'hackerproof:page-history:v1'
const storageError = 'History is unavailable. Check browser storage permissions or free up space. No changes were saved.'
const identity = (url,demo) => (demo?'sample:':'site:')+url
function read() {
  const data = JSON.parse(localStorage.getItem(key) ?? '{}')
  for (const [id,site] of Object.entries(data)) {
    for (const run of site.runs) {
      const base = run.pages[0].url
      if (id !== identity(pageAddress(base),site.demo) || run.pages.length > 3 ||
        run.pages.some(p => pageAddress(p.url,base)!==p.url || (!p.failed && !Array.isArray(p.checks)))) throw Error()
    }
    if (!site.runs.length || (site.repeat && (!Object.hasOwn(periods,site.repeat) || site.demo ||
        !canRepeat(site.runs[0]) || !Number.isFinite(site.next)))) throw Error()
  }
  return data
}

function samplePage(url,alternate) {
  const html=samplePages[new URL(url).pathname]
  const next=html.replace('name="description"','name="other"').replace('placeholder="Email"','aria-label="Email"').replace('<img>','<img alt="">')
  return readPage(alternate?next:html,url,'Fictional store')
}
function comparisonPreview() {
  const urls=[sampleStart,sampleStart+'checkout',sampleStart+'cart']
  const now=Date.now()
  const first=appendRun(null,snapshot(urls.map(u=>samplePage(u,false)),'Sample baseline',now-86400000),true)
  return {...appendRun(first,snapshot(urls.map(u=>samplePage(u,true)),'Sample release',now),true),preview:true}
}

async function reread(url,demo,alternate,signal) {
  if(demo)return samplePage(url,alternate)
  const timeout = new AbortController()
  const timer = setTimeout(()=>timeout.abort(),10000)
  try {
    const {html,elapsed} = await publicPage(url,AbortSignal.any([signal,timeout.signal]))
    return {...readPage(html,url,'Public HTML'),elapsed}
  } catch {
    return {url,failed:true,error:'Could not read this page. Check access and retry or start a new check with saved HTML.'}
  } finally { clearTimeout(timer) }
}

export function usePageHistory() {
  const remote=useAccountSites()
  const [sites,setSites] = useState({})
  const [error,setError] = useState('')
  const [running,setRunning] = useState('')
  const flight = useRef(null)
  const [preview,setPreview]=useState(()=>location.hash==='#demo'?comparisonPreview():null)
  const [active,open] = useState(preview?'demo':'')
  const [pinned,pin] = useState(null)
  function select(index) { pin(index ? combined[active].runs[index].at : null) }
  function view(id) {
    if(id!=='demo' && location.hash==='#demo')window.history.replaceState(null,'',location.pathname)
    open(id); select(0); window.scrollTo(0,0)
  }
  useEffect(()=>{
    function navigate(){
      if(location.hash==='#demo'){setPreview(comparisonPreview());view('demo')}
      else if(active==='demo')view('')
    }
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[active])
  function sync() {
    try { setSites(read()) } catch { setError(storageError) }
  }
  function edit(id,fn) {
    try {
      const data = read()
      const next = fn(data[id])
      if (next) data[id] = next
      else delete data[id]
      if (Object.keys(data).length) localStorage.setItem(key,JSON.stringify(data))
      else localStorage.removeItem(key)
      setSites(data);setError('')
      return true
    } catch { setError(storageError);return false }
  }
  function save(pages,demo) {
    const id = identity(pages[0].url,demo)
    // Changing the approved page set always requires a new schedule.
    if (edit(id,site=>appendRun({...site,repeat:''},snapshot(pages,'Manual'),demo))) view(id)
  }
  function schedule(repeat) {
    if (site?.id) return remote.schedule(site,repeat)
    if (active===running) flight.current?.abort()
    edit(active,site=>({...site,repeat,next:repeat ? Date.now()+periods[repeat] : null}))
  }
  function remove() {
    if (site?.id) return remote.remove(site,view)
    if (!confirm('Delete these reports and stop repeat checks on this browser?')) return
    if (active===running) flight.current?.abort()
    if (edit(active,()=>null)) view('')
  }
  async function run(id,automatic=false) {
    if (flight.current) return
    const controller = new AbortController()
    flight.current = controller
    setRunning(id)
    async function task() {
      const site = read()[id]
      if (!site || (!site.demo && !canRepeat(site.runs[0])) ||
          (automatic && (!site.repeat || site.next>Date.now()))) return
      const pages = []
      const alternate = site.runs[0].trigger !== 'Sample release'
      for (const p of site.runs[0].pages) {
        if (controller.signal.aborted) return
        pages.push(await reread(p.url,site.demo,alternate,controller.signal))
      }
      if (controller.signal.aborted) return
      const trigger = site.demo ? alternate?'Sample release':'Sample baseline' : automatic?'Scheduled':'Manual'
      edit(id,current => {
        // A deletion, new baseline or pause in another tab wins over an in-flight check.
        if (JSON.stringify(current)!==JSON.stringify(site)) return current
        return appendRun(site,snapshot(pages,trigger),site.demo)
      })
      if (!automatic) select(0)
    }
    try {
      if (navigator.locks) await navigator.locks.request(key+id,task)
      else await task()
    } catch { setError(storageError) }
    finally { flight.current=null;setRunning('') }
  }
  useEffect(()=>{
    sync()
    const update = e => {
      if (!e.key || e.key===key) { flight.current?.abort();sync() }
    }
    window.addEventListener('storage',update)
    return ()=>{window.removeEventListener('storage',update);flight.current?.abort()}
  },[])
  useEffect(()=>{
    if (running || error) return
    const due = Object.entries(sites).filter(([,s])=>s.repeat).sort((a,b)=>a[1].next-b[1].next)[0]
    if (!due) return
    const timer = setTimeout(()=>run(due[0],true), Math.min(604800000,Math.max(0,due[1].next-Date.now())))
    return ()=>clearTimeout(timer)
  },[sites,running,error])
  const combined={...remote.sites,...sites}
  const site = active==='demo'?preview:combined[active]
  const position = site && pinned!=null ? Math.max(0,site.runs.findIndex(run=>run.at===pinned)) : 0
  return {sites:combined,site,remote,active,view,position,select,
    save,remove,schedule,rerun:()=>{
      if (!site.preview)return run(active)
      const alternate=site.runs[0].trigger!=='Sample release'
      const pages=site.runs[0].pages.map(p=>samplePage(p.url,alternate))
      setPreview({...appendRun(site,snapshot(pages,alternate?'Sample release':'Sample baseline'),true),preview:true})
      select(0)
    },running,error}
}
