import { DecisionStrip } from './Motion'
import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Boxes, Check, ChevronDown, ChevronRight, CircleCheck,
  CircleDashed, ClipboardList, DatabaseBackup, FileCheck2, Fingerprint, Globe2,
  History, KeyRound, ListFilter, LockKeyhole, Printer, RefreshCw, Search, ShieldCheck,
  Siren, Trash2, TriangleAlert, UserMinus, Users, X, Smartphone, BrickWall, Cpu,
  Bell, Wrench, PackageCheck, ClipboardCheck,
} from 'lucide-react'
import { assetType, labels, makeReview, summarize } from './review'
import { assetLabel, assets } from './assets'
import { RelatedLesson } from './EvidencePlan.jsx'
import { grade } from './grading'

export const assetIcons = { website: Globe2, mobile: Smartphone, hardware: Cpu, firewall: BrickWall }

export const icons = {
  mfa: Fingerprint, transport: LockKeyhole, access: Users, backup: DatabaseBackup,
  retention: History, logging: ClipboardList, patch: RefreshCw, secrets: KeyRound,
  response: Siren, offboarding: UserMinus, release: FileCheck2, owner: Boxes,
  permissions: Fingerprint, storage: LockKeyhole, distribution: PackageCheck, disclosure: FileCheck2,
  sdk: Boxes, versions: Smartphone, notifications: Bell, publisher: Users,
  custody: Users, firmware: Cpu, repair: Wrench, retirement: Trash2, support: History,
  loss: Siren, continuity: DatabaseBackup, sourcing: PackageCheck,
  policy: BrickWall, exceptions: History, changes: FileCheck2, administration: Users,
  recertification: ClipboardCheck, escalation: Bell, fallback: DatabaseBackup, renewal: RefreshCw,
}
const statusIcons = { supported: CircleCheck, action: TriangleAlert, pending: CircleDashed }
export const date = timestamp => new Date(timestamp).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles',
})

export function Brand({ href = '#/' }) {
  return href ? <a className="brand" href={href}><ShieldCheck strokeWidth={2.3}/>HackerProof</a>
    : <div className="brand"><ShieldCheck strokeWidth={2.3}/>HackerProof</div>
}

