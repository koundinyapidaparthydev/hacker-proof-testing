import React,{useState} from 'react'
import {timeline,priorities} from './trends'
import {Bell,ChevronRight} from 'lucide-react'

const date=at=>new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const name=url=>new URL(url).pathname==='/'?'Homepage':new URL(url).pathname
const alertsKey='hp:page-alerts:muted'
export function TrendView({history}) {
  const {site,select,position}=history
  const [muted,mute]=useState(()=>{try{return localStorage.getItem(alertsKey)==='1'}catch{return false}})
  const [seen,mark]=useState(null)
  const [warning,warn]=useState('')
  const runs=site.runs
  const points=timeline(runs)
  const latest=points[0]
  if(points.length<2)return null
  function toggle(){
    try {
      if(muted)localStorage.removeItem(alertsKey)
      else localStorage.setItem(alertsKey,'1')
      warn('')
    }catch{warn('This preference lasts only until you close the page.')}
    mute(!muted)
  }
  const show=!muted && latest.at!==seen && (latest.regressions>0||latest.failed>0)
  return <section className="trend" aria-label="Score history">
    <div className="spread"><b>Score history · {points.length} runs</b>
      <button aria-pressed={!muted} onClick={toggle}><Bell/>Alerts {muted?'off':'on'}</button>
    </div>
    {warning && <p>{warning}</p>}
    <div className="bars">{points.slice(0,12).reverse().map(point=>{
      const desc=[date(point.at),point.score===null?'Unrated':point.score+' of 100',
        point.failed+' unreadable',point.regressions+' regressed',point.fixed+' fixed'].join(' · ')
      return <button key={point.index} aria-label={desc} title={desc} aria-pressed={position===point.index} onClick={()=>select(point.index)}>
        <span>{point.score??'—'}</span>
        <i style={{height:(point.score||2)*.58+'px'}}/>
        <small>#{points.length-point.index}</small>
      </button>
    })}</div>
    <p>Choose a run to see its report. Bars show up to 12 recent scores. {points.some((p,i)=>i<points.length-1&&!p.comparable)&&'Coverage varies between runs.'}</p>
    {show && <div className="change-alert" role="status"><div>
      <strong>Latest check needs attention</strong>
      <div>{latest.regressions} newly failing · {latest.failed} unreadable</div>
    </div><button onClick={()=>{select(0);mark(latest.at)}}>{position?'View latest':'Acknowledge'}</button></div>}
  </section>
}

export function NextSteps({runs,position}){
  const tasks=priorities(runs[position],runs[position+1],runs.slice(position+2))
  if(!tasks.length)return null
  return <section className="next-steps">
    <b>Recommended next steps</b>
    {tasks.slice(0,3).map(task=><div key={task.url+task.title}>
      <ChevronRight/><div><strong>{name(task.url)} · {task.title}</strong>{task.regressed&&<small> Newly failing</small>}
      <p>{task.tip}</p></div></div>)}
  </section>
}
