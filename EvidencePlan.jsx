import React from 'react'
import { ChevronRight } from 'lucide-react'
import { evidenceDays, evidencePlan } from './grading.js'
import { summarize } from './review.js'
import matches from './lesson-index.json'

// Only display checked control/lesson pairs. A new embedding run must not
// automatically turn a semantically similar but unrelated result into guidance.
const approved = {
  mfa: 'servers/06', access: 'mobile-apps/14', backup: 'machinery/19', retention: 'apis/11',
  release: 'web-apps/25', permissions: 'mobile-apps/02', disclosure: 'mobile-apps/05',
  notifications: 'mobile-apps/09', custody: 'iot/37', retirement: 'iot/19', continuity: 'iot/26',
  sourcing: 'mobile-apps/23', exceptions: 'servers/37', administration: 'servers/05',
  escalation: 'iot/21', fallback: 'apis/29',
}

export function RelatedLesson({ id }) {
  const match = matches[id]
  if (!match || approved[id] !== `${match.chapter}/${match.title.slice(0, 2)}`) return null
  return <details>
    <summary>Related incident · {match.title.slice(4)}</summary>
    <p>{match.check}</p>
    <a href={match.url} target="_blank" rel="noreferrer">{match.citation} ↗</a>
    <small>Matched offline with MiniLM using public checklist text. An example to consider, not a finding about your asset.</small>
  </details>
}

export function EvidencePlan({ review, signedIn, demo, edit }) {
  const { total, missing, stale, reported, gaps } = evidencePlan(review)
  const needed = missing.length + stale.length
  const priorities = gaps.filter(row => row.priority === 'High')
  const rows = summarize(review).rows
  const tasks = [...stale, ...missing, ...priorities]
  const next = tasks[0]
  function open(item) { edit(rows.find(row => row.id === item.id)) }
  return <section className="cert-panel evidence-plan" key={review.id}>
    <details>
      <summary>Evidence plan · {total - needed} of {total} usable decisions</summary>
      <p>{missing.length} missing · {stale.length} outdated or invalid · {reported} self-reported · {priorities.length} high-priority gaps</p>
      <p>Each control needs one decision and a short redacted reference, or a dated yes/no attestation.
        Imported answers must be no more than {evidenceDays} days old. A decision can be complete and still need action.</p>
      {tasks.length > 0 ? <div className="picker">{tasks.map(item =>
        <button key={item.id} onClick={() => open(item)}>
          <div>{item.title} · {stale.includes(item) ? 'Refresh' : missing.includes(item) ? 'Add evidence' : 'High gap'}
            <small>{item.evidence}</small></div><ChevronRight/>
        </button>)}</div> : <p>No blocking gaps in the checklist. A reviewer still needs to check the source records and authorization.</p>}
      <small>{demo ? 'Demo only. These fictional records are not saved.'
        : signedIn ? 'Saved on this server. Reviewers can read shared requests.' : 'Stored in this browser only.'}
        {' '}Keep original records with their owner. Do not upload credentials, raw logs, configuration or personal details.</small>
    </details>
    {next && <button className="next-control" onClick={() => open(next)}>
      {needed ? 'Review next' : 'Revisit gap'}: {next.title}<ChevronRight/>
    </button>}
  </section>
}
