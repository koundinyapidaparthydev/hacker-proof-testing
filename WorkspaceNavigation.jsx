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
      <nav aria-label="Workspace"><div className="side-links">{links.map(([id, name, Icon]) =>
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
  if (page === 'settings') return <section className="workspace-panel"><h1>Settings</h1>
    <p>Choose how much guidance you see in this browser.</p>
    <div className="panel-card"><h2>Guidance</h2><label>Experience level
      <select value={settings.level} onChange={e => setSettings({ ...settings, level: e.target.value })}>
        <option value="guided">Guided</option><option value="standard">Standard</option><option value="expert">Expert</option>
      </select></label><label><input type="checkbox" checked={settings.adapt} onChange={e => setSettings({ ...settings, adapt: e.target.checked })}/> Suggest guidance based on activity</label>
      <small>With adaptation enabled, guidance becomes more concise after three saved reviews. Preferences stay in this browser.</small></div>
  </section>
  if (page === 'learning') return <section className="workspace-panel"><h1>Learning center</h1>
    <p>Understand evidence reviews with short guides.</p>
    <Guides play={guide => setModal({ guide })}/>
    <div className="panel-card"><h2>Review methodology</h2><p>Learn what each review status means and how evidence is used.</p><button onClick={help}><BookOpen/>Read methodology</button></div>
  </section>
  if (page === 'actions') {
    const entries = items.flatMap(item => item.progress?.rows
      ? item.progress.rows.filter(row => row.status !== 'supported').map(row => ({ item, row }))
      : [{ item, row: null }])
    const shown = entries.filter(({ item, row }) =>
      `${item.company} ${row?.title || ''} ${row?.priority || ''}`.toLowerCase().includes(query.toLowerCase()))
    return <section className="workspace-panel"><h1>Action center</h1>
      <p>Find missing evidence and follow-ups across your assessments.</p>
      <label className="panel-search"><Search/><input type="search" placeholder="Search actions" value={query}
        onChange={e => setQuery(e.target.value)}/></label>
      <div className="panel-list">{shown.map(({ item, row }) =>
        <button key={item.id + (row?.id || '')} onClick={() => open(item.id)}>
          <ListChecks/><span><strong>{row?.title || item.company}</strong>
            <small>{row ? `${item.company} · ${row.priority} · ${row.status === 'action' ? 'Needs action' : 'Unreviewed'}` : 'Open assessment to view follow-ups'}</small>
            {row && <small>{row.status === 'action' ? row.action : row.evidence}</small>}</span><ChevronRight/>
        </button>)}</div>
      {!shown.length && <div className="panel-card"><p>{query ? 'No matching actions.' : 'No follow-ups to show.'}</p>
        {!items.length && <button onClick={create}><Plus/>Create an assessment</button>}</div>}
    </section>
  }
  if (page === 'reports' || page === 'certificates') return <section className="workspace-panel">
    <h1>{pageName(page)}</h1><p>{page === 'reports' ? 'Choose an assessment to view its report.' : 'Open an assessment to view certificate options and status.'}</p>
    <div className="panel-list">{items.map(item => <button key={item.id} onClick={() => page === 'reports' ? report(item.id) : open(item.id)}>
      {page === 'reports' ? <FileText/> : <FileBadge/>}<span><strong>{item.company}</strong><small>{item.url}</small></span><ChevronRight/></button>)}</div>
    {!items.length && <button onClick={create}><Plus/>Create an assessment</button>}
  </section>
  return null
}
