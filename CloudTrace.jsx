import React, { useEffect, useRef, useState } from 'react'
import { Activity, Check, ChevronRight, Eye, FileCode2, Globe, LoaderCircle, Monitor, ScanLine, ShieldAlert, FileText, Network, Braces, Image as ImageIcon, CircleAlert } from 'lucide-react'

const stages = [
  ['launch', 'Browser'],
  ['load', 'Page'],
  ['scroll', 'Evidence'],
  ['analysis', 'Review']
]

const sourceLabels = {
  'possible-secret-in-public-source': 'Possible secret-like value in public source',
  'dynamic-code-execution-pattern': 'Dynamic code execution pattern',
  'html-string-insertion-pattern': 'HTML string insertion pattern',
  'wildcard-message-target-pattern': 'Wildcard message target pattern',
  'source-map-reference': 'Source map reference'
}

const frameSource = frame => frame.previewDataUrl || ('data:image/jpeg;base64,' + frame.image)

// Plain-language history of the events already received. Nothing is simulated.
function ActivityLog({ events, running, analyzing, reported }) {
  const lines = events.map(event =>
    event.type === 'stage' ? event.message
    : event.type === 'frame' ? `Captured view ${event.step} of up to ${event.total || 5}`
    : event.type === 'inventory' ? `Listed ${event.assets?.length ?? 0} page resources`
    : event.type === 'collected' ? 'Evidence ready for your approval'
    : event.type === 'error' ? 'Review stopped'
    : null).filter(Boolean)
  if (analyzing) lines.push('Writing the defensive report from the approved summary')
  if (reported) lines.push('Report ready for human review')
  if (!lines.length) lines.push('Opening a private review session')
  const failed = events.some(event => event.type === 'error')
  const list = useRef(null)
  useEffect(() => { list.current.scrollTop = list.current.scrollHeight }, [lines.length])
  return <div className="trace-log">
    <h3>Activity</h3>
    <ol ref={list} tabIndex="0" role="log" aria-label="Review activity">{lines.map((line, index) => {
      const latest = index === lines.length - 1
      return <li key={index} className={latest ? (failed ? 'is-failed' : (running || analyzing) ? 'is-latest is-working' : '') : ''}>{line}</li>
    })}</ol>
  </div>
}

function ResourceCount({ icon: Icon, label, count }) {
  if (!count) return null
  return <div className="trace-resource-card"><span className="trace-resource-icon"><Icon size={17}/></span><strong>{count}</strong><span>{label}</span></div>
}

function CloudPipeline({ active, live, done, failed, collected }) {
  const labels = {
    launch: 'Starting browser',
    load: 'Opening page',
    scroll: 'Capturing evidence',
    analysis: collected ? 'Evidence ready' : 'Preparing review'
  }
  const step = failed ? 'Scan stopped' : done ? 'Report ready' : labels[stages[Math.min(active, 3)][0]]
  return <div className={'trace-pipeline' + (live ? ' is-running' : '') + (failed ? ' has-failed' : '')} aria-label={'Cloud workflow: ' + step}>
    <div className="trace-pipeline-head"><span className="trace-pipeline-orbit" aria-hidden="true"><i/><i/><i/></span><div><span className="trace-pipeline-kicker">CLOUD WORKFLOW</span><strong key={step} className="trace-step-label">{step}</strong></div><span className={'trace-pipeline-live' + (live ? ' is-live' : '')}>{done ? 'READY' : failed ? 'STOPPED' : live ? 'LIVE' : collected ? 'READY' : 'IDLE'}</span></div>
    <div className="trace-pipeline-track" role="list" aria-label="Review stages">
      <span className="trace-pipeline-rail" aria-hidden="true"><i style={{ '--trace-progress': `${done ? 100 : Math.max(0, active / 3 * 100)}%` }}/></span>
      {stages.map(([key, title], i) => <div key={key} role="listitem" className={'trace-pipeline-node' + (done || i < active ? ' is-complete' : i === active ? ' is-current' : '')}>
        <span className="trace-pipeline-dot">{done || i < active ? <Check size={13}/> : i === active && live ? <LoaderCircle size={13}/> : <span>{String(i + 1).padStart(2, '0')}</span>}</span>
        <span>{title}</span>
      </div>)}
    </div>
    <div className="trace-pipeline-foot"><span className="trace-pipeline-pulse" aria-hidden="true"/><span>{done ? 'Review ready · human approval' : collected ? 'Evidence stays in this session' : 'Private · read-only'}</span><span className="trace-pipeline-counter">{done ? '4 / 4' : `${Math.min(active + (live ? 1 : 0), 4)} / 4`}</span></div>
  </div>
}

