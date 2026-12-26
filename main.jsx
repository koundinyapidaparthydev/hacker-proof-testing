import { guidanceSignal, suggestion, chooseLevel } from './guidance'
import { hostedAccounts } from './cloud-target'
import { ReviewReports } from './ReviewReports'
import { saveLocalVersion } from './review-history'
import { routeChanges } from './page-turn'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, BookOpen, ChevronRight, Download, FileInput, FileText, LayoutDashboard,
  Menu, Plus, RefreshCw, Trash2, CircleUserRound, Bell,
} from 'lucide-react'
import '@fontsource-variable/inter/wght.css'
import './style.css'
import './workspace-ui.css'
import { WorkspaceNavigation, WorkspacePanel } from './WorkspaceNavigation'
import { assetType, sample, summarize, updateRecord } from './review'
import { assets } from './assets'
import { EvidenceForm } from './EvidenceForm'
import { Install, useInstall } from './Install'
import { Account, Admin, request } from './Account'
import { Billing } from './Billing.jsx'
import { Insights } from './Insights.jsx'
import { Certificates, Verification } from './Certificates.jsx'
import { EvidencePlan } from './EvidencePlan.jsx'
import { Brand, Dialog, ReviewForm, Summary, Controls, assetIcons } from './ui.jsx'
import { Public } from './Public'
import { PublicLanding as LiveReview } from './LiveReview'
import { Demo, SignInPage } from './Landing.jsx'
import { Architecture } from './Architecture.jsx'
import { Dashboard, GuidePlayer, toCard } from './Dashboard.jsx'

const key = 'hackerproof:workspace:v1'
const empty = { current: null, items: [] }
const firebaseHosting = import.meta.env.MODE === 'firebase'
const portable = location.protocol === 'file:' || !document.querySelector('link[rel="manifest"]')
const guestHosting = firebaseHosting && !hostedAccounts

