import {chooseLevel} from './guidance'
import { Drawing } from './Motion'
import { cardStatus } from './ui.jsx'
import { grade } from './grading'
import { Lessons } from './Lessons'
import React, { useState } from 'react'
import { Guides } from './Dashboard'
import { LayoutDashboard, Layers3, ClipboardList, ListChecks, FileBadge, FileText, BookOpen, Settings, Menu, X, ShieldCheck, Download, Plus, ChevronRight, Search } from 'lucide-react'

const links = [
  ['overview', 'Overview', LayoutDashboard], ['assets', 'My assets', Layers3],
  ['assessments', 'Assessments', ClipboardList], ['actions', 'Action center', ListChecks],
  ['certificates', 'Certificates', FileBadge], ['reports', 'Reports', FileText],
  ['learning', 'Learning center', BookOpen], ['settings', 'Settings', Settings],
]
export const pageName = page => links.find(([id]) => id === page)?.[1] || 'Assessment'

export function WorkspaceNavigation({ page, go, children, help, install, account }) {
  const [menu, setMenu] = useState(false)
  const active = links.findIndex(([id])=>id===page)
  const select = id => { go(id); setMenu(false) }
  React.useEffect(() => {
    if (!menu) return
    const close = event => { if (event.key === 'Escape') setMenu(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menu])
  return <div className="app-layout">
    <aside className={`app-sidebar ${menu ? 'is-open' : ''}`}>
      <div className="side-brand"><button className="brand-button" onClick={() => select('overview')}><span className="brand-mark"><ShieldCheck/></span> HackerProof</button>
        <button className="side-close" aria-label="Close navigation" onClick={() => setMenu(false)}><X/></button></div>
      <div className="side-caption">WORKSPACE</div>
      <nav aria-label="Workspace"><div className="side-links" style={{'--active': Math.max(active,0)}}>
        <i className="nav-marker" hidden={active < 0} aria-hidden="true"/>{links.map(([id, name, Icon]) =>
        <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => select(id)}><Icon/>{name}</button>)}</div>
      <div className="side-bottom"><button onClick={() => {setMenu(false); help()}}><BookOpen/>Methodology</button>
        <button onClick={() => {setMenu(false); install()}}><Download/>Install app</button></div></nav>
    </aside>
    {menu && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMenu(false)}/>}
    <div className="app-content">
      <header className="app-top"><button className="nav-toggle" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu/></button>
        <div className="crumb">Portfolio <ChevronRight/> <strong>{pageName(page)}</strong></div>
        <div className="top-account">{account}</div>
      </header>
      {children}
    </div>
  </div>
}