export function CloudTrace({ events, running, analyzing = false, reported = false, onRetry }) {
  const [selected, setSelected] = useState(null)
  if (!events.length && !running) return null
  const frames = events.filter(e => e.type === 'frame')
  const current = events.filter(e => e.type === 'stage').at(-1)?.stage || 'launch'
  const collected = events.some(e => e.type === 'collected')
  const active = reported ? 4 : analyzing || collected ? 3 : current === 'analysis' ? 3 : frames.length ? 2 : current === 'load' ? 1 : 0
  const frame = frames[selected ?? frames.length - 1]
  const done = reported
  const failure = events.find(e => e.type === 'error')
  const isRateLimited = /\b429\b|rate limit exceeded/i.test(failure?.message || '')
  const failed = Boolean(failure)
  const inventory = events.find(e => e.type === 'inventory')
  const headings = new Set(frames.flatMap(f => f.headings.map(h => h.text).filter(Boolean))).size
  const links = new Set(frames.flatMap(f => f.links.map(l => l.href))).size
  return <section className="cloud-trace" aria-label="Cloud review activity">
    <div className="trace-top">
      <div><p className="trace-eyebrow"><Activity size={15}/> Public page scan</p>
        <h2 key={done ? 'done' : collected ? 'collected' : failed ? 'failed' : running ? 'running' : 'idle'} className="trace-heading-enter">{done ? 'Report ready' : collected ? 'Evidence collected' : failed ? 'Scan stopped' : running ? 'Collecting evidence' : 'Page evidence'}</h2></div>
      <span className={'trace-status ' + (running || analyzing ? 'is-live' : '')}>{running ? 'Live' : analyzing ? 'Analyzing' : done ? 'Complete' : collected ? 'Awaiting approval' : 'Stopped'}</span>
    </div>
    {failure && <div className="trace-error" role="alert"><div><strong>{isRateLimited ? 'Cloud browser is temporarily busy' : 'The page review could not finish'}</strong><p>{isRateLimited ? 'The browser provider is limiting new sessions right now. Your page was not reviewed and this attempt did not use a credit. Wait a little, then try again.' : failure.message}</p></div>{onRetry && <button type="button" onClick={onRetry} disabled={running || analyzing}>Try again <ChevronRight size={16}/></button>}</div>}
    <div className="trace-grid">
      <div className="trace-visual">
        <div className="trace-window"><span className="trace-dots"><i/><i/><i/></span><span><Globe size={13}/> Public page preview</span></div>
        <div className="trace-screen">
          {frame ? <img src={frameSource(frame)} alt={'Cloud browser screenshot at scroll position ' + frame.step}/> :
            <>{running && <div className="trace-skeleton" aria-hidden="true"><i/><i/><i/><i/></div>}
              <div className="trace-empty"><span className={'trace-radar' + (running ? ' is-live' : '')} aria-hidden="true"><ScanLine size={34}/></span><span>Waiting for the first viewport</span></div></>}
          {(running || analyzing) && <div className="trace-scan" aria-hidden="true"/>}
        </div>
        <div className="trace-frames" aria-label="Captured scroll positions">
          {frames.map((f, i) => <button key={i} className="trace-thumb" aria-pressed={frame === f} onClick={() => setSelected(i)}><img src={frameSource(f)} alt=""/>View {f.step}</button>)}
          {selected !== null && <button onClick={() => setSelected(null)}>Follow live</button>}
        </div>
      </div>
      <CloudPipeline active={active} live={running || analyzing} done={done} failed={failed} collected={collected}/>
    </div>
    <ActivityLog events={events} running={running} analyzing={analyzing} reported={reported}/>
    <div className="trace-stats" aria-live="polite">
      {[[Monitor,frames.length,'Views'],[Eye,headings,'Headings'],[Globe,links,'Links']].map(([Icon,n,label]) =>
        <div key={label}><Icon size={18}/><strong key={n} className="trace-count-enter">{n}</strong><span>{label}</span></div>)}
    </div>
    {inventory && <details className="trace-inventory-disclosure" open={inventory.sourceReviewSignals.length > 0}>
      <summary><strong>Page signals</strong><span>{inventory.assets.length} resources · {inventory.formSignals.total} forms{inventory.sourceReviewSignals.length ? ` · ${inventory.sourceReviewSignals.length} review lead${inventory.sourceReviewSignals.length === 1 ? '' : 's'}` : ''}</span></summary>
      <div className="trace-inventory">
      <div className="trace-inventory-head"><div><p className="trace-section-kicker">COLLECTION OVERVIEW</p><h3><FileCode2 size={18}/> Page inventory</h3><p>Files loaded by the verified page during this visit.</p></div><div className="trace-total"><strong>{inventory.assets.length}</strong><span>resources</span></div></div>
      <div className="trace-resource-grid">
        <ResourceCount icon={FileText} label="HTML page" count={inventory.counts.HTML}/>
        <ResourceCount icon={Braces} label="Stylesheets" count={inventory.counts.CSS}/>
        <ResourceCount icon={Network} label="Scripts" count={inventory.counts.JavaScript}/>
        <ResourceCount icon={ImageIcon} label="Images" count={inventory.counts.Images}/>
      </div>
      <div className="trace-signal-grid">
        <div className="trace-mini-card"><span className="trace-section-kicker">VISIBLE PAGE</span>
          <strong>{inventory.routeSignals.length ? 'Some common routes were noticed' : 'No common account or service routes noticed'}</strong>
          <p>{inventory.routeSignals.length ? inventory.routeSignals.map(signal => signal.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())).join(' · ') : 'No sign-in, admin, API, upload, or payment links were seen in the captured sections.'}</p>
        </div>
        <div className="trace-mini-card"><span className="trace-section-kicker">PAGE FORMS</span>
          <strong>{inventory.formSignals.total ? `${inventory.formSignals.total} form${inventory.formSignals.total === 1 ? '' : 's'} found` : 'No forms found on this page'}</strong>
          <p>{inventory.formSignals.password} password fields · {inventory.formSignals.fileUpload} upload fields · {inventory.formSignals.externalAction} external form destinations</p>
        </div>
      </div>
      <details className="trace-disclosure"><summary>View sampled files <span>Up to {Math.min(8, inventory.assets.length)} names</span></summary><ul className="trace-assets">{inventory.assets.slice(0, 8).map((asset, i) =>
        <li key={asset.path + asset.kind + i}><code>{asset.path}</code><span>{asset.kind} · HTTP {asset.status}{asset.bytes !== null ? ' · ' + asset.bytes.toLocaleString() + ' bytes' : ''}</span></li>)}</ul></details>
      <div className="trace-guardrails"><ShieldAlert size={17}/><div><strong>Collection safeguards</strong><span>{inventory.inspectedSourceBytes.toLocaleString()} source bytes checked in memory, then discarded. {inventory.skippedSourceFiles} files skipped by limits or fetch rules. {inventory.blockedExternalHostCount} external hosts blocked. Source files and screenshots are not sent to the model.</span></div></div>
      {inventory.sourceReviewSignals.length > 0 && <div className="trace-lead-card"><div className="trace-lead-icon"><CircleAlert size={18}/></div><div><span className="trace-section-kicker">REVIEW LEAD · NEEDS HUMAN REVIEW</span><strong>{inventory.sourceReviewSignals.map(signal => sourceLabels[signal] || 'Source pattern to review').join(' · ')}</strong><p>A pattern match can have a harmless explanation. It is a lead for review, not proof of a security issue.</p></div></div>}
      </div>
    </details>}
    {frame && <div className="trace-detail">
      <div className="trace-detail-head"><div><p className="trace-section-kicker">CAPTURED SECTION</p><h3>What the browser saw</h3></div><span>{frame.viewport.width} × {frame.viewport.height} · View {frame.step}</span></div>
      {frame.headings.length > 0 && <ul className="trace-heading-list">{frame.headings.slice(0, 6).map((h,i) => <li key={i}><span>H{String(h.level).replace(/^H/i, '')}</span>{h.text}</li>)}</ul>}
      {frame.text && <details className="trace-disclosure"><summary>View a short text excerpt</summary><p className="trace-excerpt">{frame.text.slice(0, 420)}{frame.text.length > 420 ? '…' : ''}</p></details>}
      {frame.links.length > 0 && <details className="trace-disclosure"><summary>View links in this section ({frame.links.length})</summary><ul className="trace-assets">{frame.links.slice(0, 12).map((l,i) => <li key={i}><span>{l.text || 'Unlabelled link'}</span><code>{l.href}</code></li>)}</ul></details>}
      <p className="trace-detail-meta">Scroll position {frame.y}px · {frame.images} visible images · {frame.missingAlt} images without alt text</p>
    </div>}
    <p className="trace-note">Read-only review · Up to five page views · Screenshots stay in this session</p>
  </section>
}
