import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, ArrowLeft, ShieldCheck, Check, Minus, AlertCircle, Printer, Globe } from 'lucide-react'
import '@fontsource-variable/inter/wght.css'
import { HTML_LIMIT, loadMetrics, pageAddress, publicPage, readPage } from './page-quality'
import { samplePages, sampleStart } from './quality-sample'
import { Archive, SavedSites } from './WebsiteArchive.jsx'
import { usePageHistory } from './website-history'
import { totals } from './history'
import './website.css'

const home = location.protocol === 'file:' ? './index.html#/' : './#/'
const path = url => new URL(url).pathname
const name = url => path(url)==='/' ? 'Homepage' : path(url)
const noAccess = 'This page could not be read directly. Check the final URL or use a saved HTML file. Some sites block cross-site reading.'
const stageNames = ['Start','Choose pages','Results']
async function localText(file, limit) {
  if (!file || !file.size || file.size > limit) throw Error('Select a file up to '+limit/1000000+' MB.')
  return file.text()
}
function PageResult({ page, replace }) {
  const [error, setError] = useState('')
  const { metrics } = page
  const [reading, setReading] = useState(false)
  async function importFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setReading(true)
    setError('')
    try {
      if (page.failed) replace(readPage(await localText(file, HTML_LIMIT),page.url,'Saved HTML'))
      else {
        const raw = await localText(file, 15000000)
        let json
        try { json = JSON.parse(raw) } catch { throw Error('Select a Lighthouse JSON export.') }
        replace({...page, metrics:loadMetrics(json,page.url)})
      }
    } catch (err) { setError(err.message) }
    finally { setReading(false) }
  }
  return <article>
    <div className="spread"><h3>{name(page.url)}</h3>
      <strong className="rating">{page.failed ? 'Unrated' : page.score+'/100'}</strong></div>
    {page.failed ? <p>{page.error}</p> : <>
      <p>{page.source} · {page.passed} of {page.total} checks passed · {page.images} image{page.images===1?'':'s'} · {page.fields} form field{page.fields===1?'':'s'}</p>
      <div className="meter"><i style={{width:page.score+'%'}}/></div>
      <ul>{page.checks.map(([title,pass,tip])=><li key={title}>
        {pass===null?<Minus/>:pass?<Check className="yes"/>:<AlertCircle className="no"/>}
        <div><strong>{title}</strong> · {pass===null?'Not applicable':pass?'Passed':'Needs work'}
          {pass===false && <p>{tip}</p>}</div></li>)}</ul>
      <div className="metrics"><strong>Page footprint</strong>
        <p>{(page.size/1000).toFixed(1)} kB HTML · {page.scripts} linked scripts · {page.styles} stylesheets</p>
        {page.elapsed!=null && <p>HTML retrieved in {page.elapsed} ms. This excludes images, scripts and rendering.</p>}
        {!metrics && <p>Full network activity unmeasured. Resource references are not request counts.</p>}
      </div>
      {metrics && <div className="metrics"><strong>{metrics.measured?'Approved browser measurements':'Lighthouse measurements'}</strong>
        {metrics.measured && <p>{metrics.duration} ms to load · {metrics.errors} errors · {metrics.storageKeys} storage keys. Only approved requests were included.</p>}
        <p>{metrics.requests} requests · {(metrics.bytes/1000).toFixed(1)} kB transferred
        {metrics.lcp!==null && ' · '+metrics.lcp+' ms to largest contentful paint'}</p></div>}
    </>}
    {replace && page.source!=='Fictional store' && <label className="file">{page.failed?'Use saved HTML':'Add Lighthouse JSON (optional)'}
      <input disabled={reading} type="file" accept={page.failed?'.html,.htm':'.json'} onChange={importFile}/></label>}
    {error && <p role="alert">{error}{metrics && ' Previous measurements kept.'}</p>}
  </article>
}

