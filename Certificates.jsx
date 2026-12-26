import React, { useEffect, useState } from 'react'
import { ExternalLink, Printer, ShieldCheck } from 'lucide-react'
import { assets } from './assets.js'
import { authorityMethods, evidenceDays, grade, returnReasons, rubric, sourceMethods } from './grading.js'
import './certificates.css'

const statuses = { valid: 'Valid', revoked: 'Revoked', expired: 'Expired' }
const issuedGrades = ['A', 'B', 'C']
const date = time => new Date(time).toLocaleString('en-US', {
  timeZone: 'America/Los_Angeles', dateStyle: 'medium', timeStyle: 'short',
}) + ' PT'

function Rubric() {
  return <details className="cert-rubric">
    <summary>How grades work</summary>
    <p>Every control needs a decision and a note. Imported attestations must match the decision
      and be dated within the last {evidenceDays} days (UTC) at review. Incomplete evidence overrides any other grade.</p>
    {Object.entries(rubric).map(([letter, text]) => <div key={letter}><b>{letter}</b> · {text}</div>)}
    <p>A gap means “Needs action”. Priorities come from the checklist. Only an administrator
      reviewing someone else’s documentation can issue a certificate. This is not technical testing,
      accreditation or a security guarantee.</p>
  </details>
}

// Recheck when returning from another tab and while a certificate stays open.
function useStatus(api, path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let sequence = 0
    async function load() {
      const request = ++sequence
      try {
        const value = await api(path)
        if (request === sequence) {
          setData(value)
          setError('')
        }
      } catch (err) {
        if (request === sequence) {
          setData(null)
          setError(err.message || 'Unable to check certificate status.')
        }
      }
    }
    load()
    const timer = setInterval(load, 60000)
    window.addEventListener('focus', load)
    return () => {
      sequence++
      clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [api, path, revision])
  return { data, error, retry: () => setRevision(n => n + 1) }
}

function StatusMessage({ error, retry, missing }) {
  return error ? <div role="alert">{missing ? 'This certificate is unavailable. Check the link and try again.' : error} <button onClick={retry}>Check again</button></div>
    : <small role="status">Checking certificate status…</small>
}

export function Certificates({ api, review, user, refresh }) {
  const letter = grade(review)
  return <section className="cert-panel" aria-label="Documentation grade and certificate">
    <div className="cert-line">
      <strong>Documentation grade <span>{letter}</span></strong>
      <small>{rubric[letter]}</small>
      <Rubric/>
    </div>
    {user && (!user.cloud || review.certificate || review.returnReason || review.requested) && <ReviewActions key={`${user.id}:${review.id}:${review.version}`}
      api={api} review={review} user={user} refresh={refresh}/>}
  </section>
}