function route() {
  if (new URLSearchParams(location.search).has('live-review') || location.hash === '#/live-review') return { page: 'live-review' }
  const [path, query = ''] = (location.hash.replace(/^#/, '') || '/').split('?')
  const hash = path
  const view = new URLSearchParams(query).get('view')
  const validView = ['overview', 'assets', 'assessments', 'actions', 'certificates', 'reports', 'learning', 'settings'].includes(view) ? view : 'overview'
  if (hash === '/demo') return { page: 'demo' }
  if (hash === '/architecture') return { page: 'architecture' }
  if (['/about','/privacy','/terms','/methodology'].includes(hash)) return {page:hash.slice(1)}
  if (['/sign-in','/sign-up','/forgot','/verify','/reset'].includes(hash)) return {page:'sign-in', mode:hash.slice(1), token:new URLSearchParams(query).get('token')}
  const match = hash.match(/^\/(workspace|local)(?:\/([^/]+)(\/report)?)?$/)
  if (match) return { page: 'workspace', local: match[1] === 'local', view: validView, id: match[2] || null, report: Boolean(match[3]) }
  return { page: 'home' }
}

function subscribeRoute(listener) {
  const change = routeChanges(listener)
  const events = ['hashchange', 'popstate', 'pageshow']
  events.forEach(event => window.addEventListener(event, change))
  return () => {
    events.forEach(event => window.removeEventListener(event, change))
  }
}
const routeSnapshot = () => location.hash
function useRoute() {
  const hash = React.useSyncExternalStore(subscribeRoute, routeSnapshot)
  useEffect(() => { window.scrollTo(0, 0) }, [hash])
  return route()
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

function App({ user, setUser, localAccount, connected, online, selected, report, view, onSelect }) {
  const install = useInstall()
  const page = view || 'overview'
  const [guidance, setGuidance] = useState(() => {
    try { return { level: 'guided', adapt: true, onboarded: false, ...JSON.parse(localStorage.getItem('hp:guidance') || '{}') } }
    catch { return { level: 'guided', adapt: true, onboarded: false } }
  })
  function updateGuidance(value) {
    setGuidance(value)
    try { localStorage.setItem('hp:guidance', JSON.stringify(value)) } catch { /* Session only */ }
  }
  const offer=suggestion(guidance)
  function signal(kind){if(guidance.adapt)updateGuidance(guidanceSignal(guidance,kind))}
  function help(){signal('help');setModal('help')}
  function navigate(id) {
    if (current) save({ current: null, items })
    const base = location.hash.startsWith('#/local') ? '#/local' : '#/workspace'
    const hash = id === 'overview' ? base : `${base}?view=${id}`
    if (location.hash !== hash) {
      history.pushState(null, '', hash)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
    window.scrollTo(0, 0)
  }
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
  const [modal, setModal] = useState(() => user && !user.cloud && ['return', 'cancel'].includes(new URLSearchParams(location.search).get('billing')) ? 'billing' : null)
  const [query, setQuery] = useState('')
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
        const { records, ...label } = toCard(item)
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
      setFilter('all')
      setQuery('')
      save({ current: null, items: remaining })
    })
  }
  function accept(updated) {
    save({ current, items: items.map(item => item.id === current ? { ...item, ...updated } : item) }, 'Saved')
  }
  function replaceReview(updated) {
    perform(async () => {
      const result = user ? await api(`/api/reviews/${current}/save`, {
        version: updated.version, records: updated.records,
      }) : saveLocalVersion(review,updated)
      accept(result)
      signal('save')
    })
  }
  function create(item) {
    perform(async () => {
      const added = user ? await api('/api/reviews', { ...item, authorized: true }) : item
      setFilter('all')
      setQuery('')
      save({ current: added.id, items: [added, ...items] }, 'Assessment created. Add evidence next.')
    })
  }
  function changeRequest() {
    perform(async () => accept(await api(`/api/reviews/${current}/request`, {
      version: review.version, requested: !review.requested,
    })))
  }
  if (report && review) return <ReviewReports key={review.id} review={review} api={api} account={!!user} readonly={readonly} close={() => onSelect(current)}/>
  const portfolio = () => save({ current: null, items })
  return <WorkspaceNavigation page={current ? 'assessment' : page} go={navigate}
    help={help} install={() => setModal('install')}
    account={localAccount ? <a href="#/workspace">Account workspace</a> :
      connected && <button onClick={() => user ? setModal('account') : location.hash = '#/sign-in'}><CircleUserRound/>{user ? 'Account' : 'Sign in'}</button>}>
    <main>
      {user && <section className="workspace-bar">
        <strong>{user.email}</strong>
        {!current && <button onClick={()=>setModal({copies:load().items})}>Copy local review</button>}
        {pending.length > 0 && <button onClick={() => setModal('reminders')}><Bell/>Reassess · {pending.length}</button>}
        <button className="plain" onClick={refresh}><RefreshCw/>Refresh</button>
        {user.role === 'admin' && <button onClick={() => setModal('admin')}>Admin · {queue.length}</button>}
        {!user.cloud && <button onClick={() => setModal('billing')}>Billing</button>}
        <a href="./website.html">Website reports</a>
      </section>}
      {!user && (!online || (!firebaseHosting && !connected && !portable)) && <p role="status">{!online
        ? 'You are offline. Guest reviews stay in this browser.'
        : 'The account server is unavailable. Guest reviews stay in this browser. Sign-in and live verification need the Node workspace.'}</p>}
      {error && !modal && <p role="alert">{error}</p>}
      {offer && <section className="panel-card" aria-label="Guidance suggestion">
        <h2>{offer.title}</h2>
        <p>{offer.reason} You can change guidance anytime in Settings.</p>
        <div className="guidance-options">
          <button onClick={()=>updateGuidance(chooseLevel(guidance,offer.level))}>{offer.action}</button>
          <button onClick={()=>updateGuidance({...guidance,dismissed:true})}>Keep current guidance</button>
        </div>
      </section>}
      {saved && <p className="save-status" key={revision.current} role="status">{saved}</p>}
      {!ready && !error && <p>Loading assessments…</p>}
      {storageError && <p role="alert">Browser storage unavailable. Your latest changes are temporary. Print a report before leaving.</p>}
      {!current && ready && ['overview', 'assets', 'assessments'].includes(page) && <Dashboard view={page} items={items} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery}
        user={user} temporary={storageError} reminders={pending} setModal={setModal} open={id => save({ current: id, items })}/>}
      {!current && ready && page === 'overview' && !guidance.onboarded && <section className="panel-card guidance-intro">
        <h2>Make this workspace yours</h2>
        <p>Choose how much explanation you want while reviewing evidence.</p>
        <div className="guidance-options">{[['guided','Guide me'], ['standard','Some guidance'], ['expert','Keep it concise']].map(([level, label]) =>
          <button key={level} onClick={() => updateGuidance(chooseLevel(guidance,level))}>{label}</button>)}</div>
        <small>You can change this in Settings at any time.</small>
      </section>}
      {!current && ready && !['overview', 'assets', 'assessments'].includes(page) &&
        <WorkspacePanel key={page} page={page} items={items.map(item => item.records ? { ...item, progress: summarize(item) } : item)}
          open={(id,row) => { save({ current: id, items }); if(row)setModal({row}) }} report={id => { save({ current: id, items }); onSelect(id, true) }}
          create={() => setModal({ create: 'website' })} help={help}
          settings={guidance} setSettings={updateGuidance} setModal={setModal}/>}
      {current && !review && ready && listing && <p>Loading {listing.company}…</p>}
      {review && <><div className="intro between">
        <div>
          <button className="plain back" onClick={portfolio}><ArrowLeft/>Back to portfolio</button>
          <div className="title"><h1>{review.company}</h1></div>
          <div className="subtitle"><AssetIcon/>{review.url}<span/>{asset.name} assessment</div>
        </div>
        <div className="actions">
          {!readonly && <button onClick={() => setModal('evidence')}><FileInput/>Import evidence</button>}
          <button className="primary" onClick={() => onSelect(current, true)}><FileText/>View report</button>
        </div>
      </div>
      <Summary summary={summary}/>
      <Certificates key={`${current}:${review.version}`} api={api} review={review} user={user} refresh={refresh}/>
      <EvidencePlan review={review} signedIn={Boolean(user)} edit={row => setModal({ row })}/>
      {user && <section className="review-operations">
        {readonly ? <strong>Administrator review · Read-only evidence</strong> : <>
          {!user.cloud && <button onClick={() => setModal('insights')}>Collection &amp; analysis</button>}
          {(!user.cloud || !review.certificate) && <button onClick={() => setModal('request')}>{review.requested ? 'Withdraw review request' : 'Request certificate review'}</button>}
        </>}
      </section>}
      <Controls key={current} summary={summary} edit={row => setModal({ row })}/>
      <div className="bottom between">
        <small>Evidence review only · No live testing performed</small>
        {!readonly && <button className="plain" onClick={() => setModal('remove')}><Trash2/>Delete assessment</button>}
      </div>
      </>}
    </main>
    {user && modal?.copies && <Dialog title="Copy a local review" onClose={close}>
      {modal.copies.length === 0 ? <p>No local reviews on this device.</p> : <form onSubmit={event=>{
        event.preventDefault()
        const source = modal.copies.find(item => item.id === event.currentTarget.elements.source.value)
        perform(async()=>{
          const {item,copied} = await api('/api/copy-local', {id:source.id,company:source.company,type:assetType(source),
            url:source.url,records:source.records,authorized:true})
          save({current:item.id, items:[item,...items.filter(i=>i.id!==item.id)]},
            copied?'Copied. Your local review is unchanged.':'Opened the existing copy. No changes were made.')
        })
      }}>
        <p>Copy the current decisions and notes to {user.email}. The original stays on this device. Later edits stay separate.</p>
        <label>Review<select name="source" required defaultValue=""><option value="">Select a review</option>
          {modal.copies.map(i=><option key={i.id} value={i.id}>{i.company} · {i.url}</option>)}</select></label>
        <label><input type="checkbox" required/> I have permission to copy this review and its notes.</label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">Confirm copy</button>
      </form>}
    </Dialog>}
    {modal?.guide && <GuidePlayer guide={modal.guide} close={close}/>}
    {modal === 'account' && <Dialog title="Account" onClose={close}>
      <Account user={user} api={api} onLogout={() => { setUser(null); location.hash = '#/local' }}/>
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
      {(review.requested || review.certificate) && <p>Changing evidence withdraws the request and invalidates any certificate.</p>}
      <EvidenceForm review={review} onSave={replaceReview} close={close} user={user}/>
    </Dialog>}
    {modal?.create && <Dialog title="New assessment" onClose={close}>
      {error && <p role="alert">{error}</p>}
      <ReviewForm guidance={guidance.level} user={user} initialType={modal.create} close={close} onSave={create}/>
    </Dialog>}
    {modal?.row && <Dialog title={modal.row.title} onClose={()=>{if(!readonly)signal('back');close()}}>
      {error && <p role="alert">{error}</p>}
      <ReviewForm guidance={guidance.level} user={user} requested={review.requested || !!review.certificate} readonly={readonly} row={modal.row} close={close} onSave={({ status, note }) => {
        if (status === modal.row.status && note.trim() === modal.row.note) return close()
        replaceReview(updateRecord(review, modal.row.id, status, note))
      }}/>
    </Dialog>}
    {modal === 'remove' && <Dialog title="Delete assessment?" onClose={close}>
      <p>This removes the review, notes and prior versions for {review.company} ({review.url}) from {user ? 'this server and invalidates any certificate' : 'this browser'}. This cannot be undone.</p>
      {error && <p role="alert">{error}</p>}
      <footer><button onClick={close}>Cancel</button><button className="danger" onClick={remove}>Delete assessment</button></footer>
    </Dialog>}
    {modal === 'help' && <Dialog title="How the review works" onClose={close}>
      <p>Choose a website, mobile app, hardware group or firewall. Compare existing, authorized documentation to each question.</p>
      <p>Links and asset names are labels only. No targets are contacted, devices inspected or configurations collected. Installing the app adds offline access, not live testing.</p>
      <p><b>Supported:</b> You reviewed evidence that supports the control.<br/>
        <b>Needs action:</b> You documented an issue to follow up.<br/>
        <b>Unreviewed:</b> The status is unknown, not a pass or failure.</p>
      <p>Enter redacted notes or import dated JSON attestations. True means supported, false means needs action. Imports fill only empty controls. Sources and accuracy are not independently verified.</p>
      <p>Progress counts both supported controls and those needing action. It is not a security score. Priorities are suggested review priorities, not measured risk.</p>
      <p>{user ? 'Account records are stored on this server. Administrators can read shared requests.' : 'Local notes are stored unencrypted in this browser. Anyone with the browser profile may see them.'} Use redacted references only. Reports include saved notes. Up to 10 earlier versions remain available until deletion.</p>
    </Dialog>}
  </WorkspaceNavigation>
}