export function Dialog({ title, children, onClose }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={onClose}
    onClick={event => { if (event.target === ref.current) onClose() }}>
    <div className="dialog-body">
      <div className="between">
        <h2 id="dialog-title">{title}</h2>
        <button className="plain square" aria-label="Close" onClick={onClose}><X/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function ScopeFields({ initialType }) {
  const [type, setType] = useState(initialType)
  const [input, setInput] = useState('')
  const asset = assets[type]
  const link = type === 'website' || type === 'mobile'
  let normalized
  if (input && link) {
    try { normalized = assetLabel(type, input) } catch { /* Explain on submit. */ }
  }
  return <>
    <fieldset>
      <legend>What are you reviewing?</legend>
      <div className="asset-grid">
        {Object.entries(assets).map(([value, item]) => {
          const Icon = assetIcons[value]
          return <label className="asset" key={value}>
            <input type="radio" name="type" value={value} checked={type === value}
              onChange={() => { setType(value); setInput('') }}/>
            <Icon/>{item.name}
          </label>
        })}
      </div>
    </fieldset>
    <label>Company name<input required name="company" maxLength="90" placeholder="Company or organization"/></label>
    <label>{asset.field}<input required name="site" maxLength={link ? 4096 : 80} placeholder={asset.placeholder}
      autoCapitalize="none" autoComplete="off" spellCheck="false" inputMode={link ? 'url' : 'text'}
      value={input} onChange={e => setInput(e.target.value)}/></label>
    <small className="format">{normalized ? `Saved label: ${normalized}` : asset.help}</small>
    <div className="hint"><b>Documentation only</b>HackerProof does not visit links, inspect devices or test systems.</div>
    <label className="choice"><input required type="checkbox"/>I’m authorized to review this documentation.</label>
  </>
}

export function ReviewForm({ row, initialType, onSave, close, user, readonly, requested, demo, guidance = 'guided' }) {
  const [status, setStatus] = useState(row?.status || 'pending')
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      onSave(row ? { status, note: data.get('note') } : makeReview(data.get('company'), data.get('site'), data.get('type')))
    } catch (err) { setError(err.message) }
  }
  return <form onSubmit={submit} onChange={() => setError('')} autoComplete="off">
    {row && readonly ? <>
      <p>{row.question}</p>
      <div className="hint"><b>{labels[row.status]}</b>{row.note || 'No note supplied.'}</div>
      <p>{row.attestation ? `Self-reported as of ${row.attestation.asOf}` : 'Manual evidence'}</p>
      <small>Read only. Compare this statement against the supporting records before issuing a certificate.</small>
    </> : row ? <>
      <p>{row.question}</p>
      {guidance === 'guided' ? <div className="hint"><b>Suggested evidence</b>{row.evidence}</div> :
        <details><summary>Suggested evidence</summary><p>{row.evidence}</p></details>}
      {row.attestation && <small>JSON attestation · {row.attestation.asOf} · {String(row.attestation.value)}.
        Saving changes replaces this with a manual decision.</small>}
      <fieldset>
        <legend>Review status</legend>
        {Object.entries(labels).map(([value, name]) =>
          <label className="choice" key={value}>
            <input type="radio" name="status" checked={status === value} onChange={() => setStatus(value)}/>
            {name}
          </label>)}
      </fieldset>
      <label>Evidence reference or decision note
        <textarea name="note" rows="4" maxLength="1000" required={status !== 'pending'} spellCheck="false"
          defaultValue={row.note} placeholder="Summarize the review or reference a redacted record…"/>
      </label>
      {status === 'action' && <div className="hint"><b>Recommended next step</b>{row.action}</div>}
    </> : <ScopeFields initialType={initialType}/>}
    {row && <RelatedLesson id={row.id}/>}
    {requested && !readonly && <p>Editing evidence withdraws the request and invalidates any certificate.</p>}
    {!readonly && <small>{demo ? 'Demo only. Changes stay in this page and disappear when you leave.'
      : user ? 'Saved on this server.' : 'Saved only in this browser.'} Do not enter secrets, personal data or confidential documents.</small>}
    {error && <p role="alert">{error}</p>}
    {!readonly && <footer><button type="button" onClick={close}>Cancel</button>
      <button className="primary">{row ? 'Save review' : 'Create assessment'}<ArrowRight/></button>
    </footer>}
  </form>
}

export function Summary({ summary }) {
  const { percent, reviewed, count } = summary
  return <section className="summary" aria-label="Review progress">
    <svg className="waves" viewBox="0 0 640 170" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => <path key={i}
        d={`M 0 ${160+i*5} C 220 ${200-i*6}, 330 ${-30+i*9}, 640 ${120-i*6}`}/>)}
    </svg>
    <div className="progress">
      <div className="ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45"/>
          <circle cx="50" cy="50" r="45" pathLength="100" strokeDasharray={`${percent} 100`}/>
        </svg>
        {percent}%
      </div>
      <div><strong>Review progress</strong><span>{reviewed} of {summary.rows.length} controls reviewed</span></div>
    </div>
    {Object.entries(labels).map(([value, label]) => {
      const Icon = statusIcons[value]
      return <div key={value} className={`stat ${value}`}>
        <div><Icon/><strong key={count(value)}>{count(value)}</strong></div><span>{label}</span>
      </div>
    })}
  </section>
}

function Priority({ value }) {
  return <span className={`priority ${value}`}><i/><i/><i/>{value}</span>
}

function Status({ value }) {
  const Icon = statusIcons[value]
  return <span className={`pill ${value}`}><Icon/>{labels[value]}</span>
}

