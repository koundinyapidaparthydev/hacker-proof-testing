import { Drawing } from './Motion'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight, ChevronRight, CircleCheck, CircleDashed, FileBadge, Layers3,
  Monitor, Play, Plus, Search, Server, TriangleAlert, Bell, ShieldCheck,
} from 'lucide-react'
import { assets } from './assets'
import { assetType, summarize } from './review'
import { grade } from './grading'
import { assetIcons, cardStatus, Dialog } from './ui.jsx'
import shield from './shield.svg'
import assessmentMP4 from './assessment-guide.mp4?inline'
import assessmentWebM from './assessment-guide.webm?inline'
import evidenceMP4 from './evidence-guide.mp4?inline'
import evidenceWebM from './evidence-guide.webm?inline'
import './dashboard.css'
import { HowItWorks } from './motion-kit'

const guides = [
  {
    id: 'scope', title: 'Create an assessment', mp4: assessmentMP4, webm: assessmentWebM,
    description: 'Choose an asset type and set up your checklist.',
    transcript: 'Choose the asset type, then enter a company name and a link or nickname. For hardware, use a group nickname without device identifiers. Confirm you’re authorized to review the records. Select Create assessment to open the checklist.',
  },
  {
    id: 'review', title: 'Review evidence', mp4: evidenceMP4, webm: evidenceWebM,
    description: 'Record decisions, plan follow-ups and export a report.',
    transcript: 'Open a control and compare the question with your records. If a handover needs approval, choose Needs action, add a redacted note and select Save review. Check the Action plan for follow-ups. Select View report, then Print / Save PDF.',
  },
]

export function GuidePlayer({ guide, close }) {
  const [error, setError] = useState(false)
  const video = useRef(null)
  useEffect(() => {
    const player = video.current
    // Only mounted by an explicit Play action. Some phones preload metadata only.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      player.play().catch(() => { /* Native controls remain available. */ })
    }
    return () => player.pause()
  }, [])
  return <Dialog title={guide.title} onClose={close}>
    <video ref={video} controls playsInline muted preload="metadata" aria-label={guide.title} aria-describedby="guide-text">
      <source src={guide.mp4} type="video/mp4"/>
      <source src={guide.webm} type="video/webm" onError={() => setError(true)}/>
    </video>
    {error && <p role="alert">This browser couldn’t play the video. Follow the steps below.</p>}
    <small>Silent video · 16 seconds</small>
    <p id="guide-text">{guide.transcript}</p>
  </Dialog>
}

function GuideArtwork({ id }) {
  return <span className={`guide-art ${id}`} aria-hidden="true">
    <svg viewBox="0 0 190 116" fill="none">
      {id === 'scope' ? <g transform="rotate(-10 115 53)">
        <rect x="54" y="22" width="128" height="88" rx="9" fill="#0b525c" opacity=".6"/>
        <rect x="48" y="15" width="128" height="88" rx="9" fill="#dbfff7"/>
        <path d="M48 34h128" stroke="#81c9c1" strokeWidth="1"/>
        {[58,66,74].map(x => <circle key={x} cx={x} cy="25" r="2.2" fill="#239b91"/>)}
        <circle cx="81" cy="69" r="22" fill="#9ce1ce"/>
        <path d="M81 61v16M73 69h16" stroke="#086158" strokeLinecap="round"/>
        <path d="M115 55h44m-44 11h31m-31 11h23" stroke="#6db9b2" strokeLinecap="round" style={{ strokeWidth: 5 }}/>
        <path d="M132 71l9 36 8-11 11 12 7-7-11-11 13-4Z" fill="#0b494e" stroke="white"/>
      </g> : <g transform="rotate(10 123 60)">
        <rect x="80" y="9" width="89" height="110" rx="9" fill="#9486ed"/>
        <rect x="71" y="3" width="90" height="110" rx="9" fill="#f0efff"/>
        <rect x="95" y="-1" width="42" height="15" rx="6" fill="#9a8ee2"/>
        {[34,59,84].map(y => <g key={y}>
          <circle cx="91" cy={y} r="8" fill="#7967d4"/>
          <path d={`M87 ${y}l3 3 5-6`} stroke="white" strokeLinecap="round"/>
          <path d={`M110 ${y-2}h37m-37 7h25`} stroke="#a69ee4" strokeLinecap="round" style={{ strokeWidth: 4 }}/>
        </g>)}
        <circle cx="151" cy="85" r="20" fill="#463a99" stroke="#d0c8ff"/>
        <path d="M141 85l7 7 13-15" strokeLinecap="round" strokeLinejoin="round" stroke="white" style={{ strokeWidth: 4 }}/>
      </g>}
    </svg>
    <span><Play/></span>
  </span>
}