function Root() {
  const verify = new URLSearchParams(location.search).get('verify')
  const page = useRoute()
  const [user, setUser] = useState(null)
  const [requireMail, setRequireMail] = useState(true)
  const [connected, connect] = useState(guestHosting ? false : null)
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
    if (guestHosting) return
    if (verify || portable) { connect(false); return }
    const endSession = () => setUser(null)
    const sessionChanged = event => setUser(event.detail)
    window.addEventListener('hp-cloud-session', sessionChanged)
    window.addEventListener('hp-session-ended', endSession)
    request('/api/session').then(result => { setUser(result.user); setRequireMail(Boolean(result.requireMail)); connect(true) }).catch(() => connect(false))
    return () => {
      window.removeEventListener('hp-session-ended', endSession)
      window.removeEventListener('hp-cloud-session',sessionChanged)
    }
  }, [verify])
  if (page.page === 'live-review' && !verify) return <LiveReview/>
  if (page.page === 'architecture' && !verify) return <Architecture/>
  if (!verify && ['about','privacy','terms','methodology','home'].includes(page.page) && (page.page !== 'home' || !portable || location.hash === '#/' || import.meta.env.DEV) && !new URLSearchParams(location.search).has('billing')) return <Public page={page.page} user={user} connected={connected}/>
  if (guestHosting && (verify || page.page === 'sign-in')) return <>
    <header className="site-header"><nav className="between"><Brand href="./"/></nav></header>
    <main className="sign-page">
      <section className="preview-card">
        <p className="eyebrow">Local workspace</p>
        <h1>{verify ? 'Live certificate verification' : 'Account sign-in'} is unavailable on this guest site.</h1>
        <p>{verify ? 'Use the original verification link from the issuer to check the current status.'
          : 'You can save reviews in this browser without an account.'}</p>
        <a className="primary" href={verify ? './' : '#/'}>Return to HackerProof</a>
      </section>
    </main>
  </>
  if (verify) return <Verification id={verify} api={request}/>
  if (connected === null) return <main><p>Opening HackerProof…</p></main>
  if (page.page === 'demo') return <Demo/>
  if (page.page === 'sign-in') return <SignInPage requireMail={requireMail} key={page.mode} mode={page.mode} token={page.token} connected={connected} user={user} onLogin={setUser}/>
  const account = page.local ? null : user
  const base = page.local ? '#/local' : '#/workspace'
  return <App key={account?.id || 'guest'} connected={connected} online={online} user={account} setUser={setUser}
    localAccount={page.local && user} selected={page.id || null} view={page.view} report={Boolean(page.report)}
    onSelect={(id, report) => { location.hash = id ? `${base}/${id}${report ? '/report' : ''}` : base }}/>
}

createRoot(document.getElementById('root')).render(<Root/>)