function Choice({ label, options, value, change }) {
  return <label>{label}
    <select required value={value} onChange={event => change(event.target.value)}>
      <option value="">Choose…</option>
      {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  </label>
}

function ReviewActions({ api, review, user, refresh }) {
  const path = `/api/certificates/review/${encodeURIComponent(review.id)}`
  const { data, error, retry } = useStatus(api, path)
  const [signed, setSigned] = useState(false)
  const [authority, setAuthority] = useState('')
  const [source, setSource] = useState('')
  const [caseId, setCaseId] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (!data) return <StatusMessage error={error} retry={retry}/>
  if (data.version !== review.version) {
    return <div className="cert-line">Assessment changed. <button onClick={() => refresh()}>Reload</button></div>
  }
  const cert = data.certificate
  const active = cert?.status === 'valid'
  const reviewer = user.role === 'admin' && review.owner !== user.id
  const eligible = issuedGrades.includes(data.grade) && !active && !data.needsUpdate

  async function act(action) {
    if (['revoke', 'change'].includes(action) && !window.confirm(action === 'change'
      ? 'Report a material change? This immediately revokes the certificate and calls for reassessment.'
      : 'Revoke this certificate permanently?')) return
    setBusy(true)
    setMessage('')
    try {
      if (action === 'return') {
        await api(`/api/reviews/${review.id}/return`, { version: review.version, reason })
      } else {
        await api(`${path}/${action}`, action === 'issue'
          ? { version: review.version, signOff: signed, authority, source, caseId } : { id: cert.id })
      }
      setSigned(false)
      await refresh()
    } catch (err) { setMessage(err.message) }
    finally {
      retry()
      setBusy(false)
    }
  }

  return <>
    {user.cloud && review.requested && <p role="status">Awaiting manual review. Editing the evidence withdraws this request.</p>}
    {cert && <div className="cert-line">
      <b>{statuses[cert.status]} certificate · {cert.grade}</b>
      {active && <small>Expires {date(cert.expires)}</small>}
      <a href={cert.url} target="_blank" rel="noreferrer">Public verification &amp; print <ExternalLink/></a>
      {active && <>
        <button disabled={busy} onClick={() => act('change')}>Report material change</button>
        <button disabled={busy} onClick={() => act('revoke')}>Revoke</button>
      </>}
    </div>}
    {data.reminder && <div className="cert-reminder" role="status">
      {data.reminder}
      {data.needsUpdate && ' The owner must record updated evidence before another certificate can be issued.'}
    </div>}
    {review.returnReason && <div className="cert-reminder" role="status">
      Reviewer requested changes: {returnReasons[review.returnReason]}. Resubmit after resolving this.
    </div>}
    {reviewer && review.requested && !active && <div className="review-checks">
      {eligible && <details>
        <summary>Verify documentation and issue certificate</summary>
        <p>Check the owner’s authority and original sources outside the app. Keep documents with the owner.
          Record only the methods and a private case ID. The software cannot verify these checks for you.</p>
        <Choice label="Authorization checked" options={authorityMethods} value={authority} change={setAuthority}/>
        <Choice label="Supporting evidence checked" options={sourceMethods} value={source} change={setSource}/>
        <label>Private case ID
          <input maxLength="40" placeholder="e.g. REVIEW-104" value={caseId} onChange={event => setCaseId(event.target.value)}/>
          <small>3–40 letters, digits, hyphens or underscores. Start with a letter or digit. No names or secrets.</small>
        </label>
      <label className="choice"><input type="checkbox" checked={signed} disabled={busy}
        onChange={event => setSigned(event.target.checked)}/>
        I reviewed this version’s documentation, confirmed the evidence is current and approve
        publishing the company, asset category, website or app listing if applicable, grade, dates, certificate ID and status.</label>
      <button className="primary" disabled={!signed || busy || !authority || !source || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,39}$/.test(caseId)} onClick={() => act('issue')}>
        Issue grade {data.grade} certificate
      </button>
      </details>}
      <details>
        <summary>Return for changes</summary>
        <Choice label="What does the owner need to do?" options={returnReasons} value={reason} change={setReason}/>
        <p>The owner will see this request. Your access ends until they resubmit.</p>
        <button disabled={!reason || busy} onClick={() => act('return')}>Send back to owner</button>
      </details>
    </div>}
    {message && <div role="alert">{message}</div>}
  </>
}

export function Verification({ api, id }) {
  return <main className="report cert-page">
    {typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id)
      ? <Certificate key={id} api={api} id={id}/>
      : <p role="alert">Invalid certificate link.</p>}
  </main>
}

function Certificate({ api, id }) {
  const { data: cert, error, retry } = useStatus(api, `/api/certificates/verify/${id}`)
  if (!cert) return <StatusMessage error={error} retry={retry} missing={Boolean(error)}/>
  return <>
    <div className="between no-print">
      <button onClick={retry}>Check again</button>
      <button className="primary" onClick={() => window.print()}><Printer/>Print / Save PDF</button>
    </div>
    <article>
      <div className="between">
        <div className="brand"><ShieldCheck/>HackerProof</div>
        <strong className={`cert-status ${cert.status}`}>{statuses[cert.status] || 'Unavailable'}</strong>
      </div>
      <h1>Documentation review certificate</h1>
      <p>For one {assets[cert.type].name.toLowerCase()} assessment submitted by</p>
      <h2><bdi>{cert.company}</bdi></h2>
      {cert.scope && <p>Scope: <bdi>{cert.scope}</bdi></p>}
      <div className="cert-award">
        <strong>Grade {cert.grade}</strong>
        {rubric[cert.grade]}
      </div>
      <p>Issued {date(cert.issued)}<br/>Expiry {date(cert.expires)}</p>
      <p>An administrator reviewed submitted documentation, which may include self-reported
        attestations. This is not proof of ownership, technical testing, accreditation or a guarantee of security.
        The grade reflects the evidence at issue, not the current state of any system.</p>
      <section className="cert-verify">
        <img src={cert.qr} alt="QR code for this public verification link" width="152" height="152"/>
        <div><b>Verify current status online</b>
          <p>Certificate ID: {cert.id}</p>
          <a href={cert.url}>{cert.url}</a>
        </div>
      </section>
    </article>
  </>
}