export function Guides({ play }) {
  return <section className="guides" aria-labelledby="guides-title">
    <h2 id="guides-title">Video guides</h2>
    <div className="guide-grid">{guides.map(guide =>
      <button key={guide.id} onClick={() => play(guide)} aria-label={`Play ${guide.title}`}>
        <GuideArtwork id={guide.id}/>
        <span className="guide-info"><strong>{guide.title}</strong>
          <small>{guide.description}</small>
          <span>0:16</span>
        </span>
      </button>)}</div>
  </section>
}

function Start({ create }) {
  return <section className="start-panel" aria-label="Start a review">
    <img src={shield} alt=""/>
    <div>
      <h2>Start your first assessment</h2>
      <p>Choose an asset to review its documentation, track evidence and build a report.</p>
      <div className="start-options">{Object.entries(assets).map(([type, item]) => {
        const Icon = assetIcons[type]
        return <button key={type} onClick={() => create(type)}><Icon/>{item.name}<ArrowUpRight/></button>
      })}</div>
    </div>
  </section>
}

export function toCard(item) {
  if (!item.records) return item
  const { reviewed, rows, percent, actions } = summarize(item)
  return { ...item, grade: grade(item), progress: { reviewed, total: rows.length, percent, pending: rows.length - reviewed, action: actions.length } }
}

function Portfolio({ items, filter, setFilter, query, setQuery, reminders, open, user }) {
  const cards = useMemo(() => items.map(toCard), [items])
  const messages = new Map(reminders.map(entry => [entry.id, entry.reminder]))
  const filters = [
    ['all', 'Assets', Layers3, () => true],
    ['evidence', 'Need evidence', CircleDashed, item => item.grade === 'U' || item.returnReason || item.certificate?.needsUpdate],
    ['action', 'Needs action', TriangleAlert, item => item.progress?.action > 0],
    ...(user ? [
      ['pending', 'In review', CircleCheck, item => cardStatus(item).key === 'pending'],
      ['issued', 'Certificates', FileBadge, item => item.certificate?.status === 'valid'],
      ['expiring', 'Reminders', Bell, item => messages.has(item.id)],
    ] : [['complete', 'Reviewed', CircleCheck, item => item.progress?.percent === 100]]),
  ]
  const matches = filters.find(([id]) => id === filter)[3]
  const search = query.trim().toLowerCase()
  const shown = cards.filter(item => matches(item) &&
    `${item.company} ${item.url} ${assets[assetType(item)].name}`.toLowerCase().includes(search))
  return <section className="portfolio" aria-label="Asset portfolio">
    <div className={`portfolio-stats ${user ? 'server' : ''}`}>
      {filters.map(([id, label, Icon, predicate]) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
        <Icon/><strong>{cards.filter(predicate).length}</strong><span>{label}</span>
      </button>)}
    </div>
    <div className="portfolio-toolbar between">
      <h2>Assessments</h2>
      <div className="filters"><div><Search/><input type="search" aria-label="Search assessments" placeholder="Search assessments"
        value={query} onChange={event => setQuery(event.target.value)}/></div></div>
    </div>
    {!shown.length && <div className="empty" role="status">No matching assessments.
      <button onClick={() => { setQuery(''); setFilter('all') }}>Clear filters</button></div>}
    <div className="asset-list">{shown.map(item => {
      const status = cardStatus(item)
      const Icon = assetIcons[assetType(item)]
      return <button key={item.id} onClick={() => open(item.id)}>
        <span className="asset-symbol"><Icon/></span>
        <span className="asset-name">
          <strong>{item.company}</strong>
          <small>{assets[assetType(item)].name} · {item.url}</small>
          {status.key === 'issued' && <small>Expires {new Date(item.certificate.expires).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })} PT</small>}
          {messages.has(item.id) && <small>{messages.get(item.id)}</small>}
        </span>
        {item.progress && <span className="asset-progress">
          <small>{item.progress.reviewed} of {item.progress.total} reviewed · Grade {item.grade}</small>
          <progress max="100" value={item.progress.percent} aria-label="Review progress"/>
        </span>}
        <span className={`status-chip ${status.key}`}>{!user && status.key === 'ready' ? 'Reviewed' : status.label}</span>
        <ChevronRight className="go"/>
      </button>
    })}</div>
  </section>
}