export function Controls({ summary, edit }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [plan, setPlan] = useState(false)
  const rows = (plan ? summary.actions : summary.rows).filter(row =>
    (!filter || row.status === filter) && `${row.title} ${row.category}`.toLowerCase().includes(query.trim().toLowerCase()))
  function changeTab(value) { setPlan(value); setFilter(''); setQuery('') }
  return <>
    <div className="toolbar between">
      <div className="tabs">
        <button aria-pressed={!plan} onClick={() => changeTab(false)}>Controls <span>{summary.rows.length}</span></button>
        <button aria-pressed={plan} onClick={() => changeTab(true)}>Action plan <span>{summary.actions.length}</span></button>
      </div>
      <div className="filters">
        <div><Search/><input type="search" aria-label="Search controls" placeholder="Search…"
          value={query} onChange={e => setQuery(e.target.value)}/></div>
        {!plan && <div><ListFilter/><select aria-label="Filter by review status" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select><ChevronDown/></div>}
      </div>
    </div>
    <section className={`table ${plan ? 'plan' : ''}`} aria-label={plan ? 'Action plan' : 'Security controls'}>
      <div className="row headings">
        <span>Security control</span><span>{plan ? 'Recommended next step' : 'Category'}</span><span>Priority</span>
        {!plan && <span>Review status</span>}
      </div>
      {rows.map(row => {
        const Icon = icons[row.id]
        return <button key={row.id} className="row" onClick={() => edit(row)}>
          <span className="control"><span className="tile"><Icon/></span>
            <span>{row.title}{row.attestation && <small>JSON attestation · {row.attestation.asOf}</small>}</span>
          </span>
          <span className="category">{plan ? row.action : row.category}</span>
          <Priority value={row.priority}/>
          {!plan && <Status value={row.status}/>}
          <ChevronRight className="go"/>
        </button>
      })}
      {!rows.length && <div className="empty">{plan && !summary.actions.length
        ? 'No actions recorded. Controls marked “Needs action” appear here in priority order.'
        : 'No matching controls. Try another search or status.'}</div>}
    </section>
  </>
}

export function Report({ review, summary, close, sample, picker, children, at = Date.now() }) {
  return <main className="report">
    <div className="between no-print">
      <button onClick={close}><ArrowLeft/>Back to review</button>
      <button className="primary" onClick={() => window.print()}><Printer/>Print / Save PDF</button>
    </div>
    {picker}
    <article>
      <Brand href={null}/>
      <p>{assets[assetType(review)].name} assurance report · {date(at)} PT {sample && '· Sample data'}</p>
      <h1>{review.company}</h1>
      <p>{review.url}</p>
      <b>Evidence grade: {grade(review,at)} · Provisional, not a certificate</b>
      <DecisionStrip summary={summary}/>
      <div className="hint">
        <b>{summary.reviewed} of {summary.rows.length} controls reviewed · {summary.count('supported')} supported · {summary.actions.length} need action · {summary.count('pending')} unreviewed</b>
        Based on reviewer notes and any self-reported attestations, not independent technical testing.
        JSON true means supported and false means needs action. Unreviewed controls are unknown.
        Completion is not a security score, certification or guarantee.
      </div>
      {children}
      <h2>Prioritized action plan</h2>
      {summary.actions.length === 0 && <p>No actions recorded.</p>}
      {summary.actions.map(row => <section key={row.id}>
        <b>{row.priority} · {row.title}</b><p>{row.action}</p>
      </section>)}
      <h2>Control decisions & evidence</h2>
      {summary.rows.map(row => <section key={row.id}>
        <b>{row.title} · {labels[row.status]}</b>
        {row.updated && <small>{row.attestation
          ? `JSON attestation · ${String(row.attestation.value)} as of ${row.attestation.asOf} · Imported`
          : 'Manual review · Saved'} {date(row.updated)} PT</small>}
        {row.note && <p>{row.note}</p>}
        {row.status === 'pending' && <p>Request: {row.evidence}</p>}
      </section>)}
    </article>
  </main>
}

export function cardStatus(item) {
  if (item.returnReason) return { key: 'returned', label: 'Returned for changes' }
  if (item.certificate?.status === 'valid') return { key: 'issued', label: 'Certificate issued' }
  if (item.requested && !item.certificate?.needsUpdate) return { key: 'pending', label: 'Awaiting review' }
  if (item.certificate?.status === 'expired') return { key: 'expired', label: 'Certificate expired' }
  if (item.certificate?.status === 'revoked') return { key: 'revoked', label: 'Certificate revoked' }
  if (item.grade === 'U') return { key: 'evidence', label: 'Needs evidence' }
  if (item.grade === 'D') return { key: 'evidence', label: 'High-priority gap' }
  return { key: 'ready', label: 'Ready to request' }
}

export { Check, summarize }
