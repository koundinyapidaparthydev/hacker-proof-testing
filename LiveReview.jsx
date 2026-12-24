import React, { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Globe, FileCheck2, Search, ArrowRight, LockKeyhole, LoaderCircle, Download } from 'lucide-react'
import './live-review.css'
import { CloudTrace } from './CloudTrace.jsx'

const api = 'https://kp-live-demo.live-demo-service.workers.dev'

export function PublicLanding() {
  const [url, setUrl] = useState('')
  const [method, setMethod] = useState('html')
  const [proof, setProof] = useState(null)
  const [verified, setVerified] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  const [remaining, setRemaining] = useState(null)
  const [quota, setQuota] = useState({ available: true, resetAt: null })
  const [session, setSession] = useState('')
  const [events, setEvents] = useState([])
  const traceRef = useRef(null)
  useEffect(() => {
    if (busy === 'review') traceRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  }, [busy])

  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1))
    const token = params.get('demo_session')
    if (token) {
      localStorage.setItem('live-demo-session', token)
      history.replaceState(null, '', './#/live-review')
    }
    setSession(token || localStorage.getItem('live-demo-session') || '')
  }, [])

  useEffect(() => {
    if (!session) return
    fetch(api + '/quota', { headers: { Authorization: 'Bearer ' + session } })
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

  async function runCloudReview() {
    if (!session) throw new Error('Start a demo session first.')
    setEvents([])
    const response = await fetch(api + '/browser-review', {
      method: 'POST', headers: { Authorization: 'Bearer ' + session, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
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
          if (event.type === 'result') {
            finished = true; setResult(event.result); setRemaining(event.remaining)
          }
        }
        if (done) break
      }
    } finally { await reader.cancel().catch(() => {}) }
    if (!finished) throw new Error('The cloud review ended before a report was ready.')
  }

  async function run(step) {
    setError(''); setBusy(step)
    try {
      if (step === 'token') {
        setProof(await call('/ownership/start', { url }))
        setVerified(false); setResult('')
      } else if (step === 'verify') {
        await call('/ownership/verify', { url, method })
        setVerified(true)
      } else {
        await runCloudReview()
      }
    } catch (e) { setError(e.message) }
    finally {
      setBusy('')
      if (step === 'review' && session) {
        fetch(api + '/quota', { headers: { Authorization: 'Bearer ' + session } })
          .then(r => r.json()).then(q => { setRemaining(q.remaining); setQuota(q) }).catch(() => {})
      }
    }
  }

  function download() {
    const blob = new Blob([result], { type: 'text/plain' })
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = href; a.download = 'hackerproof-review.txt'; a.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  return <div className="public hp-public">
    <header className="hp-public-header"><nav>
      <a className="hp-public-brand" href="./"><span><ShieldCheck size={23}/></span>HackerProof</a>
      <a className="hp-public-link" href="./">Back to homepage <ArrowRight size={16}/></a>
    </nav></header>
    <main className="hp-public-main">
      <section className="hp-public-hero">
        <p className="hp-public-eyebrow"><ShieldCheck size={15}/> Website evidence review</p>
        <h1>Review your website.</h1>
        <p>Watch a cloud browser scroll through your verified public page, inspect collected evidence, and download a summary.</p>
      </section>
      <div className="hp-public-grid">
        <section className="hp-public-card">
          <div className="hp-public-cardhead"><Globe size={21}/><div><h2>Start a website review</h2><p>Use a website you control.</p></div></div>
          <label htmlFor="hp-url">Website address</label>
          <input id="hp-url" type="url" placeholder="https://example.com" value={url} disabled={!!busy}
            onChange={e => { setUrl(e.target.value); setProof(null); setVerified(false); setResult(''); setError(''); setEvents([]) }}/>
          <p className="hp-public-hint">We review the exact HTTPS host you verify.</p>
          {!proof && <button disabled={!url || !!busy} onClick={() => run('token')}>Get verification token <ArrowRight size={16}/></button>}
          {proof && !verified && <div className="hp-public-proof">
            <h3>Verify ownership</h3>
            <label htmlFor="hp-method">Verification method</label>
            <select id="hp-method" value={method} onChange={e => setMethod(e.target.value)}>
              <option value="html">Website file</option><option value="dns">DNS TXT record</option>
            </select>
            <p>{method === 'html' ? 'Publish a file at this path with the token as its contents.' : 'Add this TXT record to your domain’s DNS.'}</p>
            <code>{method === 'html' ? proof.path : proof.dns}<br/>{proof.token}</code>
            <button disabled={!!busy} onClick={() => run('verify')}>Verify ownership</button>
          </div>}
          {verified && <><p className="hp-public-verified"><ShieldCheck size={17}/> Ownership verified</p>
            <button disabled={!!busy || remaining === 0 || !quota.available} onClick={() => run('review')}>Start cloud browser review <ArrowRight size={16}/></button></>}
          {busy && <div className="hp-public-progress" role="status"><LoaderCircle size={19}/>{busy === 'review' ? 'Collecting public page evidence in the cloud…' : 'Checking verification details…'}</div>}
          {error && <p role="alert" className="hp-public-error">{error}</p>}
          {result && <section className="hp-public-result"><h3>Evidence summary</h3><pre>{result}</pre><button onClick={download}><Download size={16}/> Download summary</button></section>}
          {!quota.available && <p role="status" className="hp-public-error">Live capacity is currently exhausted.{quota.resetAt ? ' Next slot opens around ' + new Date(quota.resetAt).toLocaleString() + '.' : ' Please return later.'} <button onClick={() => location.reload()}>Refresh availability</button></p>}
          <p className="hp-public-hint">{quota.limit || 2} live tests per browser every 24 hours across demos.{remaining !== null ? ' ' + remaining + ' remaining.' : ''}{quota.testingExpiresAt ? ' Private testing ends ' + new Date(quota.testingExpiresAt).toLocaleString() + '.' : ''} Public page text and up to two screenshots are sent to Google Gemini.</p>
        </section>
        <aside className="hp-public-card hp-public-steps">
          <h2>What happens next</h2>
          {[[LockKeyhole,'Verify ownership','Publish a file or DNS record to confirm control of the host.'],
            [Search,'Review public evidence','Watch the browser scroll and collect visible headings, links, images and screenshots.'],
            [FileCheck2,'Get a summary','Review observations and limitations. Download the result for your records.']].map(([Icon,title,text]) =>
            <div className="hp-public-step" key={title}><span><Icon size={19}/></span><div><h3>{title}</h3><p>{text}</p></div></div>)}
          <p className="hp-public-hint">This review does not certify a site’s security.</p>
        </aside>
      </div>
      <div ref={traceRef} className="trace-anchor"><CloudTrace events={events} running={busy === 'review'}/></div>
    </main>
  </div>
}
