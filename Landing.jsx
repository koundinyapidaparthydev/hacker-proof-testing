import { turnPage } from './page-turn'
import { Drawing } from './Motion'
import React, { useMemo, useState } from 'react'
import { sample, summarize, updateRecord } from './review'
import { assets } from './assets'
import { EvidencePlan } from './EvidencePlan.jsx'
import { Certificates } from './Certificates.jsx'
import { Brand, Controls, Dialog, Report, ReviewForm, Summary } from './ui.jsx'
import { SignIn } from './Account.jsx'

export function SignInPage({ connected, user, onLogin, requireMail, mode, token }) {
  return <>
    <header className="site-header"><nav className="between">
      <Brand/>
      <a href="#/local">Open local workspace</a>
    </nav></header>
    <main className="sign-page">
      <Drawing kind="lock"/>
      <h1>{user ? 'You are signed in' : ({'sign-up':'Create account',forgot:'Recover access',verify:'Verify email',reset:'Set new password'})[mode] || 'Sign in'}</h1>
      {!connected && <p role="alert">This copy cannot reach the account server. Open the Node workspace or use the local browser workspace.</p>}
      {user ? <p><a className="primary" href="#/workspace">Open your account workspace</a></p>
        : connected && <SignIn requireMail={requireMail} mode={mode} token={token} onLogin={user => { onLogin(user); location.hash = '#/workspace' }}/>}
    </main>
  </>
}

export function Demo() {
  const start = useMemo(() => structuredClone(sample), [])
  const [review, setReview] = useState(start)
  const [modal, setModal] = useState(null)
  const [report, setReport] = useState(false)
  const summary = summarize(review)
  if (report) return <Report sample review={review} summary={summary} close={() => turnPage(() => setReport(false), true)}/>
  return <>
    <header><nav className="between">
      <Brand href="#/"/>
      <span className="sample">Interactive demo</span>
      <button className="plain" onClick={() => setReview(structuredClone(sample))}>Reset</button>
      <a href="#/local">Exit demo</a>
    </nav></header>
    <main>
      <p className="hint"><b>Sample data only</b>This demo never signs in, writes to an account, issues a certificate or takes payment. Refresh or exit to discard changes.</p>
      <div className="intro between">
        <div>
          <div className="title"><h1>{review.company}</h1><span className="sample">Sample</span></div>
          <div className="subtitle">{review.url}<span/>{assets.website.name} assessment</div>
        </div>
        <div className="actions">
          <button onClick={() => turnPage(() => { setReport(true); window.scrollTo(0, 0) })}>View sample report</button>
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
