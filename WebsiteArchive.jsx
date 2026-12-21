import {TrendView,NextSteps} from './TrendView'
import React from 'react'
import {ArrowLeft,ArrowRight,RotateCw,Trash2} from 'lucide-react'
import {canRepeat,changes,periods,totals} from './history'

const stamp = time => new Date(time).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'medium'})
const rating = run => {
  const {score,rated} = totals(run.pages)
  return score===null?'Unrated':score+'/100'+(rated.length<run.pages.length?' · Partial':'')
}
const label = site => site.demo?'Fictional store':site.runs[0].pages[0].url

export function SavedSites({history}) {
  const entries = Object.entries(history.sites).sort((a,b)=>b[1].runs[0].at-a[1].runs[0].at)
  if (!entries.length) return null
  return <section className="library">
    <b>{history.remote.account?'Account and browser':'On this browser'}</b><h2>Report history</h2>
    {entries.map(([id,site])=>{
      const [last,prior] = site.runs
      const count = prior && changes(last,prior,site.runs.slice(2)).regressions
      return <button key={id} className="spread saved-site" onClick={()=>history.view(id)}>
        <span>{label(site)}<small>{site.id?'Account':'Browser'} · {stamp(last.at)} · {site.runs.length} saved {site.repeat && '· '+site.repeat}</small></span>
        <span>{rating(last)}{!!count && <small className="no">{count} regressed</small>}</span><ArrowRight/>
      </button>
    })}
  </section>
}

function Comparison({run,prior,older}) {
  if (!prior) return <section className="comparison"><b>Baseline</b><p>First retained report. The next assessment will show what changed.</p></section>
  const {diffs,delta,regressions,fixed} = changes(run,prior,older)
  return <section className="comparison">
    <b>Since {stamp(prior.at)}</b>
    <h2>{regressions} {regressions===1?'regression':'regressions'} · {fixed} fixed
      {delta!==null && <span>{delta===0?'Score unchanged':(delta>0?'+':'')+delta+' points'}</span>}</h2>
    {delta===null && <p>Coverage or source changed. The overall scores aren’t directly comparable.</p>}
    {!diffs.length && <p>No changes in checks, page footprint or imported measurements.</p>}
    <ul>{diffs.map(({url,kind,detail},i)=><li key={i}>
      <strong className={kind==='Fixed'?'yes':['Unreadable','Regression'].includes(kind)?'no':''}>{kind}</strong>
      <span>{new URL(url).pathname} · {detail}</span>
    </li>)}</ul>
  </section>
}

export function Archive({history,start,children}) {
  const {site,position,select,running,active,schedule,remove,rerun} = history
  const run = site.runs[position]
  const manual = !site.demo && !canRepeat(site.runs[0])
  return <>
    <div className="archive-nav spread">
      <button onClick={()=>start('')}><ArrowLeft/>All sites</button>
      {site.preview?<small>Fictional releases · Unsaved</small>:<button onClick={remove}><Trash2/>Delete history</button>}
    </div>
    <b>{site.preview?'Demo':site.id?'Account':'Browser'} · Report history</b>
    <h1 className="site-heading">{label(site)}</h1>
    <div className="monitor">
      <div className="spread">
        <label>{site.preview?'Sample releases':'Saved reports'}
          <select value={position} onChange={e=>select(Number(e.target.value))}>
            {site.runs.map((r,i)=><option key={i} value={i}>{i===0?'Latest':'#'+(site.runs.length-i)} · {stamp(r.at)} · {rating(r)}</option>)}
          </select>
        </label>
        {site.id ? <button onClick={history.remote.refresh}>Refresh reports</button> : manual ? <button onClick={()=>start(run.pages[0].url)}>Use fresh files</button> :
          <button className="primary" onClick={rerun} disabled={!!running}><RotateCw/>{running===active?'Checking…':site.demo?'Simulate next release':'Run again'}</button>}
      </div>
      {!site.id && !site.preview && history.remote.account && <button disabled={history.remote.busy}
        onClick={()=>history.remote.copy(run.pages,history.view)}>Save to account</button>}
      {!site.id && !site.preview && history.remote.enabled && !history.remote.account && <p><a href="./#/sign-in">Sign in</a> to save a copy across devices.</p>}
      {site.id ? <>
        <p>Private copy for {history.remote.account.email}. Browser history stays separate.</p>
        {(site.canSchedule || site.repeat) && <label>Server checks
          <select value={site.repeat} disabled={history.remote.busy} onChange={e=>schedule(e.target.value)}>
            <option value="">Off</option>{site.canSchedule && Object.keys(periods).map(key=><option key={key}>{key}</option>)}
          </select>
        </label>}
        {site.next && <p>{site.retrying?'Retry':'Next server check'} · {stamp(site.next)}</p>}
      </> : site.demo ? <p>Switch between two fictional releases to see fixes and regressions. No website is contacted.</p> :
        manual ? <p>File-based assessments require fresh uploads. Automatic checks are off.</p> :
        <>
          <label>Repeat checks
            <select value={site.repeat} onChange={e=>schedule(e.target.value)}>
              <option value="">Off</option>{Object.keys(periods).map(key=><option key={key}>{key}</option>)}
            </select>
          </label>
          <p>By enabling repeats you confirm permission to recheck the latest report’s URLs. Keep this checker open. If closed, one overdue check runs when you return. A new manual baseline turns repeats off.</p>
          {site.next && <strong>Next check · {stamp(site.next)}</strong>}
        </>}
    </div>
    <TrendView key={active} history={history}/>
    <p className="timestamp">{run.trigger} · {stamp(run.at)} · {position?'Historical report':'Latest report'}</p>
    <Comparison run={run} prior={site.runs[position+1]} older={site.runs.slice(position+2)}/>
    <NextSteps runs={site.runs} position={position}/>
    {children(run.pages,site.demo)}
  </>
}
