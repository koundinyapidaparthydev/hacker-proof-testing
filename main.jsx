import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen, ChevronDown, ChevronRight, Download, FileInput, FileText, Layers3,
  Monitor, Plus, RefreshCw, Trash2, CircleUserRound, Bell,
} from 'lucide-react'
import '@fontsource-variable/inter/wght.css'
import './style.css'
import { assetType, sample, summarize, updateRecord } from './review'
import { assets } from './assets'
import { EvidenceForm } from './EvidenceForm'
import { Install, useInstall } from './Install'
import { Account, Admin, request } from './Account'
import { Billing } from './Billing.jsx'
import { Insights } from './Insights.jsx'
import { Certificates, Verification } from './Certificates.jsx'
import { EvidencePlan } from './EvidencePlan.jsx'
import { grade } from './grading'
import { Brand, Dialog, ReviewForm, Summary, Controls, Report, assetIcons, cardStatus } from './ui.jsx'
import { Demo, Landing, SignInPage } from './Landing.jsx'

const key = 'hackerproof:workspace:v1'
const empty = { current: null, items: [] }
const firebaseHosting = import.meta.env.MODE === 'firebase'
if (firebaseHosting && document.querySelector('link[rel="manifest"]')) {
  import('./firebase-web.js')
}

function route() {
  const hash = location.hash.replace(/^#/, '') || '/'
  if (hash === '/demo') return { page: 'demo' }
  if (hash === '/sign-in') return { page: 'sign-in' }
  const match = hash.match(/^\/(workspace|local)(?:\/([^/]+))?$/)
  if (match) return { page: 'workspace', local: match[1] === 'local', id: match[2] || null }
  return { page: 'home' }
}

function useRoute() {
  const [current, setCurrent] = useState(route)
  useEffect(() => {
    const change = () => setCurrent(route())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return current
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved?.items?.length) {
      const items = saved.items.filter(item => item.id !== sample.id)
      if (!items.length) return empty
      return { current: null, items }
    }
  } catch { /* Allow temporary use if storage is unavailable. */ }
  return empty
}

function guestCard(item) {
  const summary = summarize(item)
  return {
    ...item,
    progress: {
      reviewed: summary.reviewed, total: summary.rows.length, percent: summary.percent,
      supported: summary.count('supported'), action: summary.count('action'), pending: summary.count('pending'),
    },
    grade: grade(item),
  }
}

function Dashboard({ items, filter, setFilter, open, reminders }) {
  const cards = items.map(item => item.records ? guestCard(item) : item)
  const needsEvidence = item => item.grade === 'U' || Boolean(item.returnReason || item.certificate?.needsUpdate)
  const inReview = item => cardStatus(item).key === 'pending'
  const messages = new Map(reminders.map(entry => [entry.id, entry.reminder]))
  const counts = {
    all: cards.length,
    evidence: cards.filter(needsEvidence).length,
    pending: cards.filter(inReview).length,
    issued: cards.filter(item => item.certificate?.status === 'valid').length,
    expiring: reminders.length,
  }
  const shown = cards.filter(item => {
    if (filter === 'evidence') return needsEvidence(item)
    if (filter === 'pending') return inReview(item)
    if (filter === 'issued') return item.certificate?.status === 'valid'
    if (filter === 'expiring') return messages.has(item.id)
    return true
  })
  return <section className="portfolio" aria-label="Asset portfolio">
    <div className="portfolio-stats">
      {[
        ['all', 'Assets', counts.all],
        ['evidence', 'Need evidence', counts.evidence],
        ['pending', 'In review', counts.pending],
        ['issued', 'Certificates', counts.issued],
        ['expiring', 'Reminders', counts.expiring],
      ].map(([id, label, value]) =>
        <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
          <strong>{value}</strong><span>{label}</span>
        </button>)}
    </div>
    {!shown.length && <p className="empty">{cards.length ? 'No assets match this filter.' : 'No assessments yet. Add a website, app, hardware group or firewall to start.'}</p>}
    <div className="picker">{shown.map(item => {
      const status = cardStatus(item)
      const Icon = assetIcons[assetType(item)]
      return <button key={item.id} onClick={() => open(item.id)}>
        <div>
          <b>{item.company}</b>
          <small>{assets[assetType(item)].name} · {item.url}</small>
          <small>{item.progress ? `${item.progress.reviewed} of ${item.progress.total} reviewed · Grade ${item.grade}` : 'Open to load saved decisions'}</small>
          {status.key === 'issued' && <small>Expires {new Date(item.certificate.expires).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })} PT</small>}
          {messages.has(item.id) && <small>{messages.get(item.id)}</small>}
        </div>
        <span className={`status-chip ${status.key}`}>{status.label}</span>
        <Icon/>
      </button>
    })}</div>
  </section>
}

