import React, { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Download, ShieldCheck } from 'lucide-react'
import { sample, summarize, updateRecord } from './review'
import { assets } from './assets'
import { EvidencePlan } from './EvidencePlan.jsx'
import { Certificates } from './Certificates.jsx'
import { grade, rubric } from './grading'
import { Brand, Controls, Dialog, Report, ReviewForm, Summary } from './ui.jsx'
import { Install, useInstall } from './Install.jsx'
import { SignIn } from './Account.jsx'

const preview = {
  ...sample,
  records: { ...sample.records, mfa: { status: 'pending', note: '' } },
}

export function Landing({ connected, online, user, signedIn }) {
  const guestSite = import.meta.env.MODE === 'firebase'
  const install = useInstall()
  const [review, setReview] = useState(preview)
  const [row, setRow] = useState(null)
  const [installOpen, setInstallOpen] = useState(false)
  const summary = summarize(review)
  const letter = grade(review)
  const next = summary.rows.find(item => item.status === 'pending') || summary.rows.find(item => item.status === 'action')
  return <>
    <header className="site-header"><nav className="between">
      <Brand/>
      <div className="site-links">
        <a href="#/demo">Try demo</a>
        {connected && <a href={signedIn ? '#/workspace' : '#/sign-in'}>{signedIn ? 'Account workspace' : 'Sign in'}</a>}
        <a className="primary" href={signedIn ? '#/local' : '#/workspace'}>Open local workspace</a>
      </div>
    </nav></header>
    <main className="landing">
      <section className="hero">
        <p className="eyebrow">Documentation review workspace</p>
        <h1>Record what you already know about a website, app, device group or firewall.</h1>
        <p>HackerProof stores labels and evidence decisions. It does not visit links, inspect equipment or run tests. Grades and certificates describe reviewed documentation, not independent security.</p>
        <div className="hero-actions">
          <a className="primary" href="#/demo">Try the interactive demo<ArrowRight/></a>
          {connected ? <a href={user ? '#/workspace' : '#/sign-in'}>{user ? 'Continue signed in' : 'Sign in'}</a>
            : <span className="muted" role="status">{!online
              ? 'You are offline. Guest reviews can continue in this browser.'
              : guestSite
                ? 'Guest preview · Your assessments stay in this browser.'
                : 'The account server is unavailable. Use the browser workspace or start the Node app.'}</span>}
          <a href={signedIn ? '#/local' : '#/workspace'}>Use a browser-only workspace</a>
        </div>
      </section>
      <section className="preview-card" aria-label="Interactive sample preview">
        <div className="between">
          <div>
            <b>Live sample · Northstar Commerce</b>
            <small>Fictional website records. Changing a decision updates progress immediately. The grade stays U until every control has a current decision.</small>
          </div>
          <strong className="grade-chip">Grade {letter}</strong>
        </div>
        <Summary summary={summary}/>
        <p>{rubric[letter]}</p>
        {next && <button className="primary" onClick={() => setRow(next)}>Update {next.title}</button>}
        <div className="picker">{summary.rows.slice(0, 4).map(item =>
          <button key={item.id} onClick={() => setRow(item)}>
            <div>{item.title}<small>{item.status === 'pending' ? 'Unreviewed' : item.note}</small></div>
            <span>{item.status === 'supported' ? 'Supported' : item.status === 'action' ? 'Needs action' : 'Unreviewed'}</span>
          </button>)}</div>
        <a href="#/demo">Open the full demo</a>
      </section>
      <section className="landing-grid">
        <article>
          <ShieldCheck/>
          <h2>What you can do</h2>
          <p>{guestSite
            ? 'Add an asset, import dated yes/no attestations, review the action plan and print a private report. This site does not offer sign-in, reviewer requests or certificate verification.'
            : 'Add an asset label, import dated yes/no attestations, request a reviewer, and share a public verification link after sign-off. Guest records stay in this browser. Account records stay on this server.'}</p>
        </article>
        <article>
          <BookOpen/>
          <h2>What this is not</h2>
          <p>Not a penetration test, scanner, accreditation or guarantee. A printed certificate must be checked online. Hardware and firewall nicknames stay off public records.</p>
        </article>
      </section>
      <section className="landing-install">
        <button onClick={() => setInstallOpen(true)}><Download/>{install.installed ? 'Installed' : 'Install app'}</button>
        <small>Offline guest reviews work after installation.{!guestSite && ' Accounts and live verification need a connection.'}</small>
      </section>
    </main>
    {row && <Dialog title={row.title} onClose={() => setRow(null)}>
      <ReviewForm demo row={row} close={() => setRow(null)} onSave={({ status, note }) => {
        setReview(updateRecord(review, row.id, status, note))
        setRow(null)
      }}/>
    </Dialog>}
    {installOpen && <Dialog title="Install HackerProof" onClose={() => setInstallOpen(false)}>
      <Install {...install}/>
    </Dialog>}
  </>
}

export function SignInPage({ connected, user, onLogin }) {
  return <>
    <header className="site-header"><nav className="between">
      <Brand/>
      <a href={user ? '#/local' : '#/workspace'}>Open local workspace</a>
    </nav></header>
    <main className="sign-page">
      <h1>{user ? 'You are signed in' : 'Sign in'}</h1>
      {!connected && <p role="alert">This copy cannot reach the account server. Open the Node workspace or use the local browser workspace.</p>}
      {user ? <p><a className="primary" href="#/workspace">Open your account workspace</a></p>
        : connected && <SignIn onLogin={user => { onLogin(user); location.hash = '#/workspace' }}/>}
    </main>
  </>
}

export function Demo() {
  const start = useMemo(() => structuredClone(sample), [])
  const [review, setReview] = useState(start)
  const [modal, setModal] = useState(null)
  const [report, setReport] = useState(false)
  const summary = summarize(review)
  if (report) return <Report sample review={review} summary={summary} close={() => setReport(false)}/>
  return <>
    <header><nav className="between">
      <Brand href="#/"/>
      <span className="sample">Interactive demo</span>
      <button className="plain" onClick={() => setReview(structuredClone(sample))}>Reset</button>
      <a href="#/">Exit demo</a>
    </nav></header>
    <main>
      <p className="hint"><b>Sample data only</b>This demo never signs in, writes to an account, issues a certificate or takes payment. Refresh or exit to discard changes.</p>
      <div className="intro between">
        <div>
          <div className="title"><h1>{review.company}</h1><span className="sample">Sample</span></div>
          <div className="subtitle">{review.url}<span/>{assets.website.name} assessment</div>
        </div>
        <div className="actions">
          <button onClick={() => { setReport(true); window.scrollTo(0, 0) }}>View sample report</button>
        </div>
      </div>
      <Summary summary={summary}/>
      <Certificates review={review} user={null} refresh={() => {}}/>
      <EvidencePlan review={review} signedIn={false} demo edit={item => setModal(item)}/>
      <Controls key={review.records.mfa?.status} summary={summary} edit={item => setModal(item)}/>
    </main>
    {modal && <Dialog title={modal.title} onClose={() => setModal(null)}>
      <ReviewForm demo row={modal} close={() => setModal(null)} onSave={({ status, note }) => {
        setReview(updateRecord(review, modal.id, status, note))
        setModal(null)
      }}/>
    </Dialog>}
  </>
}
