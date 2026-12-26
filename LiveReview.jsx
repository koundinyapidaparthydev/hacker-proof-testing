import React, { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Globe, FileCheck2, Search, ArrowRight, LockKeyhole, LoaderCircle, Download, Send, EyeOff, CheckCircle2, CircleAlert, ListChecks, Coins, ExternalLink } from 'lucide-react'
import './live-review.css'
import { CloudTrace } from './CloudTrace.jsx'
import { HowItWorks } from './motion-kit'

const api = 'https://kp-live-demo.live-demo-service.workers.dev'

function readReport(markdown) {
  const sections = { scope: [], observations: [], leads: [], actions: [], limitations: [], context: [] }
  let current = 'scope', blank = false
  for (const sourceLine of String(markdown || '').split('\n')) {
    const line = sourceLine.trim()
    if (!line) { blank = true; continue }
    const gap = blank
    blank = false
    const heading = line.match(/^#{1,4}\s+(.+)$/)
    if (heading) {
      const title = heading[1].toLowerCase()
      current = title.includes('observ') ? 'observations' : title.includes('lead') ? 'leads' : title.includes('defensive') || title.includes('recommend') ? 'actions' : title.includes('limit') ? 'limitations' : title.includes('threat') || title.includes('context') ? 'context' : title.includes('scope') ? 'scope' : current
      continue
    }
    if (line === '---') continue
    const items = sections[current]
    const previous = items.at(-1)
    const marker = /^(?:[-*]|\d+[.)])\s+/
    if (marker.test(line)) {
      const text = line.replace(marker, '')
      if (previous && sourceLine.match(/^\s*/)[0].length > 1) previous.details.push(text)
      else items.push({ text, details: [], bullet: true })
    } else if (previous && !line.startsWith('**') && !gap) {
      if (previous.details.length) previous.details.push(line)
      else previous.text += ' ' + line
    } else items.push({ text: line, details: [], bullet: false })
  }
  // Lead-in paragraphs and "not observed" notes are context, not findings.
  for (const key of ['observations', 'leads', 'actions']) {
    const list = sections[key]
    sections[key] = list.filter((item, index) => {
      const plain = !item.bullet && !item.text.startsWith('**') && !item.details.length
      const aside = (plain && list.length > 1 && (index === 0 || item.text.endsWith(':'))) || /^\W*(unobserved|not observed)/i.test(item.text)
      if (aside) sections.context.push(item)
      return !aside
    })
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

// A short headline taken from the finding's own words. The full text stays one tap away.
function headline(text) {
  const bold = text.match(/^\*\*(.+?)\*\*:?\s*(.*)$/)
  const labelled = bold || text.match(/^((?:A\d{2}(?::\d{4})?\s*[:–-]\s*)?[^:.]{3,60}):\s+(.*)$/)
  let title = (labelled ? labelled[1] : text.split(/(?<=[.;])\s/)[0]).replace(/[*`]/g, '').replace(/[:.;]+$/, '').trim()
  const tag = title.match(/^(A\d{2})(?::\d{4})?\s*[:–-]\s*/)
  if (tag) title = title.slice(tag[0].length)
  const words = title.split(/\s+/)
  if (words.length > 9) title = words.slice(0, 9).join(' ') + '…'
  const rest = (labelled?.[2] || '').replace(/[*`]/g, '').trim()
  return { title, tag: tag?.[1], value: rest.length <= 24 ? rest.replace(/\.$/, '') : '' }
}

function Finding({ item }) {
  const { title, tag, value } = headline(item.text)
  return <li><details className="hp-finding">
    <summary>{tag && <span className="hp-finding-tag">{tag}</span>}<span className="hp-finding-title">{title}</span>{value && <b>{value}</b>}</summary>
    <div className="hp-finding-body"><p><ReportText text={item.text}/></p>
      {item.details.length > 0 && <ul>{item.details.map((detail, index) => <li key={index}><ReportText text={detail}/></li>)}</ul>}</div>
  </details></li>
}

function ReportSection({ title, items, icon: Icon, tone = '' }) {
  if (!items.length) return null
  return <section className={'hp-report-card ' + tone}>
    <div className="hp-report-card-title"><span><Icon size={17}/></span><h3>{title}</h3><em>{items.length}</em></div>
    <ul>{items.map((item, index) => <Finding key={index} item={item}/>)}</ul>
  </section>
}

function ReviewReport({ markdown, onDownload }) {
  const { scope, observations, leads, actions, limitations, context } = readReport(markdown)
  const observed = observations.length ? observations : scope
  const notes = [...limitations, ...context, ...(observations.length ? scope : [])]
  return <section className="hp-report hp-report-enter" aria-labelledby="hp-report-title">
    <header className="hp-report-header">
      <div><p className="hp-report-kicker"><ShieldCheck size={15}/> Defensive review</p><h2 id="hp-report-title">Review report</h2></div>
      <button className="hp-report-download" onClick={onDownload}><Download size={16}/> Download report</button>
    </header>
    <div className="hp-report-summary" aria-label="Report summary">
      <div><strong>{observed.length}</strong><span>Observed</span></div>
      <div className={leads.length ? 'has-leads' : ''}><strong>{leads.length}</strong><span>Leads to verify</span></div>
      <div><strong>{actions.length}</strong><span>Next steps</span></div>
    </div>
    <div className="hp-report-grid">
      <ReportSection title="Review leads" items={leads} icon={CircleAlert} tone="is-lead"/>
      <ReportSection title="Next steps" items={actions} icon={ListChecks} tone="is-action"/>
    </div>
    {observed.length > 0 && <details className="hp-report-observed"><summary><CheckCircle2 size={15}/> What we observed <em>{observed.length}</em></summary>
      <ReportSection title="Observed" items={observed} icon={CheckCircle2}/>
    </details>}
    <details className="hp-report-limits"><summary>Leads, not confirmed vulnerabilities</summary>
      {notes.map((item, index) => <p key={index}><ReportText text={item.text}/>{item.details.map((detail, i) => <React.Fragment key={i}> <ReportText text={detail}/></React.Fragment>)}</p>)}
      <p>Automated, one public page. Not a certification. Have a person verify before changing anything.</p>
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
      if (!found.has(href)) found.set(href, { href, label: pageTitle(target.pathname, link.text), path: target.pathname })
    } catch {}
  }
  return [...found.values()].slice(0, 5)
}

