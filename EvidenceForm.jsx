import React, { useState } from 'react'
import { Download, FileInput } from 'lucide-react'
import { assets } from './assets'
import { assetType, checklist, labels } from './review'
import { applyEvidence, maxBytes, previewEvidence, template } from './evidence'

export function EvidenceForm({ review, onSave, close, user }) {
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const type = assetType(review)
  const count = preview?.rows.filter(row => !row.skip).length

  async function read(event) {
    const file = event.target.files[0]
    setError('')
    setPreview(null)
    if (!file) return
    setReading(true)
    try {
      if (file.size > maxBytes || !/\.json$/i.test(file.name)) throw Error('Choose a .json file up to 4 KiB.')
      let text
      try { text = await file.text() } catch { throw Error('Cannot read this file. Choose a local JSON template.') }
      setPreview({ text, rows: previewEvidence(review, text) })
    } catch (err) { setError(err.message) }
    finally { setReading(false) }
  }

  function submit(event) {
    event.preventDefault()
    if (count) onSave(applyEvidence(review, preview.text))
  }

  return <form onSubmit={submit}>
    <p>{review.company} · {assets[type].name}<small>{review.url}</small></p>
    {!preview && <>
      <div className="hint"><b>Self-reported evidence only</b>
        Set the evidence date (UTC) and replace null with true for supported or false for needs action.
        Delete unanswered entries. Never import logs, configurations, personal data or secrets.
      </div>
      <a className="download" download={`hackerproof-${type}.json`}
        href={`data:application/json;charset=utf-8,${encodeURIComponent(template(review))}`}>
        <Download/>Download {assets[type].name.toLowerCase()} template
      </a>
      <details>
        <summary>Control IDs &amp; questions</summary>
        {checklist(review).map(row => <p key={row.id}><code>{row.id}</code> · {row.question}</p>)}
      </details>
    </>}
    <label>Local JSON file · up to 4 KiB
      <input type="file" accept=".json,application/json" disabled={reading} onChange={read}/>
    </label>
    {error && <p role="alert">{error}</p>}
    {preview && <div aria-live="polite">
      <b>Preview · {preview.rows[0].asOf} · {count} to apply</b>
      <small>Existing decisions and notes are skipped. Nothing has been saved yet.</small>
      {preview.rows.map(row => <div key={row.id} className="preview-row">
        <div>{row.title}<small>{row.question}</small></div>
        <strong>{row.skip ? 'Skipped' : labels[row.status]}<small>{String(row.value)}</small></strong>
      </div>)}
      {count > 0 && <label className="choice" key={preview.text}>
        <input required type="checkbox"/>I confirm these statements reflect records for this asset.
      </label>}
    </div>}
    <small>Not independently verified. Only decisions, dates and source type are saved {user ? 'on the server' : 'in this browser'}, not the file or filename.</small>
    <footer>
      <button type="button" onClick={close}>Cancel</button>
      <button className="primary" disabled={!count}><FileInput/>Apply {count || ''} {count === 1 ? 'decision' : 'decisions'}</button>
    </footer>
  </form>
}
