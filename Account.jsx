import { hostedAccounts } from './cloud-target'
import React, { useEffect, useState } from 'react'
import { ArrowRight, LogOut, ShieldCheck } from 'lucide-react'

export async function request(path, body, user) {
  if(hostedAccounts) return (await import('./firebase-web')).cloudRequest(path,body,user)
  const headers = {}
  if (user) headers['X-Workspace-User'] = user.id
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST', body: JSON.stringify(body),
      headers, cache: 'no-store', mode: 'same-origin', signal: AbortSignal.timeout(60_000),
    })
  } catch { throw Error('Workspace unavailable. Reconnect to the same server and try again.') }
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    if (response.status === 401 && user) window.dispatchEvent(new Event('hp-session-ended'))
    throw Error(result?.error || 'Open the full HackerProof server to use account features.')
  }
  return result
}

export function SignIn({ onLogin, mode, token, requireMail }) {
  const register = mode === 'sign-up'
  const invite = register && requireMail
  const [notice, notify] = useState('')
  const recover = mode === 'forgot'
  const finish = mode === 'reset' || mode === 'verify'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(event.currentTarget))
    try {
      if (recover || finish) {
        await request('/api/' + mode, {...data,token})
        notify(finish ? 'Done. Sign in with your password.' : 'If this address has an account, check your email.')
        return
      }
      const result = await request(invite ? '/api/signup-link' : register ? '/api/register' : '/api/login', data)
      if(result.pending) notify(result.cloud?'Check your inbox and verify your email. Then sign in here.':'Check your email to verify your account. Links expire in 30 minutes.')
      else onLogin(result.user)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit}>
    {notice ? <p role="status">{notice}</p> : <>
    <p>{recover?'Enter the email you used to register.':finish?'Choose a password to finish.':'Your local reviews stay separate from your account.'}</p>
    {!finish && <label>Email<input name="email" required type="email" autoComplete="username" maxLength="254"/></label>}
    {!recover && !invite && <label>Password<input name="password" required type="password" autoComplete={register || finish ? 'new-password' : 'current-password'} minLength="12" maxLength="128" placeholder="At least 12 characters"/></label>}
    {error && <p role="alert">{error}</p>}
    <footer>{mode==='sign-in' && <button type="button" onClick={()=>location.hash='#/sign-up'}>Create account</button>}
    <button disabled={busy} className="primary">{recover?'Send reset link':finish?'Save password':invite?'Send verification link':register?'Register':'Sign in'}<ArrowRight/></button></footer></>}
    {mode==='sign-in'?<a href="#/forgot">Forgot password?</a>:<a href="#/sign-in">Back to sign in</a>}
    {hostedAccounts && notice && !finish && <p>Can’t find the email? Check Spam or Junk for a message from <b>noreply@hacker-proof-7ba1a.firebaseapp.com</b>.</p>}
    {hostedAccounts && notice && <p><a href="#/sign-in" onClick={()=>notify('')}>Return to sign in</a></p>}
    {register && !hostedAccounts && <p><a href="#/sign-up" onClick={()=>notify('')}>Register again to resend verification</a></p>}
  </form>
}

export function Account({ user, onLogout, api }) {
  const [error, setError] = useState('')
  async function logout() {
    try { await api('/api/logout', {}); onLogout() }
    catch (err) { setError(err.message) }
  }
  return <>
    <div className="hint account-info">
      <b>{user.email} · {user.role === 'admin' ? 'Administrator' : 'Customer'}</b>
      Account ID: {user.id}
    </div>
    <p>Account assessments sync across devices. Use redacted documentation only. A review request shares the current decisions and notes with administrators.</p>
    {error && <p role="alert">{error}</p>}
    <footer><button onClick={logout}><LogOut/>Sign out</button></footer>
  </>
}

export function Admin({ api, items, select, refresh }) {
  const issued = items.filter(item => item.certificate?.status === 'valid' || item.certificate?.needsUpdate)
  const pending = items.filter(item => !issued.includes(item))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  async function load() {
    try { setData(await api('/api/admin')) } catch (err) { setError(err.message) }
  }
  useEffect(() => { load() }, [])
  async function change(user) {
    if (confirm !== user.id) return setConfirm(user.id)
    try {
      await api(`/api/admin/${user.id}/access`, { disabled: !user.disabled })
      setConfirm(null)
      await load()
      await refresh()
    } catch (err) { setError(err.message) }
  }
  return <div className="account-info">
    {error && <p role="alert">{error}</p>}
    <h3>Pending review · {pending.length}</h3>
    {!pending.length && <small>No requests waiting. Issued certificates stay shared while the owner keeps the request open.</small>}
    <div className="picker">{pending.map(item =>
      <button key={item.id} onClick={() => select(item.id)}>
        <div>{item.company}<small>{item.url}{item.grade ? ` · Grade ${item.grade}` : ''}</small></div><ShieldCheck/>
      </button>)}</div>
    <h3>Issued and still shared · {issued.length}</h3>
    {!issued.length && <small>No issued records currently shared.</small>}
    <div className="picker">{issued.map(item =>
      <button key={item.id} onClick={() => select(item.id)}>
        <div>{item.company}<small>{item.url} · {item.certificate.grade} · {item.certificate.status}</small></div><ShieldCheck/>
      </button>)}</div>
    <h3>Accounts</h3>
    <small>Suspension signs the customer out, withdraws requests and invalidates their certificates. Billing is separate.</small>
    {data?.users.map(user => <div className="preview-row" key={user.id}>
      <div>{user.email}<small>{user.disabled ? 'Suspended' : user.role}</small></div>
      {user.role === 'customer' && <button onClick={() => change(user)}>
        {confirm === user.id ? 'Confirm' : user.disabled ? 'Enable' : 'Suspend'}
      </button>}
    </div>)}
    <details><summary>Recent workspace activity</summary>
      {data?.recent.map((item, i) => <p key={i}>
        <b>{item.event}</b> · {item.email}
        <small>{new Date(item.time).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })} PT · {item.subject}</small>
      </p>)}
    </details>
  </div>
}