// Card links carry prices and ratings in their text, so the address makes the cleaner title.
function pageTitle(path, text) {
  let slug = path.split('/').filter(Boolean).at(-1) || ''
  try { slug = decodeURIComponent(slug) } catch {}
  slug = slug.replace(/\.\w{2,5}$/, '').replace(/[-_]+[a-z]?\d+$/i, '').replace(/[-_]+/g, ' ').trim()
  const title = /[a-z]{3}/i.test(slug) ? slug : (text || path).trim()
  const short = title.length > 48 ? title.slice(0, 47).trimEnd() + '…' : title
  return short.charAt(0).toUpperCase() + short.slice(1)
}

function NextPageReviews({ pages, remaining, onReview }) {
  return <section className="hp-next-pages" aria-labelledby="hp-next-pages-title">
    <div className="hp-next-pages-head"><h2 id="hp-next-pages-title">Review another page</h2><p>{remaining === 0 ? 'No credits left' : '1 credit each'}</p></div>
    {!pages.length ? <p className="hp-next-pages-empty">No other pages found. Enter an address above.</p> : <div className="hp-next-page-list">
      {pages.map(page => <article className="hp-next-page" key={page.href}><div className="hp-next-page-copy"><span className="hp-next-page-icon"><ExternalLink size={17}/></span><div><strong>{page.label}</strong><code title={page.path}>{page.path}</code></div></div><button disabled={!remaining} aria-label={'Review page: ' + page.label} onClick={() => onReview(page.href)}><span>Review</span><ArrowRight size={16}/></button></article>)}
    </div>}
  </section>
}