function Results({ pages, setPages, sample, edit, restart, save }) {
  const {rated:complete,earned,total,score} = totals(pages)
  const worst = [...complete].sort((a,b)=>a.score-b.score)[0]
  const issue = worst?.checks.find(([,ok])=>ok===false)
  return <>
    {save ? <h1>Page quality<span>.</span></h1> : <h2>Page quality</h2>}
    <section className="band spread">
      <div><b>HackerProof · {sample?'Fictional store':new URL(pages[0].url).host}</b>
      <h2>{complete.length} of {pages.length} pages rated</h2>
      <p>{earned} of {total} applicable checks passed{complete.length!==pages.length?' · Partial results':''}</p></div>
      <div className="score">{score===null?'—':<>{score}<small>/100</small></>}</div>
    </section>
    {save && issue && <p className="first"><strong>Start with {name(worst.url)}</strong> — {issue[2]}</p>}
    <p>Each applicable check counts once. Unreadable pages and unmeasured data are excluded. This snapshot covers HTML structure and metadata only. It cannot certify security, accessibility or checkout functionality.</p>
    {save && <div className="save-report spread">
      <div><strong>Track changes over time</strong>
        <p>Keep up to 30 reports per starting URL on this browser. Includes URLs, results and measurements. Files and page content stay out of history. Saving a fresh baseline stops existing repeats.</p></div>
      <button className="primary" onClick={()=>save(pages,sample)}>Save assessment</button>
    </div>}
    {save && !sample && <details><summary>Include real network measurements</summary>
      <p>Run Lighthouse on the exact page in Chrome DevTools. Export the report as JSON and select it below. Only request count, transferred bytes and largest contentful paint appear here. These values do not affect the HTML score. Leave out private sessions and customer data.</p></details>}
    <h2 className="breakdown">Lowest scores first</h2>
    <div className="results">{[...pages].sort((a,b)=>(a.score??101)-(b.score??101)).map(page=><PageResult key={page.url} page={page}
      replace={setPages && (next=>setPages(previous=>previous.map(p=>p.url===page.url?next:p)))}/>)}</div>
    <div className="actions">
      {edit && <button onClick={edit}><ArrowLeft/>Change pages</button>}
      <button onClick={()=>window.print()}><Printer/>Print / Save PDF</button>
      <button className="primary" onClick={restart}>{sample?'Check my website':'Check another site'} <ArrowRight/></button>
    </div>
    <p><a href={home+'local'}>Open the documentation workspace ↗</a></p>
  </>
}

