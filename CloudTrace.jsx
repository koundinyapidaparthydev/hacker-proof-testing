import React, { useState } from 'react'
import { Activity, Check, ChevronRight, Eye, Globe, Layers, LoaderCircle, Monitor, ScanLine } from 'lucide-react'

const stages = [
  ['launch', 'Cloud browser', 'Start an isolated browser session'],
  ['load', 'Page loading', 'Render the verified public page'],
  ['scroll', 'Scroll & collect', 'Capture visible sections and page structure'],
  ['analysis', 'Evidence analysis', 'Summarize observations with Gemini']
]

export function CloudTrace({ events, running }) {
  const [selected, setSelected] = useState(null)
  if (!events.length && !running) return null
  const frames = events.filter(e => e.type === 'frame')
  const current = events.filter(e => e.type === 'stage').at(-1)?.stage || 'launch'
  const active = current === 'analysis' ? 3 : frames.length ? 2 : current === 'load' ? 1 : 0
  const frame = frames[selected ?? frames.length - 1]
  const done = events.some(e => e.type === 'result')
  const failed = events.some(e => e.type === 'error')
  const headings = new Set(frames.flatMap(f => f.headings.map(h => h.text).filter(Boolean))).size
  const links = new Set(frames.flatMap(f => f.links.map(l => l.href))).size
  return <section className="cloud-trace" aria-label="Cloud review activity">
    <div className="trace-top">
      <div><p className="trace-eyebrow"><Activity size={15}/> Cloud browser session</p>
        <h2>{done ? 'Collection complete' : failed ? 'Collection stopped' : 'Live evidence collection'}</h2></div>
      <span className={'trace-status ' + (running ? 'is-live' : '')}>{running ? 'Live' : done ? 'Complete' : 'Stopped'}</span>
    </div>
    <div className="trace-grid">
      <div className="trace-visual">
        <div className="trace-window"><span className="trace-dots"><i/><i/><i/></span><span><Globe size={13}/> Public page preview</span></div>
        <div className="trace-screen">
          {frame ? <img src={'data:image/jpeg;base64,' + frame.image} alt={'Cloud browser screenshot at scroll position ' + frame.step}/> :
            <div className="trace-empty"><ScanLine size={34}/><span>Waiting for the first viewport</span></div>}
          {running && <div className="trace-scan" aria-hidden="true"/>}
        </div>
        <div className="trace-frames" aria-label="Captured scroll positions">
          {frames.map((f, i) => <button key={i} aria-pressed={frame === f} onClick={() => setSelected(i)}>View {f.step}</button>)}
          {selected !== null && <button onClick={() => setSelected(null)}>Follow live</button>}
        </div>
      </div>
      <div className="trace-activity">
        <h3><Layers size={17}/> Review activity</h3>
        <ol>{stages.map(([key, title, desc], i) => <li key={key} className={done || i < active ? 'complete' : i === active ? 'current' : ''}>
          <span className="trace-marker">{done || i < active ? <Check size={15}/> : i === active && running ? <LoaderCircle size={15}/> : i + 1}</span>
          <div><strong>{title}</strong><small>{desc}</small></div>
        </li>)}</ol>
      </div>
    </div>
    <div className="trace-stats" aria-live="polite">
      {[[Monitor,frames.length,'Viewports'],[Eye,headings,'Unique headings'],[Globe,links,'Unique links']].map(([Icon,n,label]) =>
        <div key={label}><Icon size={18}/><strong>{n}</strong><span>{label}</span></div>)}
    </div>
    {frame && <div className="trace-detail"><h3>Current viewport evidence</h3>
      <p>{frame.viewport.width} × {frame.viewport.height} · Scroll position {frame.y}px · {frame.images} images · {frame.missingAlt} without alt text</p>
      {frame.text && <p>{frame.text}</p>}
      {frame.links.length > 0 && <details><summary>Links in this viewport ({frame.links.length})</summary><ul>{frame.links.map((l,i) => <li key={i}>{l.text || 'Unlabelled link'} · {l.href}</li>)}</ul></details>}
      {frame.headings.length > 0 && <ul>{frame.headings.map((h,i) => <li key={i}><ChevronRight size={14}/><b>{h.level}</b> {h.text}</li>)}</ul>}
    </div>}
    <p className="trace-note">Read-only public page review. Up to five desktop scroll positions. Screenshots stay in this browser session.</p>
  </section>
}