// The allowance comes from /quota. Nothing here assumes how many credits a browser gets.
function CreditBadge({ remaining, limit }) {
  return <div className="hp-credit-badge" aria-live="polite"><Coins size={16}/><span><span><strong>{remaining === null ? 'Checking…' : `${remaining} ${remaining === 1 ? 'credit' : 'credits'} left`}</strong>{limit ? <small> · {limit} per 24 h</small> : null}</span>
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
          <p>One public page. Clear next steps.</p></div>
        <ScanArt/>
      </section>
      <div className="hp-public-grid">
        <section className="hp-public-card">
          <div className="hp-public-cardhead"><Globe size={21}/><h2>Start a review</h2></div>
          <label htmlFor="hp-url">Website address</label>
          <input id="hp-url" type="url" placeholder="https://example.com" value={url} disabled={!!busy} onChange={e => editWebsiteAddress(e.target.value)}/>
          <p className="hp-public-hint">A public HTTPS page you may review</p>
          <CreditBadge remaining={remaining} limit={quota.limit}/>
          <button className="hp-start-review" disabled={!url || !session || remaining === null || !!busy || remaining === 0 || !quota.available} onClick={() => run('review')}><span>Review this page</span><span className="hp-button-cost">1 credit</span><ArrowRight size={16}/></button>
          {remaining === 0 && <div className="hp-credits-empty hp-credits-start" role="status"><div><strong>No demo credits left</strong></div><a href="#/sign-in">Sign in and view plans <ArrowRight size={16}/></a><small>Plan checkout is not enabled on this demo yet.</small></div>}
          {error && !events.some(event => event.type === 'error') && <p role="alert" className="hp-public-error">{error}</p>}
          {!quota.available && <p role="status" className="hp-public-error">Live capacity is full.{quota.resetAt ? ' Next slot around ' + new Date(quota.resetAt).toLocaleString() + '.' : ' Try later.'} <button onClick={() => location.reload()}>Refresh availability</button></p>}
          {!events.length && !busy && <ol className="hp-mini-steps" aria-label="How a review works">{[[Search, 'Visit'], [LockKeyhole, 'Approve'], [FileCheck2, 'Report']].map(([Icon, title], index) =>
            <li key={title} style={{ '--i': index }}><span><Icon size={18}/></span>{title}</li>)}</ol>}
          <details className="hp-scope"><summary>Read-only. Not a security certification.</summary><p>Up to five views of one public page. No ownership file needed. Nothing goes to AI until you approve it.</p></details>
        </section>
      </div>
      <div ref={traceRef} className="trace-anchor"><CloudTrace events={events} running={busy === 'review'} analyzing={analysisBusy} reported={Boolean(result)} onRetry={() => run('review')}/></div>
      {evidence && <section className="hp-review-consent" aria-labelledby="hp-consent-title">
        <div className="hp-consent-heading"><div><p className="hp-report-kicker"><ShieldCheck size={15}/> YOUR DATA, YOUR CHOICE</p><h2 id="hp-consent-title">Create your report</h2></div><span className="hp-consent-lock"><LockKeyhole size={20}/></span></div>
        <details className="hp-consent-details"><summary>Gemini gets checks and counts only. See details</summary><div className="hp-consent-data-grid">
          <div className="hp-consent-data"><h3><Send size={16}/> Shared for analysis</h3><ul><li>Security header checks and resource counts</li><li>Broad route and form categories</li><li>Names of fixed-rule code signals, if found</li></ul></div>
          <div className="hp-consent-data hp-consent-private"><h3><EyeOff size={16}/> Kept private</h3><ul><li>Page text and screenshots</li><li>Raw HTML, CSS, JavaScript, and file contents</li><li>Full links, form values, and secrets</li></ul></div>
        </div><p className="hp-consent-terms">Google Cloud processes the summary under its <a href="https://cloud.google.com/terms/service-terms" target="_blank" rel="noreferrer">current service terms</a>.</p></details>
        <div className="hp-consent-bottom">
          <label className="hp-consent-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/><span>Send these security signals to Gemini for review.</span></label>
          <div className="hp-consent-action">
            <button disabled={!consent || analysisBusy} onClick={analyzeCollected}>{analysisBusy ? <><LoaderCircle size={16}/> Creating report…</> : <>Generate defensive report <ArrowRight size={16}/></>}</button></div>
        </div>
      </section>}
      {result && <div ref={reportRef}><ReviewReport markdown={result} onDownload={download}/><NextPageReviews pages={suggestedPages(evidence, url)} remaining={remaining} onReview={reviewLinkedPage}/></div>}
      <HowItWorks/>
    </main>
  </div>
}