function Website() {
  const history=usePageHistory()
  const [input,setInput]=useState('')
  const startingPage=useRef(null)
  const [allowed,consent]=useState(false)
  const [file,setFile]=useState(null)
  const [sample,setSample]=useState(false)
  const [first,setFirst]=useState(null)
  const [chosen,select]=useState([])
  const [pages,setPages]=useState([])
  const [busy,progress]=useState('')
  const [error,warn]=useState('')
  const [step,move]=useState(0)
  const [manual,enter]=useState('')
  const [extras,setExtras]=useState([])
  const controller=useRef(null)
  const content=useRef(null)
  const picker=useRef(null)
  useEffect(()=>{
    window.scrollTo(0,0)
    if(step) content.current?.focus({preventScroll:true})
  },[step])
  useEffect(()=>()=>controller.current?.abort(),[])
  function reset() {
    history.view('')
    controller.current?.abort()
    controller.current=null
    setPages([]);select([]);setFirst(null);warn('');progress('');setFile(null);setSample(false)
    setInput('');consent(false);enter('');setExtras([]);move(0)
  }
  async function inspect(url,example,upload,links) {
    const abort=new AbortController()
    controller.current=abort
    const timer=setTimeout(()=>abort.abort(),10000)
    try {
      if(example) return readPage(samplePages[path(url)],url,'Fictional store',links)
      if(upload) return readPage(await localText(upload,HTML_LIMIT),url,'Saved HTML',links)
      const {html,elapsed}=await publicPage(url,abort.signal)
      return {...readPage(html,url,'Public HTML',links),elapsed}
    } catch(err) {
      throw Error(upload || example || err.message.startsWith('No readable') || err.message.includes('2 MB') ? err.message : noAccess)
    } finally { clearTimeout(timer) }
  }
  async function start(example) {
    warn('')
    try {
      const url=example?sampleStart:pageAddress(startingPage.current.value)
      if(!example && !allowed)throw Error('Confirm you can review these public pages.')
      if(busy)return
      progress('Reading the starting page…')
      const page=await inspect(url,example,example?null:file,true)
      setFirst(page);setSample(example);setFile(null);move(1)
    } catch(err){warn(err.message)} finally{progress('')}
  }
  function toggle(url) {
    warn('')
    select(list=>list.includes(url)?list.filter(x=>x!==url):list.length<2?[...list,url]:list)
  }
  function add(event) {
    event.preventDefault()
    try {
      const url=pageAddress(manual,first.url)
      if(url===first.url || chosen.includes(url))throw Error('This page is already selected.')
      if(![...first.options,...extras].some(item=>item.url===url))
        setExtras(list=>[...list,{url,label:'Added page',reason:'Your selection'}])
      toggle(url);enter('')
    } catch {warn('Choose a different public page on this same site, without a query or fragment.')}
  }
  async function run() {
    warn('')
    // The results hold the latest validated imports, including the starting page.
    const next=[pages.find(item=>item.url===first.url) ?? first]
    for(const url of chosen){
      const existing=pages.find(item=>item.url===url && !item.failed)
      progress('Checking page '+(next.length+1)+' of '+(chosen.length+1)+'…')
      try {
        if(existing) next.push(existing)
        else if(first.source==='Saved HTML') next.push({url,failed:true,error:'Choose a saved copy of this page to rate it locally.'})
        else next.push(await inspect(url,sample,null,false))
      } catch(err) {next.push({url,failed:true,error:err.message})}
    }
    progress('');setPages(next);move(2)
  }
  return <>
    <header><a href={home} className="brand"><ShieldCheck/>HackerProof</a><a href={home+(history.remote.account?'workspace':'local')}>Workspace ↗</a></header>
    <main>
      {history.remote.error && <p role="alert">{history.remote.error}</p>}
      {history.error && <p role="alert">{history.error}</p>}
      {history.site ? <section className="stage">
        <Archive history={history} start={url=>{reset();setInput(url)}}>
          {(saved,demo)=><Results pages={saved} sample={demo} restart={reset}/>}
        </Archive>
      </section> : <>
      <ol>{stageNames.map((label,i)=><li key={label} aria-current={i===step?'step':undefined}>0{i+1} {label}</li>)}</ol>
      <section ref={content} tabIndex={-1} className="stage" key={step}>
        {step===0 && <>
          {Object.keys(history.sites).length>0 && <a className="jump" href="#reports">View saved reports ↓</a>}
          <b>Free website check · No signup</b>
          <h1>How do your pages <span>measure up?</span></h1>
          <p>Start with one page, then pick up to two more. Check headings, mobile settings, metadata and labels before customers reach checkout.</p>
          <form onSubmit={e=>{e.preventDefault();start(false)}}>
            <label htmlFor="site">Starting page</label>
            <div className="entry"><input id="site" disabled={!!busy} inputMode="url" autoComplete="off" placeholder="https://yourstore.com" ref={startingPage} defaultValue={input} required
              onChange={()=>warn('')}/>
              <button className="primary" disabled={!!busy}>Find pages <ArrowRight/></button></div>
            <label className="consent"><input type="checkbox" disabled={!!busy} checked={allowed} required onChange={e=>consent(e.target.checked)}/>
              I have permission to review these public pages.</label>
            <p>Use the final HTTPS address without tracking, login or personal information. Your browser requests only the chosen HTML pages without cookies. It never submits forms.</p>
            <details open={!!error || !!file}><summary>Use a saved HTML page instead</summary>
              <p>For sites that block direct access, save a public page as HTML in your browser and choose it here. Enter its original URL above. All files stay on this device. Limit 2 MB per page.</p>
              <input ref={picker} type="file" accept=".html,.htm" disabled={!!busy} aria-label="Starting page HTML" onChange={e=>{setFile(e.target.files[0]||null);warn('')}}/>
            </details>
            {file && <button type="button" disabled={!!busy} onClick={()=>{picker.current.value='';setFile(null);warn('')}}>Remove file</button>}
          </form>
          <button className="sample" onClick={()=>start(true)} disabled={!!busy}><Globe/>Try a sample store <ArrowRight/></button>
          <a className="release-preview" href="#demo">See what changed between two releases →</a>
          <div id="reports">{!busy && <SavedSites history={history}/>}</div>
        </>}
        {step===1 && <>
          <b>{sample?'Fictional store':new URL(first.url).host}</b>
          <h1>Pick your <span>pages.</span></h1>
          <p>Choose up to two more pages. Purchase and signup steps come first, followed by product information and support. You decide what to include.</p>
          <div className="fixed spread"><div><small>Starting page · Included</small><h3>{name(first.url)}</h3></div><Check/></div>
          <div className="spread"><h2>Suggested pages</h2><strong>{chosen.length} / 2 added</strong></div>
          {!first.options.length && <p>No other eligible links found. You can add a page from the same site below.</p>}
          {[...first.options,...extras].map(({label,url,reason},i)=><label className="option" key={url}>
            <span>{String(i+1).padStart(2,'0')}</span>
            <div><strong>{label}</strong><small>{path(url)} · {reason}</small></div>
            <input type="checkbox" checked={chosen.includes(url)} disabled={!!busy||(!chosen.includes(url)&&chosen.length>=2)}
              onChange={()=>toggle(url)}/>
          </label>)}
          {!sample && <form onSubmit={add} className="entry">
            <input aria-label="Add same-site page" placeholder="/another-page" required value={manual} onChange={e=>enter(e.target.value)}/>
            <button disabled={!!busy||chosen.length>=2}>Add page</button>
          </form>}
          {first.source==='Saved HTML' && <p>You can add each selected HTML file on the results screen. No site requests will be made.</p>}
          <div className="actions"><button disabled={!!busy} onClick={reset}><ArrowLeft/>Start over</button>
            <button className="primary" disabled={!!busy} onClick={run}>Rate {chosen.length+1} page{chosen.length?'s':''} <ArrowRight/></button></div>
        </>}
        {step===2 && <Results save={history.save} pages={pages} setPages={setPages} sample={sample} edit={()=>move(1)} restart={reset}/>}
        {busy && <p role="status">{busy}</p>}
        {error && <p role="alert">{error}</p>}
      </section></>}
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<Website/>)
