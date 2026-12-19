import React, { useEffect, useRef, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { template } from './evidence.js'

const outcomes = {
  waiting: 'Waiting for a file in the server inbox.',
  unchanged: 'This file has already been processed.',
  imported: 'New evidence saved.',
  skipped: 'All entries had decisions or notes. Nothing changed.',
  invalid: 'Invalid evidence. Check the template, date and 4 KiB limit.',
  unavailable: 'Cannot read the drop. Ask the server operator to check the inbox.',
  saveFailed: 'Could not save. Reload the assessment and try again.',
}

export function Insights({ api, review, onSave, user }) {
  return <Panel key={`${user.id}:${review.id}`} api={api} review={review} onSave={onSave}/>
}

function Panel({ api, review, onSave }) {
  const path = `/api/insights/${encodeURIComponent(review.id)}`
  const [state, setState] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const mounted = useRef(false)

  useEffect(() => {
    let active = true
    mounted.current = true
    api(path).then(data => { if (active) setState(data) })
      .catch(() => { if (active) setError('Could not load insights. Reopen this assessment.') })
    return () => {
      active = false
      mounted.current = false
    }
  }, [api, path])

  async function run(action) {
    setError('')
    setBusy(action)
    setAnalysis(null)
    try {
      const body = action === 'collection' ? { enabled: !state.enabled, version: review.version } : {}
      const data = await api(`${path}/${action}`, body)
      if (!mounted.current) return
      if (action === 'sync') {
        setState(data.state)
        if (data.review.version !== review.version) onSave(data.review)
      } else if (action === 'analyze') setAnalysis(data)
      else setState(data)
    } catch {
      setError('Could not complete this request. Reload the assessment and try again.')
    } finally { setBusy('') }
  }

  if (!state) return error ? <p role="alert">{error}</p> : <p role="status">Loading insights…</p>
  const stale = state.version !== review.version
  const failed = ['unavailable', 'invalid', 'saveFailed'].includes(state.outcome)
  return <div aria-busy={Boolean(busy)}>
    <p>{review.company} · {review.url}</p>
    {stale && <p role="alert">The saved assessment has changed. Reload for the latest version.</p>}
    <strong>Evidence collection · {state.enabled ? 'On' : 'Off'}</strong>
    <p>Scheduled and manual checks apply self-reported answers from one server inbox file without a preview.
      Existing decisions and notes stay intact. Changes withdraw review requests and invalidate certificates.</p>
    {state.enabled && <>
      <div className="hint">
        <b>Server inbox filename</b>
        <code style={{ overflowWrap: 'anywhere' }}>{state.filename}</code>
        <small>Ask your trusted server operator to place the completed file in the private inbox.
          Disabling retires this filename.</small>
      </div>
      <details>
        <summary>Prepare a redacted evidence file</summary>
        <p>Use true for supported, false for needs action. Remove unanswered entries and set the date in UTC.
          Only include answers for this asset. No logs, identifiers, personal data or secrets.</p>
        <a className="download" download={state.filename}
          href={`data:application/json;charset=utf-8,${encodeURIComponent(template(review))}`}>
          <Download/>Download template · 4 KiB limit
        </a>
      </details>
      <p role={failed ? 'alert' : 'status'}>
        {outcomes[state.outcome] || 'No checks yet.'}
        {state.checked && <small>Last check: {new Date(state.checked).toLocaleString()}</small>}
        {state.imported && <small>Last import: {state.applied} applied · {new Date(state.imported).toLocaleString()}</small>}
      </p>
    </>}
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {state.enabled && <button type="button" className="primary" disabled={!!busy} onClick={() => run('sync')}>
        <RefreshCw/>{busy === 'sync' ? 'Checking…' : 'Sync now'}
      </button>}
      <button type="button" disabled={!!busy || (stale && !state.enabled)} onClick={() => run('collection')}>
        {state.enabled ? 'Disable collection' : 'Enable scheduled collection'}
      </button>
    </div>
    <p><strong>Documentation priorities</strong><br/>
      {state.aiConfigured
        ? 'On request, local AI on the server ranks checklist items using status, priority and evidence type. No customer names, addresses or notes are sent. If unavailable, checklist rules apply.'
        : 'Checklist rules only. Local AI is not configured.'}
      {' '}Suggestions never change controls or grades.</p>
    <button type="button" disabled={!!busy} onClick={() => run('analyze')}>
      {busy === 'analyze' ? 'Analyzing…' : state.aiConfigured ? 'Analyze with local AI' : 'Summarize evidence'}
    </button>
    {error && <p role="alert">{error}</p>}
    {analysis && <div aria-live="polite">
      <div className="hint">
        <b>{analysis.ai ? 'Local AI ranking' : 'Checklist rules · not AI'} · version {analysis.version}</b>
        {analysis.summary}
      </div>
      <strong>Next documentation to review</strong>
      {analysis.requests.length ? analysis.requests.map(text => <p key={text}>{text}</p>) :
        <p>No open requests. Confirm supporting references remain current.</p>}
      <small>Review suggestions independently. No evidence has been verified.</small>
    </div>}
  </div>
}
