import { Drawing } from './Motion'
import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw, Check, ArrowUpRight, Plus, CornerDownRight } from 'lucide-react'
import { Brand } from './ui'
import { CountUp, HowItWorks, Reveal, Ticker } from './motion-kit'
import './public.css'

const scenes = ['Evidence', 'Decision', 'Report']
const motionQuery = '(prefers-reduced-motion: reduce)'

function useVisible(ref, threshold = 0) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setVisible(true)
      return
    }
    let inView = false
    const update = () => setVisible(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= threshold
      update()
    }, { threshold })
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [ref, threshold])
  return visible
}

function Evidence({ approved }) {
  return <>
    <div className="ledger">Accounts checked <strong>42 / 42</strong></div>
    <div className="account-grid" aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => <i key={i} style={{ '--i': i }}/>)}
    </div>
    <div className="ledger approval">Manager approval
      <span className="stamp" data-ok={approved}>{approved ? 'Signed' : 'Missing'}</span>
    </div>
  </>
}

function Walkthrough() {
  const container = useRef(null)
  const tabs = useRef(null)
  const visible = useVisible(container, .55)
  const [step, setStep] = useState(0)
  const [approved, choose] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia(motionQuery).matches)
  const [mode, setMode] = useState(reduced ? 'manual' : 'playing')
  const playing = mode === 'playing'

  useEffect(() => {
    const preference = matchMedia(motionQuery)
    const change = () => {
      setReduced(preference.matches)
      setMode('manual')
    }
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])

  function jump(index, focus = false) {
    setMode('manual')
    setStep(index)
    if (focus) tabs.current.children[index].focus({ preventScroll: true })
  }

  function playback() {
    if (step === 2) {
      choose(false)
      setStep(0)
    }
    setMode(playing ? 'paused' : 'playing')
  }

  function fan(event) {
    if (reduced || event.pointerType !== 'mouse') return
    const target = event.currentTarget
    const { left, width } = target.getBoundingClientRect()
    const amount = event.type === 'pointerleave' ? 0 : ((event.clientX - left) / width - .5) * 12
    target.style.setProperty('--drift', amount + 'px')
  }

  function handleKey(event) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    jump((step + (event.key === 'ArrowRight' ? 1 : 2)) % 3, true)
  }

  return <section className="walk" aria-label="Interactive example" ref={container}
    data-mode={mode} data-visible={visible}>
    <div className="walkbar"><b>Northstar Commerce</b><span>Fictional review</span></div>
    <div className="deck" onPointerMove={fan} onPointerLeave={fan}>
      <div className="sheet" key={step} aria-live="polite">
        <div className="folio"><span>AC / 03 · {scenes[step]}</span><span>0{step+1} / 03</span></div>
        <h2>Who still has access?</h2>
        {step === 0 && <Evidence approved={approved}/>}
        {step === 1 && <div className="question">
          <p>Has the manager supplied approval?</p>
          <div className="decide" onFocus={() => { if (playing) setMode('manual') }}
            onPointerDown={() => setMode('manual')}>
            {[false, true].map(value => <button key={String(value)} aria-pressed={approved === value}
              onClick={() => { choose(value); jump(2, true) }}>
              {value ? 'Yes, confirmed' : 'Still missing'}
              {approved === value && <svg className="pencil-loop" aria-hidden="true" viewBox="0 0 180 60" preserveAspectRatio="none">
                <path pathLength="1" d="M127 10 C74 0 5 10 5 31 C5 65 170 58 175 28 C180 6 114 2 69 7"/>
              </svg>}
            </button>)}
          </div>
          <small><CornerDownRight/>Choose an answer to update the report.</small>
        </div>}
        {step === 2 && <div className="verdict" data-ok={approved}>
          <strong>{approved ? <Check/> : <ArrowUpRight/>}{approved ? 'Supported' : 'Needs action'}</strong>
          <p>{approved ? 'Approval recorded. No open follow-up.' : 'Request the signed review from the access manager.'}</p>
          <button onClick={() => jump(1, true)}>Change decision <RotateCcw/></button>
        </div>}
      </div>
    </div>
    <div className="playbar" ref={tabs} onKeyDown={handleKey}>
      {scenes.map((scene, index) => <button key={scene} aria-pressed={index === step}
        onClick={() => jump(index)}>{scene}</button>)}
      {!reduced && <button aria-label={playing ? 'Pause' : step === 2 ? 'Replay' : 'Play'} onClick={playback}>
        {playing ? <Pause/> : step === 2 ? <RotateCcw/> : <Play/>}
      </button>}
    </div>
    <div className="timeline" aria-hidden="true">
      {scenes.map((scene, index) => <span key={scene} data-done={index < step}>
        {step === index && <i onAnimationEnd={() => {
          if (!playing || step >= 2) return
          if (step === 1) setMode('manual')
          setStep(step + 1)
        }}/>}
      </span>)}
    </div>
  </section>
}