function App({ user, setUser, connected, online, selected, onSelect }) {
  const install = useInstall()
  const [workspace, setWorkspace] = useState(() => {
    if (user) return { current: selected, items: [] }
    const saved = load()
    return { current: selected && saved.items.some(item => item.id === selected) ? selected : null, items: saved.items }
  })
  const [storageError, setStorageError] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(!user)
  const [reminders, setReminders] = useState([])
  const [filter, setFilter] = useState('all')
  const [modal, setModal] = useState(() => user && ['return', 'cancel'].includes(new URLSearchParams(location.search).get('billing')) ? 'billing' : null)
  const [report, setReport] = useState(false)
  const [saved, setSaved] = useState('')
  const { current, items } = workspace
  const review = items.find(item => item.id === current && item.records)
  const listing = items.find(item => item.id === current)
  const asset = review && assets[assetType(review)]
  const AssetIcon = review && assetIcons[assetType(review)]
  const summary = review && summarize(review)
  const readonly = Boolean(user && review && review.owner !== user.id)
  const api = React.useCallback((path, body) => request(path, body, user), [user])
  const queue = user?.role === 'admin' ? items.filter(item => item.owner !== user.id) : []
  const revision = useRef(0)
  function close() { setModal(null); setError('') }
  async function refresh() {
    const sequence = ++revision.current
    try {
      const data = await api(`/api/reviews?selected=${encodeURIComponent(current || '')}`)
      if (sequence !== revision.current) return
      if (data.user.id !== user.id || data.user.role !== user.role) return location.reload()
      setReminders(data.reminders || [])
      const found = current && data.items.some(item => item.id === current)
      setWorkspace({ items: data.items, current: found ? current : null })
      if (current && !found) onSelect(null)
      setReady(true)
      setError('')
    } catch (err) { if (sequence === revision.current) setError(err.message) }
  }
  useEffect(() => {
    if (selected === current) return
    close()
    setReport(false)
    setSaved('')
    const known = user || items.some(item => item.id === selected)
    setWorkspace(previous => ({ ...previous, current: known ? selected : null }))
  }, [selected])
  useEffect(() => {
    if (!user) return
    if (!current || !review) refresh()
  }, [user, current, review])
  useEffect(() => {
    if (!user || modal || busy || report) return
    const timer = setInterval(() => {
      if (!document.hidden) refresh()
    }, 60_000)
    return () => { clearInterval(timer); revision.current++ }
  }, [user, modal, busy, report, current])
  const byId = new Map(items.map(item => [item.id, item]))
  const pending = reminders.filter(entry => byId.has(entry.id))
  function save(next, message = '') {
    revision.current++
    if (!user) {
      try {
        localStorage.setItem(key, JSON.stringify(next))
        setStorageError(false)
      } catch { setStorageError(true) }
    }
    if (user && next.current !== current) {
      next = { ...next, items: next.items.map(item => {
        if (item.id === next.current || !item.records) return item
        const { records, ...label } = item
        return label
      }) }
      if (next.current && !next.items.some(item => item.id === next.current && item.records)) setReady(false)
    }
    setWorkspace(next)
    onSelect(next.current)
    setSaved(message)
    close()
  }
  async function perform(fn) {
    if (busy) return
    setBusy(true)
    setError('')
    try { await fn() } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function remove() {
    perform(async () => {
      if (user) await api(`/api/reviews/${current}/remove`, { version: review.version })
      const remaining = items.filter(item => item.id !== current)
      save({ current: null, items: remaining })
    })
  }
  function accept(updated) {
    save({ current, items: items.map(item => item.id === current ? { ...item, ...updated } : item) }, 'Saved')
  }
  function replaceReview(updated) {
    perform(async () => accept(user ? await api(`/api/reviews/${current}/save`, {
      version: updated.version, records: updated.records,
    }) : updated))
  }
  function create(item) {
    perform(async () => {
      const added = user ? await api('/api/reviews', { ...item, authorized: true }) : item
      save({ current: added.id, items: [added, ...items] }, 'Assessment created. Add evidence next.')
    })
  }
  function changeRequest() {
    perform(async () => accept(await api(`/api/reviews/${current}/request`, {
      version: review.version, requested: !review.requested,
    })))
  }
  if (report && review) return <Report review={review} summary={summary} close={() => setReport(false)}/>
  return <>
    <header><nav className="between">
      <Brand href="#/"/>
      <button className="plain current" onClick={() => save({ current: null, items })}><Layers3/>Portfolio<ChevronDown/></button>
      <button className="plain" onClick={() => setModal('help')}><BookOpen/>Methodology</button>
      <span className="local"><Monitor/>{user ? 'Server' : !online ? 'Offline guest' : !firebaseHosting && !connected
        ? 'Server unavailable · guest workspace'
        : 'Local only'}</span>
      <button className="plain install" onClick={() => setModal('install')}><Download/>{install.installed ? 'Installed' : 'Install app'}</button>
      {connected && <button className="plain" onClick={() => user ? setModal('account') : location.hash = '#/sign-in'}><CircleUserRound/>{user ? 'Account' : 'Sign in'}</button>}
      <button className="primary" onClick={() => setModal({ create: 'website' })}><Plus/>New assessment</button>
    </nav></header>
    <main>
      {user && <section className="workspace-bar">
        <strong>{user.email}</strong>
        {pending.length > 0 && <button onClick={() => setModal('reminders')}><Bell/>Reassess · {pending.length}</button>}
        <button className="plain" onClick={refresh}><RefreshCw/>Refresh</button>
        {user.role === 'admin' && <button onClick={() => setModal('admin')}>Admin · {queue.length}</button>}
        <button onClick={() => setModal('billing')}>Billing</button>
      </section>}
      {!user && (!online || !connected) && <p role="status">{!online
        ? 'You are offline. Guest reviews stay in this browser.'
        : firebaseHosting
          ? 'Guest workspace. Reviews are saved only in this browser. No account sync or certificate issuance.'
          : 'The account server is unavailable. Guest reviews stay in this browser. Sign-in and live verification need the Node workspace.'}</p>}
      {error && !modal && <p role="alert">{error}</p>}
      {saved && <p role="status">{saved}</p>}
      {!ready && !error && <p>Loading assessments…</p>}
      {storageError && <p role="alert">Browser storage unavailable. Your latest changes are temporary. Print a report before leaving.</p>}
      {!current && ready && <Dashboard items={items} filter={filter} setFilter={setFilter}
        reminders={pending} open={id => save({ current: id, items })}/>}
      {!current && ready && !items.length && <section className="start between" aria-label="Start a review">
        <div><strong>Start your own review</strong>
          <small>Choose a link or label. No live tests or device access.</small>
        </div>
        <div className="asset-grid">{Object.entries(assets).map(([type, item]) => {
          const Icon = assetIcons[type]
          return <button key={type} onClick={() => setModal({ create: type })}><Icon/>{item.name}</button>
        })}</div>
      </section>}
      {current && !review && ready && listing && <p>Loading {listing.company}…</p>}
      {review && <><div className="intro between">
        <div>
          <button className="plain" onClick={() => save({ current: null, items })}>Back to portfolio</button>
          <div className="title"><h1>{review.company}</h1></div>
          <div className="subtitle"><AssetIcon/>{review.url}<span/>{asset.name} assessment</div>
        </div>
        <div className="actions">
          {!readonly && <button onClick={() => setModal('evidence')}><FileInput/>Import evidence</button>}
          <button onClick={() => { setReport(true); window.scrollTo(0, 0) }}><FileText/>View report</button>
        </div>
      </div>
      <Summary summary={summary}/>
      <Certificates key={`${current}:${review.version}`} api={api} review={review} user={user} refresh={refresh}/>
      <EvidencePlan review={review} signedIn={Boolean(user)} edit={row => setModal({ row })}/>
      {user && <section className="review-operations">
        {readonly ? <strong>Administrator review · Read-only evidence</strong> : <>
          <button onClick={() => setModal('insights')}>Collection &amp; analysis</button>
          <button onClick={() => setModal('request')}>{review.requested ? 'Withdraw review request' : 'Request certificate review'}</button>
        </>}
      </section>}
      <Controls key={current} summary={summary} edit={row => setModal({ row })}/>
      <div className="bottom between">
        <small>Evidence review only · No live testing performed</small>
        {!readonly && <button className="plain" onClick={() => setModal('remove')}><Trash2/>Delete assessment</button>}
      </div>
      </>}
    </main>
    {modal === 'account' && <Dialog title="Account" onClose={close}>
      <Account user={user} api={api} onLogout={() => { setUser(null); location.hash = '#/' }}/>
    </Dialog>}
    {modal === 'admin' && <Dialog title="Administration" onClose={close}>
      <Admin api={api} refresh={refresh} items={queue} select={id => save({ current: id, items })}/>
    </Dialog>}
    {modal === 'reminders' && <Dialog title="Reassessment reminders" onClose={close}>
      <div className="picker">{pending.map(({ id, reminder }) => {
        const item = byId.get(id)
        return <button key={id} onClick={() => save({ current: id, items })}>
          <div>{item.company} · {item.url}<small>{reminder}</small></div><ChevronRight/>
        </button>
      })}</div>
    </Dialog>}
    {modal === 'billing' && <Dialog title="Billing" onClose={close}><Billing api={api}/></Dialog>}
    {modal === 'insights' && review && <Dialog title="Collection & analysis" onClose={close}>
      <Insights review={review} user={user} api={api} onSave={accept}/>
    </Dialog>}
    {modal === 'request' && review && <Dialog title={review.requested ? 'Withdraw review?' : 'Request certificate review?'} onClose={close}>
      <p>{review.requested ? 'Administrators will lose access to this review. Any existing certificate will be invalidated. Previously shared verification records may remain visible.' :
        'Administrators will see this assessment and its notes. If approved, anyone with the verification link will see your company, asset type, website or app listing where applicable, grade, dates and status. This record remains after withdrawal or deletion. Only submit information you are authorized to share.'}</p>
      <small>A private evidence rating is not accredited certification, an independent technical test or a guarantee. Changing evidence invalidates a certificate.</small>
      {error && <p role="alert">{error}</p>}
      <footer><button onClick={close}>Cancel</button><button className="primary" disabled={busy} onClick={changeRequest}>
        {review.requested ? 'Withdraw' : 'Share and request'}</button></footer>
    </Dialog>}
    {modal === 'install' && <Dialog title="Install HackerProof" onClose={close}>
      <Install {...install}/>
    </Dialog>}
    {modal === 'evidence' && <Dialog title="Import evidence" onClose={close}>
      {error && <p role="alert">{error}</p>}
      {review.requested && <p>Changing evidence withdraws the request and invalidates any certificate.</p>}
      <EvidenceForm review={review} onSave={replaceReview} close={close} user={user}/>
    </Dialog>}
    {modal?.create && <Dialog title="New assessment" onClose={close}>
      {error && <p role="alert">{error}</p>}
      <ReviewForm user={user} initialType={modal.create} close={close} onSave={create}/>
    </Dialog>}
    {modal?.row && <Dialog title={modal.row.title} onClose={close}>
      {error && <p role="alert">{error}</p>}
      <ReviewForm user={user} requested={review.requested} readonly={readonly} row={modal.row} close={close} onSave={({ status, note }) => {
        if (status === modal.row.status && note.trim() === modal.row.note) return close()
        replaceReview(updateRecord(review, modal.row.id, status, note))
      }}/>
    </Dialog>}
    {modal === 'remove' && <Dialog title="Delete assessment?" onClose={close}>
      <p>This removes the review and notes for {review.company} ({review.url}) from {user ? 'this server and invalidates any certificate' : 'this browser'}. This cannot be undone.</p>
      {error && <p role="alert">{error}</p>}
      <footer><button onClick={close}>Cancel</button><button className="danger" onClick={remove}>Delete assessment</button></footer>
    </Dialog>}
    {modal === 'help' && <Dialog title="How the review works" onClose={close}>
      <p>Choose a website, mobile app, hardware group or firewall. Compare existing, authorized documentation to each question. The product page demo uses fictional records that never enter this workspace.</p>
      <p>Links and asset names are labels only. No targets are contacted, devices inspected or configurations collected. Installing the app adds offline access, not live testing.</p>
      <p><b>Supported:</b> You reviewed evidence that supports the control.<br/>
        <b>Needs action:</b> You documented an issue to follow up.<br/>
        <b>Unreviewed:</b> The status is unknown, not a pass or failure.</p>
      <p>Enter redacted notes or import dated JSON attestations. True means supported, false means needs action. Imports fill only empty controls. Sources and accuracy are not independently verified.</p>
      <p>Progress counts both supported controls and those needing action. It is not a security score. Priorities are suggested review priorities, not measured risk.</p>
      <p>{user ? 'Account records are stored on this server. Administrators can read shared requests.' : 'Local notes are stored unencrypted in this browser. Anyone with the browser profile may see them.'} Use redacted references only. Reports include all saved notes.</p>
    </Dialog>}
  </>
}

function Root() {
  const verify = new URLSearchParams(location.search).get('verify')
  const page = useRoute()
  const [user, setUser] = useState(null)
  const [connected, connect] = useState(firebaseHosting ? false : null)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  useEffect(() => {
    if (firebaseHosting) return
    if (verify || location.protocol === 'file:' || !document.querySelector('link[rel="manifest"]') ||
        location.pathname.endsWith('/hackerproof.html')) { connect(false); return }
    const endSession = () => setUser(null)
    window.addEventListener('hp-session-ended', endSession)
    request('/api/session').then(result => { setUser(result.user); connect(true) }).catch(() => connect(false))
    return () => window.removeEventListener('hp-session-ended', endSession)
  }, [verify])
  if (firebaseHosting && (verify || page.page === 'sign-in')) return <>
    <header className="site-header"><nav className="between"><Brand href="./"/></nav></header>
    <main className="sign-page">
      <section className="preview-card">
        <p className="eyebrow">Guest preview</p>
        <h1>{verify ? 'Live certificate verification' : 'Account sign-in'} is unavailable on this guest site.</h1>
        <p>{verify ? 'Use the original verification link from the issuer to check the current status.'
          : 'You can try the demo or save reviews in this browser without an account.'}</p>
        <a className="primary" href="./">Return to HackerProof</a>
      </section>
    </main>
  </>
  if (verify) return <Verification id={verify} api={request}/>
  if (connected === null) return <main><p>Opening HackerProof…</p></main>
  if (page.page === 'demo') return <Demo/>
  if (page.page === 'sign-in') return <SignInPage connected={connected} user={user} onLogin={setUser}/>
  if (page.page === 'workspace' || (user && ['return', 'cancel'].includes(new URLSearchParams(location.search).get('billing')))) {
    const account = page.local ? null : user
    const base = page.local ? '#/local' : '#/workspace'
    return <App key={account?.id || 'guest'} connected={connected} online={online} user={account} setUser={setUser}
      selected={page.id || null} onSelect={id => { location.hash = id ? `${base}/${id}` : base }}/>
  }
  return <Landing connected={connected} online={online} user={user} signedIn={Boolean(user)}/>
}

createRoot(document.getElementById('root')).render(<Root/>)