export function WorkspacePanel({ page, items, open, create, report, help, settings, setSettings, setModal }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const title = <div className="section-heading"><h1>{pageName(page)}</h1><Drawing kind={page}/></div>
  if (page === 'settings') return <section className="workspace-panel">{title}
    <p>Choose how much guidance you see in this browser.</p>
    <div className="panel-card"><h2>Guidance</h2><label>Experience level
      <select value={settings.level} onChange={e => setSettings(chooseLevel(settings,e.target.value))}>
        <option value="guided">Guided</option><option value="standard">Standard</option><option value="expert">Expert</option>
      </select></label><label><input type="checkbox" checked={settings.adapt} onChange={e => setSettings({ ...chooseLevel(settings,settings.level), adapt: e.target.checked })}/> Suggest guidance based on activity</label>
      <div className="guidance-preview" aria-live="polite">
        <b>Example from an access review</b>
        <p key={settings.level}>{{
          guided:'Who approved access? Look for a manager’s signature on the review. Record the date and a reference to the signed document.',
          standard:'Who approved access? Reference the signed review and its date.',
          expert:'Reference the dated access approval.'
        }[settings.level]}</p>
      </div>
      <small>Frequent saves can prompt shorter guidance. Opening help twice or closing three unsaved reviews can prompt more detail. You choose whether to switch. These preferences stay in this browser.</small></div>
  </section>
  if (page === 'learning') return <section className="workspace-panel">{title}
    <p>Understand evidence reviews with short guides.</p>
    <Lessons/>
    <Guides play={guide => setModal({ guide })}/>
    <div className="panel-card"><h2>Review methodology</h2><p>Learn what each review status means and how evidence is used.</p><button onClick={help}><BookOpen/>Read methodology</button></div>
  </section>
  if (page === 'actions') {
    const entries = items.flatMap(item => item.progress?.rows
      ? item.progress.rows.filter(row => row.status !== 'supported').map(row => ({ item, row }))
      : item.progress?.action || item.progress?.pending ? [{ item, row: null }] : [])
    const shown = entries.filter(({ item, row }) =>
      (status === 'all' || (row ? row.status === status : item.progress?.[status] > 0)) &&
      `${item.company} ${row?.title || ''} ${row?.priority || ''}`.toLowerCase().includes(query.toLowerCase()))
      .sort((a,b) => Number(b.row?.status === 'action') - Number(a.row?.status === 'action'))
    return <section className="workspace-panel">{title}
      <p>Find missing evidence and follow-ups across your assessments.</p>
      <label className="panel-search"><Search/><input type="search" placeholder="Search actions" value={query}
        onChange={e => setQuery(e.target.value)}/></label>
      <div className="guidance-options">{[['all','All'],['action','Needs action'],['pending','Unreviewed']].map(([value,label])=>
        <button key={value} aria-pressed={status === value} onClick={()=>setStatus(value)}>{label}</button>)}</div>
      <div className="panel-list" key={status}>{shown.map(({ item, row }) =>
        <button key={item.id + (row?.id || '')} onClick={() => open(item.id, row)}>
          <ListChecks/><span><strong>{row?.title || item.company}</strong>
            <small>{row ? `${item.company} · ${row.priority} · ${row.status === 'action' ? 'Needs action' : 'Unreviewed'}` : `${item.progress?.action || 0} need action · ${item.progress?.pending || 0} unreviewed`}</small>
            {row && <small>{row.status === 'action' ? row.action : row.evidence}</small>}</span><ChevronRight/>
        </button>)}</div>
      {!shown.length && <div className="panel-card"><p>{query ? 'No matching actions.' : 'No follow-ups to show.'}</p>
        {!items.length && <button onClick={create}><Plus/>Create an assessment</button>}</div>}
    </section>
  }
  if (page === 'reports' || page === 'certificates') {
    const reports = page === 'reports'
    const local = items.length > 0 && !items[0].owner
    return <section className="workspace-panel">
      {title}
      <p>{reports ? 'Open a report to compare saved versions and review the notes. Check them before printing or saving a PDF.'
        : local ? 'Local grades are private. A reviewer can issue a certificate only for a shared account assessment.'
        : 'Check review status and expiry. Open an assessment to manage reviewer access.'}</p>
      {reports && document.querySelector('link[rel="manifest"]') && <p><a href="./website.html">Website checks and saved reports ↗</a></p>}
      <div className="panel-list">{items.map(item => {
        const p = item.progress
        const gaps = p.actions?.length ?? p.action
        const rating = item.records ? grade(item) : item.grade
        const state = cardStatus({...item, grade:rating})
        return <button key={item.id} onClick={() => reports ? report(item.id) : open(item.id)}>
          {reports ? <FileText/> : <FileBadge/>}
          <span><strong>{item.company}</strong><small>{item.url}</small>
            {reports ? <>
              <progress max="100" value={p.percent} aria-label="Review completion"/>
              <small>{p.reviewed} of {p.rows?.length ?? p.total} reviewed · {gaps} need action</small>
            </> : <small>{local ? 'Local grade '+rating+' · No certificate' : state.label}
              {item.certificate?.expires && ' · Expiry '+new Date(item.certificate.expires).toLocaleDateString()}</small>}
          </span><ChevronRight/>
        </button>
      })}</div>
      {!items.length && <button onClick={create}><Plus/>Create an assessment</button>}
    </section>
  }
  return null
}
