import React, { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Globe, FileCheck2, Search, ArrowRight, LockKeyhole, LoaderCircle, Download, Send, EyeOff, CheckCircle2, CircleAlert, ListChecks, Coins, ExternalLink } from 'lucide-react'
import './live-review.css'
import { CloudTrace } from './CloudTrace.jsx'
import { HowItWorks } from './motion-kit'

const api = 'https://kp-live-demo.live-demo-service.workers.dev'

function readReport(markdown) {
  const sections = { scope: [], observations: [], leads: [], actions: [], limitations: [], context: [] }
  let current = 'scope'
  for (const sourceLine of String(markdown || '').split('\n')) {
    const line = sourceLine.trim()
    if (!line) continue
    const heading = line.match(/^#{1,4}\s+(.+)$/)
    if (heading) {
      const title = heading[1].toLowerCase()
      current = title.includes('observ') ? 'observations' : title.includes('lead') ? 'leads' : title.includes('defensive') || title.includes('recommend') ? 'actions' : title.includes('limit') ? 'limitations' : title.includes('threat') || title.includes('context') ? 'context' : title.includes('scope') ? 'scope' : current
      continue
    }
    if (/^[-*]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const indent = sourceLine.match(/^\s*/)?.[0].length || 0
      const item = line.replace(/^(?:[-*]\s+|\d+[.)]\s+)/, '').replace(/^\s*[-*]\s+/, '')
      if (current === 'actions' && indent > 0 && sections.actions.length) {
        const parent = sections.actions.at(-1)
        if (typeof parent === 'string') sections.actions[sections.actions.length - 1] = { text: parent, details: [item] }
        else parent.details.push(item)
      } else sections[current].push(current === 'actions' ? { text: item, details: [] } : item)
    } else if (line !== '---') {
      const previous = sections[current].at(-1)
      if (current === 'actions' && line.endsWith(':')) sections.actions.push({ text: line.replace(/:$/, ''), details: [] })
      else if (current === 'actions' && !previous) sections.actions.push({ text: line, details: [] })
      else if (typeof previous === 'string' && !line.startsWith('**')) sections[current][sections[current].length - 1] += ' ' + line
      else if (current === 'actions' && previous && !line.startsWith('**')) previous.details.push(line)
      else sections[current].push(line)
    }
  }
  return sections
}

function ReportText({ text }) {
  return String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    return <React.Fragment key={index}>{part}</React.Fragment>
  })
}

function ReportSection({ title, items, icon: Icon, tone = '' }) {
  if (!items.length) return null
  return <section className={'hp-report-card ' + tone}>
    <div className="hp-report-card-title"><span><Icon size={17}/></span><h3>{title}</h3></div>
    <ul>{items.map((item, index) => <li key={index}><ReportText text={typeof item === 'string' ? item : item.text}/>
      {typeof item !== 'string' && item.details.length > 0 && <details className="hp-report-item-detail"><summary>View context and verification checks</summary><ul>{item.details.map((detail, detailIndex) => <li key={detailIndex}><ReportText text={detail}/></li>)}</ul></details>}
    </li>)}</ul>
  </section>
}

