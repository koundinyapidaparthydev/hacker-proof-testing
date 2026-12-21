import React, {useEffect,useState} from 'react'
import {labels,summarize} from './review'
import {decisionChanges,priorLimit,evidenceTime} from './review-history'
import {Report} from './ui'

const when = time => new Date(time).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'medium'})
export function ReviewReports({review,api,account,readonly,close}) {
  const [history,setHistory] = useState(account ? null : review.history || [])
  const [position,select] = useState(0)
  const [error,warn] = useState('')
  useEffect(()=>{
    if (!account || readonly) return
    let mounted=true
    api('/api/reviews/'+review.id+'/history').then(data=>{
      if (!mounted) return
      if (data.version!==review.version) warn('This assessment changed. Reload to compare the latest report.')
      else setHistory(data.history)
    }).catch(err=>{if(mounted)warn(err.message)})
    return ()=>{mounted=false}
  },[review.id,review.version,account,readonly,api])
  const selected = history?.[position-1]
  const prior = history?.[position]
  const report = selected ? {...review,records:selected.records} : review
  const changes = prior && decisionChanges(report,{...review,records:prior.records})
  const picker = !readonly && <div className="no-print report-picker">
    {error ? <p role="alert">{error}</p> : !history ? <p>Loading report history…</p> : <>
      <label>Report history
        <select value={position} onChange={event=>select(Number(event.target.value))}>
          <option value="0">Current report</option>
          {history.map((item,i)=><option value={i+1} key={i}>{i+1} save{i?'s':''} ago · {when(item.at)}</option>)}
        </select>
      </label>
      <small>Up to {priorLimit} previous versions include saved notes. Only current decisions are shared for review.</small>
    </>}
  </div>
  return <Report review={report} summary={summarize(report)} close={close} picker={picker} at={selected?.at}>
    {selected && <p><strong>Historical report · {when(selected.at)}</strong></p>}
    {prior ? <div className="hint review-diff">
      <b>Changes since {when(prior.at)}</b>
      {changes.map(change=><div key={change.id}>{change.title} · {change.from===change.to ?
        'Evidence updated' : labels[change.from]+' → '+labels[change.to]}</div>)}
    </div> : history && <p>{selected ? 'Earliest retained version.' : Object.keys(review.records).length ?
      'First report saved '+when(evidenceTime(review))+'. Your next edit will show what changed.' : 'Save a decision to start report history.'}</p>}
  </Report>
}