const process = [
  ['Choose a scope', 'Label a site, app, hardware group or firewall.', 'Northstar Commerce picks its storefront. The website address is a label. HackerProof never visits it.'],
  ['Review the evidence', 'Reference a policy or approval. Leave unanswered questions open.', 'The team checked 42 accounts. The manager’s sign-off is missing, so the reviewer records a follow-up.'],
  ['Share the outcome', 'Preview the report and check private notes before printing.', 'The report lists the missing sign-off. Once the manager supplies it, change the decision and preview the updated report.'],
]

function Method() {
  const section = useRef(null)
  const visible = useVisible(section)
  const [opened, setOpened] = useState(null)
  const [revealed, reveal] = useState(false)
  useEffect(() => { if (visible) reveal(true) }, [visible])
  return <section className="method" ref={section} data-revealed={revealed}>
    <h2>From records to a report</h2>
    {process.map(([name, description, example], index) => <div key={name} style={{ '--i': index }}>
      <h3><button onClick={() => setOpened(opened === index ? null : index)}
        aria-expanded={opened === index} aria-controls={'example-' + index}>
        <b>0{index + 1}</b><strong>{name}</strong><span>{description}</span><Plus/>
      </button></h3>
      <div id={'example-' + index} aria-hidden={opened !== index}>
        <p><span>{example}</span></p>
      </div>
    </div>)}
  </section>
}

const examples = [
  ['Multi-factor authentication', 'Supported'], ['Role-based access', 'Needs action'],
  ['Encryption in transit', 'Supported'], ['Backup & recovery', 'Unreviewed'],
  ['Audit logging', 'Supported'], ['Data retention', 'Needs action'],
  ['Secret management', 'Supported'], ['Account offboarding', 'Unreviewed'],
]

const kinds = [
  ['assessments', 'Website', 'Access, encryption, backups and release approvals.'],
  ['assets', 'Mobile app', 'Permissions, storage, SDKs and distribution.'],
  ['settings', 'Hardware', 'Custody, firmware, repair and retirement.'],
  ['lock', 'Firewall', 'Policies, exceptions, changes and recertification.'],
]

// Pointer tilt is decoration only. Keyboard and touch users get the same static card.
function tilt(event) {
  if (event.pointerType !== 'mouse' || matchMedia(motionQuery).matches) return
  const card = event.currentTarget
  const { left, top, width, height } = card.getBoundingClientRect()
  const leaving = event.type === 'pointerleave'
  card.style.setProperty('--rx', leaving ? '0deg' : (.5 - (event.clientY - top) / height) * 8 + 'deg')
  card.style.setProperty('--ry', leaving ? '0deg' : ((event.clientX - left) / width - .5) * 8 + 'deg')
}

function Scopes({ user }) {
  return <Reveal as="section" className="scopes" aria-labelledby="scopes-title">
    <h2 id="scopes-title">Pick what you review</h2>
    <div className="scope-grid">{kinds.map(([drawing, name, text], index) =>
      <a key={name} href={user ? '#/workspace' : '#/local'} onPointerMove={tilt} onPointerLeave={tilt} style={{ '--i': index }}>
        <Drawing kind={drawing}/><strong>{name}</strong><span>{text}</span><ArrowUpRight/>
      </a>)}</div>
  </Reveal>
}

function Facts() {
  return <Reveal as="section" className="facts" aria-label="What is inside">
    {[[4, 'asset types'], [12, 'website controls'], [320, 'short lessons'], [10, 'saved versions per assessment']].map(([value, label]) =>
      <div key={label}><strong><CountUp value={value}/></strong><span>{label}</span></div>)}
  </Reveal>
}

function Inside() {
  return <Reveal as="section" className="inside">
    <div><b>Under the hood</b><h2>See how it is built</h2>
      <p>The architecture, the live review flow and the privacy boundaries, drawn as animated diagrams.</p></div>
    <a className="ink" href="#/architecture">Open the architecture <ArrowRight/></a>
  </Reveal>
}

