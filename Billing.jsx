import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, ExternalLink, RefreshCw } from 'lucide-react'

const labels = {
  none: 'Not started', open: 'Checkout started', processing: 'Awaiting payment',
  paid: 'Paid in test mode', simulated: 'Simulated', active: 'Active in test mode',
  canceled: 'Canceled', incomplete_expired: 'Expired', past_due: 'Past due',
}

export function Billing({ api }) {
  const [billing, setBilling] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const sequence = useRef(0)

  const request = useCallback(async (path, body) => {
    const current = ++sequence.current
    setBusy(true)
    setError('')
    try {
      if (path) {
        const result = await api(`/api/billing/${path}`, body)
        if (current !== sequence.current) return
        if (result.url) {
          window.location.assign(result.url)
          return
        }
      }
      const data = await api('/api/billing')
      if (current === sequence.current) setBilling(data)
    } catch (err) {
      if (current === sequence.current) setError(err.message || 'Could not load billing.')
    } finally {
      if (current === sequence.current) setBusy(false)
    }
  }, [api])

  useEffect(() => {
    request()
    return () => { sequence.current++ }
  }, [request])

  const sandbox = billing?.mode === 'sandbox'
  const live = billing?.mode === 'stripe-live'
  const sub = billing?.subscription
  return <>
    <p>Support this account with a one-time payment or a monthly subscription. Payments never change assessment grades or results.</p>
    {billing && <>
      <div className="hint">
        <b>{sandbox ? 'Local sandbox' : live ? 'Live payments via Stripe' : 'Stripe test mode'}</b>
        {sandbox ? 'Simulate checkout without a card. Nothing is sent to Stripe and no paid status is granted.'
          : live ? 'Real charges apply. The monthly plan renews until canceled. You can cancel in the Stripe customer portal.'
          : 'Use test details only. No real charges. After returning, refresh to see confirmed changes.'}
      </div>
      <div className="picker" aria-live="polite">
        {billing.products.map(({ mode, name, cents }) => {
          const monthly = mode === 'subscription'
          const status = monthly ? sub.status : billing.payment
          const available = ['none', 'open', 'failed', 'expired', 'canceled', 'incomplete_expired'].includes(status)
          const title = `${name} · $${(cents / 100).toFixed(2)} USD${monthly ? '/month' : ''}`
          if (!available) return <div className="preview-row" key={mode}>
            <span>{title}</span>
            <strong>{live && status==='paid'?'Paid':live && status==='active'?'Active':labels[status] || status}
              {monthly && sub.cancelAt ? <small>Ends {new Date(sub.cancelAt * 1000).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })} PT</small> : null}
            </strong>
          </div>
          return <button key={mode} type="button" disabled={busy} onClick={() => request('checkout', { mode })}>
            <span>{title}<small>{live && status==='paid'?'Paid':live && status==='active'?'Active':labels[status] || status}</small></span>
            {sandbox ? <ArrowRight/> : <ExternalLink/>}
          </button>
        })}
      </div>
      {sandbox && sub.status === 'simulated' && <button type="button" disabled={busy}
        onClick={() => request('portal', { action: 'cancel' })}>Cancel simulated subscription</button>}
      {billing.portal && <button type="button" className="primary" disabled={busy}
        onClick={() => request('portal', {})}><ExternalLink/>Manage or cancel in Stripe</button>}
    </>}
    {error && <p role="alert">{error}</p>}
    <footer><button type="button" disabled={busy} onClick={() => request()}>
      <RefreshCw/>{busy ? 'Please wait…' : 'Refresh status'}
    </button></footer>
  </>
}