function ReviewReport({ markdown, onDownload }) {
  const sections = readReport(markdown)
  const observations = sections.observations
  const leads = sections.leads
  const actions = sections.actions
  return <section className="hp-report hp-report-enter" aria-labelledby="hp-report-title">
    <header className="hp-report-header">
      <div><p className="hp-report-kicker"><ShieldCheck size={15}/> HackerProof · Defensive review</p><h2 id="hp-report-title">Review report</h2><p>One page scanned. Check the leads with your team.</p></div>
      <button className="hp-report-download" onClick={onDownload}><Download size={16}/> Download report</button>
    </header>
    <div className="hp-report-ready"><span><CheckCircle2 size={16}/></span><strong>Ready for human review</strong><i aria-hidden="true"/></div>
    <div className="hp-report-summary" aria-label="Report summary">
      <div><span>Pages</span><strong>{1}</strong><small>scanned</small></div>
      <div className={leads.length ? 'has-leads' : ''}><span>Review leads</span><strong>{leads.length}</strong><small>to verify</small></div>
      <div><span>Next steps</span><strong>{actions.length}</strong><small>suggested</small></div>
    </div>
    <div className="hp-report-grid">
      <ReportSection title="What we observed" items={observations.length ? observations : sections.scope} icon={CheckCircle2}/>
      <ReportSection title="Review leads" items={leads} icon={CircleAlert} tone="is-lead"/>
      <ReportSection title="Recommended next steps" items={actions} icon={ListChecks} tone="is-action"/>
    </div>
    <details className="hp-report-limits"><summary>Scope and important limits</summary>
      {[...sections.limitations, ...sections.context].map((item, index) => <p key={index}><ReportText text={item}/></p>)}
      {sections.scope.map((item, index) => <p key={'scope-' + index}><ReportText text={item}/></p>)}
      <p>These automated review leads are not confirmed vulnerabilities. A human should verify them before making changes.</p>
    </details>
  </section>
}

function suggestedPages(evidence, currentUrl) {
  if (!evidence?.frames?.length || !currentUrl) return []
  let origin
  try { origin = new URL(currentUrl).origin } catch { return [] }
  const found = new Map()
  for (const frame of evidence.frames) for (const link of frame.links || []) {
    try {
      const target = new URL(link.href)
      if (target.origin !== origin || target.pathname === new URL(currentUrl).pathname || target.username || target.password) continue
      target.hash = ''
      const href = target.href
      if (!found.has(href)) found.set(href, { href, label: (link.text || target.pathname).trim().slice(0, 90) || target.pathname, path: target.pathname })
    } catch {}
  }
  return [...found.values()].slice(0, 5)
}

function NextPageReviews({ pages, remaining, limit, onReview }) {
  if (!pages.length) return <section className="hp-next-pages" aria-labelledby="hp-next-pages-title">
    <div className="hp-next-pages-head"><div><p className="hp-report-kicker"><Globe size={14}/> CONTINUE ON THIS SITE</p><h2 id="hp-next-pages-title">Review another page</h2></div><CreditBadge remaining={remaining} limit={limit}/></div>
    <p className="hp-next-pages-empty">No other pages were found here. Enter another public HTTPS page you’re allowed to review above.</p>
  </section>
  return <section className="hp-next-pages" aria-labelledby="hp-next-pages-title">
    <div className="hp-next-pages-head"><div><p className="hp-report-kicker"><Globe size={14}/> KEEP EXPLORING</p><h2 id="hp-next-pages-title">Review another page</h2><p>Choose a page found during the review. Each page uses 1 credit.</p></div><CreditBadge remaining={remaining} limit={limit}/></div>
    {remaining === 0 ? <div className="hp-credits-empty" role="status"><div><strong>You’re out of demo credits</strong><p>Sign in to see available plans and continue reviewing pages.</p></div><a href="#/sign-in">Sign in and view plans <ArrowRight size={16}/></a><small>Account sign-in and plan checkout must be enabled for this public demo before visitors can purchase credits.</small></div> : <div className="hp-next-page-list">
      {pages.map(page => <article className="hp-next-page" key={page.href}><div className="hp-next-page-copy"><span className="hp-next-page-icon"><ExternalLink size={17}/></span><div><strong>{page.label}</strong><code>{page.path}</code></div></div><button disabled={remaining === null} onClick={() => onReview(page.href)}><span>Review page</span><small className="hp-next-page-cost">1 credit</small><ArrowRight size={16}/></button></article>)}
      <p className="hp-credit-note">Each completed page review uses 1 credit.</p>
    </div>}
  </section>
}

// The allowance comes from /quota. Nothing here assumes how many credits a browser gets.
function CreditBadge({ remaining, limit }) {
  return <div className="hp-credit-badge" aria-live="polite"><Coins size={16}/><span><strong>{remaining === null ? 'Checking…' : `${remaining} ${remaining === 1 ? 'credit' : 'credits'} left`}</strong><small>{limit ? `${limit} per 24 hours · ` : ''}1 credit per page</small>
    {limit > 0 && remaining !== null && <span className="hp-credit-meter" aria-hidden="true"><i style={{ width: Math.min(100, remaining / limit * 100) + '%' }}/></span>}</span></div>
}