function Home({ user }) {
  const hosted = location.protocol !== 'file:' && (import.meta.env.DEV || document.querySelector('link[rel=manifest]'))
  return <>
    <section className="hero">
      <div className="hero-glow" aria-hidden="true"/>
      <div className="pitch">
        <b>Security documentation review</b>
        <h1>
          <span>What can you</span>{' '}
          <span><em>prove<svg aria-hidden="true" viewBox="0 0 220 22" preserveAspectRatio="none">
            <path pathLength="1" d="M4 16 Q90 -1 214 8 Q146 9 85 18"/>
          </svg></em> about</span>{' '}
          <span>your security?</span>
        </h1>
        <p>Review your records, flag missing evidence and build a report you can explain.</p>
        <div className="links">
          {hosted && <a className="website-cta" href="./website.html">Check a website <ArrowRight/></a>}
          <a className="ink demo-cta" href={hosted ? "#/live-review" : "#/demo"}>Try the demo <ArrowRight/></a>
          <a href={user ? '#/workspace' : '#/local'}>{user ? 'My workspace' : 'Start a guest review'} <ArrowUpRight/></a>
        </div>
      </div>
      <div className="stage">
        <span className="chip chip-a" aria-hidden="true"><Check/> Policy referenced</span>
        <span className="chip chip-b" aria-hidden="true"><ArrowUpRight/> Sign-off missing</span>
        <Walkthrough/>
      </div>
    </section>
    <Ticker items={examples} label="Example control decisions"/>
    <Facts/>
    {hosted && <a className="release-path" href="./website.html#demo">
      <div><b>INTERACTIVE REPORT · SAMPLE STORE</b><h2>What changed since the last release?</h2>
        <p>The score stayed at 79. See which two checks broke and which two improved.</p></div>
      <span>Compare releases <ArrowUpRight/></span>
    </a>}
    <Method/>
    <Scopes user={user}/>
    <HowItWorks/>
    <Inside/>
  </>
}
const info={
 about:['About HackerProof','A review should leave a record someone else can follow.', 'HackerProof helps owners and professional reviewers connect a security decision to the document behind it. Start with a website, mobile app, hardware group or firewall.','You supply the records. The documentation workspace does not visit the target. The separate website quality check can read selected public HTML with permission. A completed checklist can still have unresolved issues.'],
 methodology:['How reviews work','A decision needs a source.', 'Mark a control supported when the evidence answers the question. Choose needs action for a documented gap. Leave unknown answers unreviewed.','Progress counts decisions. Grade U means missing or outdated evidence. A means all controls are supported, B means one lower-priority gap, C means several and D means a high-priority gap. A private grade is no guarantee of security.'],
 privacy:['Privacy','Choose where your records live.', 'Guest reviews stay unencrypted in this browser. Clearing site data removes them. Anyone using the profile may see them.','The website quality check reads selected pages from your browser or from files you choose. Saving a website check keeps up to 30 reports per starting URL in this browser. Repeat checks run while the checker is open and catch up once on return. Delete history to stop them. On the hosted site, verified account reviews sync through Firebase. Only reports you explicitly copy to your account include website results. File contents and browser schedules stay local. Workspaces retain up to 10 prior versions with notes until the assessment is deleted. Sharing exposes current notes to reviewers. Check reports before sharing and omit secrets and personal details.'],
 terms:['Terms of use','Review only records you are authorized to use.', 'Use redacted references. Keep original documents with their owner. Check your scope before requesting a review.','Reports describe documentation at the time of review. They do not establish compliance or independent certification.']
}
export function Public({page,user,connected}){
 const article=info[page]
 return <div className="public"><header><nav><Brand/><a href="#/methodology">How it works</a><a href="#/about">About</a><a href="#/architecture">Architecture</a>
 {connected&&!user&&<a href="#/sign-in">Sign in</a>}<a className="ink" href={connected&&!user?'#/sign-up':'#/workspace'}>{connected&&!user?'Create account':'Open workspace'}<ArrowUpRight/></a></nav></header>
 <main>{article ? <section className="essay" key={page}>
   <div className="essay-heading"><b>{article[0]}</b><Drawing kind={{about:'learning',methodology:'actions',privacy:'lock',terms:'reports'}[page]}/></div><h1>{article[1]}</h1>
   {article.slice(2).map(t => <p key={t}>{t}</p>)}
   <a href="#/demo">Explore the example →</a>
 </section> : <Home user={user}/>}</main>
 <footer><a href="#/">HackerProof</a>{Object.keys(info).map(k=><a href={'#/'+k} key={k}>{info[k][0]}</a>)}<a href="#/architecture">Architecture</a><a href="#/local">Local workspace</a></footer></div>
}