function ReviewNext({ items, open, create }) {
  const cards = items.map(toCard)
  const total = cards.reduce((sum,item)=>sum+item.progress.total,0)
  const done = cards.reduce((sum,item)=>sum+item.progress.reviewed,0)
  const next = cards.find(item => item.progress?.reviewed < item.progress?.total || item.grade === 'U')
  return <section className="review-next" aria-label="Recommended next step">
    <div className="portfolio-dial">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44"/>
        <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={`${total ? done*100/total : 0} 100`}/>
      </svg>
      <strong style={{fontSize:String(total).length > 3 ? 12 : undefined}}>{done}/{total}</strong><small>Reviewed</small>
    </div>
    <div className="next-label"><span className="signal-dot"/> NEXT STEP</div>
    <div className="next-content">
      <div><h2>{next ? `Continue ${next.company}` : 'Start an assessment'}</h2>
        <p>{next ? 'Review the remaining evidence and keep your assessment moving.' : 'Choose an asset, review its documentation and track your decisions.'}</p></div>
      <button className="primary" onClick={() => next ? open(next.id) : create('website')}>
        {next ? 'Continue review' : 'Create assessment'} <ArrowUpRight/>
      </button>
    </div>
  </section>
}

export function Dashboard({ view = 'overview', setModal, temporary, ...portfolio }) {
  const create = type => setModal({ create: type })
  return <div className="dashboard" key={view}>
    <div className="dashboard-title between">
      <div><h1>{view === 'overview' ? 'Assessment dashboard' : view === 'assets' ? 'My assets' : 'Assessments'}</h1>
        <span>{portfolio.user ? <><Server/>Account workspace</> :
          <><Monitor/>Local workspace <i/> {temporary ? 'Temporary changes' : 'Saved in this browser'}</>}</span>
      </div>
      {(view !== 'overview' || !portfolio.items.length) && <Drawing kind={view}/>}
      <button className="primary" onClick={() => create('website')}><Plus/>New assessment</button>
    </div>
    {view === 'overview' && portfolio.items.length > 0 && <ReviewNext items={portfolio.items} open={portfolio.open} create={create}/>}
    {view === 'assets' && portfolio.items.length > 0 ? <section className="inventory">
      {Object.entries(assets).map(([type, asset]) => {
        const group = portfolio.items.filter(item => assetType(item) === type)
        return <section key={type} className="panel-card">
          <h2>{asset.name} · {group.length}</h2>
          <div className="panel-list">{group.map(item => <button key={item.id} onClick={() => portfolio.open(item.id)}>
            <strong>{item.company}</strong><span>{item.url}</span><ChevronRight/>
          </button>)}</div>
          <button onClick={() => create(type)}><Plus/>Add {asset.name.toLowerCase()}</button>
        </section>
      })}
    </section> : portfolio.items.length ? <Portfolio {...portfolio}/> : <Start create={create}/>}
    {view === 'overview' && <HowItWorks/>}
    {view === 'overview' && <Guides play={guide => setModal({ guide })}/>}
    <div className="dashboard-note"><ShieldCheck/>Documentation only. HackerProof never visits links or inspects devices.</div>
  </div>
}