function ScanArt() {
  return <svg className="hp-scan-art" viewBox="0 0 320 190" aria-hidden="true">
    <rect className="art-shadow" x="30" y="26" width="220" height="150"/>
    <rect className="art-page" x="20" y="16" width="220" height="150"/>
    <path d="M20 40h220" />
    {[32, 43, 54].map(x => <circle key={x} cx={x} cy="28" r="3"/>)}
    {[[36, 58, 120], [36, 74, 168], [36, 90, 92], [36, 118, 150], [36, 134, 110]].map(([x, y, width], i) =>
      <rect key={y} className="art-line" style={{ '--i': i }} x={x} y={y} width={width} height="7"/>)}
    <rect className="art-scan" x="20" y="42" width="220" height="3"/>
    <path className="art-link" d="M240 92h44v-44M240 122h56v30"/>
    <g className="art-node"><circle cx="284" cy="40" r="17"/><path d="M276 40l6 6 11-12"/></g>
    <g className="art-node art-node-late"><circle cx="296" cy="164" r="17"/><path d="M296 155v11M296 172v1"/></g>
  </svg>
}

function normalizeWebsiteAddress(value) {
  const input = value.trim()
  if (!input) throw new Error('Enter a public website address.')
  let parsed
  try { parsed = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`) }
  catch { throw new Error('Enter a valid website address, such as getyourguide.com.') }
  if (parsed.protocol === 'http:') parsed.protocol = 'https:'
  if (parsed.protocol !== 'https:') throw new Error('Use a public HTTPS website address.')
  return parsed.href
}

export function PublicLanding() {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  const [evidence, setEvidence] = useState(null)
  const [consent, setConsent] = useState(false)
  const [analysisBusy, setAnalysisBusy] = useState(false)
  const [remaining, setRemaining] = useState(null)
  const [quota, setQuota] = useState({ available: true, resetAt: null })
  const [session, setSession] = useState(() => localStorage.getItem('live-demo-session') || '')
  const [events, setEvents] = useState([])
  const traceRef = useRef(null)
  const reportRef = useRef(null)
  useEffect(() => {
    if (busy === 'review') traceRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  }, [busy])
  useEffect(() => {
    if (result) reportRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  }, [result])

  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1))
    const token = params.get('demo_session')
    if (token) {
      localStorage.setItem('live-demo-session', token)
      history.replaceState(null, '', './#/live-review')
      setSession(token)
      return
    }
    const stored = localStorage.getItem('live-demo-session')
    if (stored) {
      setSession(stored)
      return
    }
    const returnTo = location.origin + location.pathname + '?live-review=1'
    location.replace(api + '/session?return=' + encodeURIComponent(returnTo))
  }, [])

  useEffect(() => {
    if (!session) return
    fetch(api + '/quota?app=hackerproof', { headers: { Authorization: 'Bearer ' + session } })
      .then(r => r.json()).then(q => { setRemaining(q.remaining); setQuota(q) }).catch(() => {})
  }, [session])

  async function call(path, body) {
    if (!session) {
      location.href = api + '/session?return=' + encodeURIComponent(location.origin + location.pathname + '?live-review=1')
      throw new Error('Opening a private demo session.')
    }
    const r = await fetch(api + path, { method: 'POST', headers: {
      Authorization: 'Bearer ' + session, 'Content-Type': 'application/json'
    }, body: JSON.stringify(body) })
    const data = await r.json()
    if (!r.ok) throw new Error(data.error || 'The request could not be completed.')
    return data
  }

  async function runCloudReview(targetUrl = url) {
    if (!session) throw new Error('Start a demo session first.')
    setEvents([])
    setEvidence(null); setConsent(false); setResult('')
    const response = await fetch(api + '/browser-review', {
      method: 'POST', headers: { Authorization: 'Bearer ' + session, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: targetUrl })
    })
    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || 'Cloud review could not start.')
    }
    const reader = response.body.getReader(), decoder = new TextDecoder()
    let buffer = '', finished = false
    try {
      while (true) {
        const { value, done } = await reader.read()
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done })
        const lines = buffer.split('\n'); buffer = lines.pop()
        for (const line of lines) {
          if (!line.trim()) continue
          const event = JSON.parse(line)
          setEvents(previous => [...previous, event])
          if (event.type === 'error') throw new Error(event.message)
          if (event.type === 'collected') {
            finished = true; setEvidence(event.evidence); setRemaining(event.remaining)
          }
        }
        if (done) break
      }
    } finally { await reader.cancel().catch(() => {}) }
    if (!finished) throw new Error('The cloud review ended before the evidence was ready.')
  }

  async function analyzeCollected() {
    if (!evidence || !consent || analysisBusy) return
    setAnalysisBusy(true); setError('')
    try {
      const data = await call('/browser-analyze', { url, consent: true, context: evidence.analysisContext })
      setResult(data.result)
    } catch (e) { setError(e.message) }
    finally { setAnalysisBusy(false) }
  }

  async function run(step, targetUrl = url) {
    setError(''); setBusy(step)
    try {
      const normalizedUrl = normalizeWebsiteAddress(targetUrl)
      setUrl(normalizedUrl)
      await runCloudReview(normalizedUrl)
    } catch (e) {
      const message = /execution context was destroyed|most likely because of a navigation/i.test(e.message)
        ? 'The page changed while loading. Try again or use a more stable public page link.' : e.message
      setError(message)
    }
    finally {
      setBusy('')
      if (step === 'review' && session) {
        fetch(api + '/quota?app=hackerproof', { headers: { Authorization: 'Bearer ' + session } })
          .then(r => r.json()).then(q => { setRemaining(q.remaining); setQuota(q) }).catch(() => {})
      }
    }
  }

  function reviewLinkedPage(targetUrl) {
    setUrl(targetUrl)
    setError('')
    setConsent(false)
    setEvidence(null)
    setResult('')
    run('review', targetUrl)
  }

  function editWebsiteAddress(value) {
    setUrl(value)
    setResult(''); setEvidence(null); setConsent(false); setError(''); setEvents([])
  }

  function download() {
    const blob = new Blob([result], { type: 'text/plain' })
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = href; a.download = 'hackerproof-review.txt'; a.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  const stepNow = result ? 3 : evidence ? 2 : busy === 'review' ? 1 : 0

  return <div className="public hp-public">
    <header className="hp-public-header"><nav>
      <a className="hp-public-brand" href="./"><span><ShieldCheck size={23}/></span>HackerProof</a>
      <span className="hp-public-links"><a className="hp-public-link" href="#/architecture">Architecture</a><a className="hp-public-link" href="./">Back to homepage <ArrowRight size={16}/></a></span>
    </nav></header>
    <main className="hp-public-main">
      <section className="hp-public-hero">
        <div><p className="hp-public-eyebrow"><ShieldCheck size={15}/> Website evidence review</p>
          <h1><span>Review</span> <span>your</span> <span>website.</span></h1>
          <p>Review a public page you control, see what was checked, and get clear next steps.</p></div>
        <ScanArt/>
      </section>
      <div className="hp-public-grid">
        <section className="hp-public-card">
          <div className="hp-public-cardhead"><Globe size={21}/><div><h2>Start a website review</h2><p>Enter a public page you own or have permission to review.</p></div></div>
          <label htmlFor="hp-url">Website address</label>
          <input id="hp-url" type="url" placeholder="https://example.com" value={url} disabled={!!busy} onChange={e => editWebsiteAddress(e.target.value)}/>
          <p className="hp-public-hint">Public HTTPS pages only · 1 credit per page</p>
          <CreditBadge remaining={remaining} limit={quota.limit}/>
          <button className="hp-start-review" disabled={!url || !session || remaining === null || !!busy || remaining === 0 || !quota.available} onClick={() => run('review')}><span>Review this page</span><span className="hp-button-cost">1 credit</span><ArrowRight size={16}/></button>
          {remaining === 0 && <div className="hp-credits-empty hp-credits-start" role="status"><div><strong>No demo credits remain</strong><p>Sign in to see available plans and continue reviewing.</p></div><a href="#/sign-in">Sign in and view plans <ArrowRight size={16}/></a><small>Account sign-in and plan checkout are not enabled on this public demo yet.</small></div>}
          {busy && <div className="hp-public-progress" role="status"><LoaderCircle size={19}/>{busy === 'review' ? 'Collecting public page evidence in the cloud…' : 'Checking verification details…'}</div>}
          {error && <p role="alert" className="hp-public-error">{error}</p>}
          {!quota.available && <p role="status" className="hp-public-error">Live capacity is currently exhausted.{quota.resetAt ? ' Next slot opens around ' + new Date(quota.resetAt).toLocaleString() + '.' : ' Please return later.'} <button onClick={() => location.reload()}>Refresh availability</button></p>}
          <p className="hp-public-hint">No ownership file needed. You approve what is sent for AI analysis.</p>
        </section>
        <aside className="hp-public-card hp-public-steps" data-step={stepNow}>
          <h2>Review steps</h2>
          {[[LockKeyhole,'Choose a public page','Use a page you own or have permission to review.'],
            [Search,'Review the page','A read-only visit to public content.'],
            [FileCheck2,'Get your report','Approve the summary before AI review.']].map(([Icon,title,text], index) =>
            <div className="hp-public-step" key={title} data-state={index < stepNow ? 'done' : index === stepNow ? 'current' : 'next'} aria-current={index === stepNow ? 'step' : undefined} style={{ '--i': index }}><span><Icon size={19}/></span><div><h3>{title}</h3><p>{text}</p></div></div>)}
          <p className="hp-public-hint">This review does not certify a site’s security.</p>
        </aside>
      </div>
      <div ref={traceRef} className="trace-anchor"><CloudTrace events={events} running={busy === 'review'} analyzing={analysisBusy} reported={Boolean(result)} onRetry={() => run('review')}/></div>
      {evidence && <section className="hp-review-consent" aria-labelledby="hp-consent-title">
        <div className="hp-consent-heading"><div><p className="hp-report-kicker"><ShieldCheck size={15}/> YOUR DATA, YOUR CHOICE</p><h2 id="hp-consent-title">Create your report</h2><p>Gemini gets security checks and counts. Page content and source files stay private.</p></div><span className="hp-consent-lock"><LockKeyhole size={20}/></span></div>
        <details className="hp-consent-details"><summary>See exactly what is shared</summary><div className="hp-consent-data-grid">
          <div className="hp-consent-data"><h3><Send size={16}/> Shared for analysis</h3><ul><li>Security header checks and resource counts</li><li>Broad route and form categories</li><li>Names of fixed-rule code signals, if found</li></ul></div>
          <div className="hp-consent-data hp-consent-private"><h3><EyeOff size={16}/> Kept private</h3><ul><li>Page text and screenshots</li><li>Raw HTML, CSS, JavaScript, and file contents</li><li>Full links, form values, and secrets</li></ul></div>
        </div></details>
        <div className="hp-consent-bottom">
          <label className="hp-consent-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/><span>Send these security signals to Gemini for review.</span></label>
          <div className="hp-consent-action"><p>Google Cloud processes the summary under its <a href="https://cloud.google.com/terms/service-terms" target="_blank" rel="noreferrer">current service terms</a>.</p>
            <button disabled={!consent || analysisBusy} onClick={analyzeCollected}>{analysisBusy ? <><LoaderCircle size={16}/> Creating report…</> : <>Generate defensive report <ArrowRight size={16}/></>}</button></div>
        </div>
      </section>}
      {result && <div ref={reportRef}><ReviewReport markdown={result} onDownload={download}/><NextPageReviews pages={suggestedPages(evidence, url)} remaining={remaining} limit={quota.limit} onReview={reviewLinkedPage}/></div>}
      <HowItWorks/>
    </main>
  </div>
}
