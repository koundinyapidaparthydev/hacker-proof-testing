import { checklist } from './review.js'

export const evidenceDays = 90
export const authorityMethods = {
  mandate: 'Written mandate from the asset owner',
  confirmation: 'Confirmation through a known owner contact',
}
export const sourceMethods = {
  original: 'Compared decisions with dated original records',
  independent: 'Compared decisions with an independent review report',
}
export const returnReasons = {
  mandate: 'Confirm authorization with the asset owner',
  outdated: 'Provide current evidence references',
  incomplete: 'Complete the missing decisions',
  mismatch: 'Reconcile the decisions with the source records',
  gap: 'Resolve high-priority gaps',
}
export const rubric = {
  A: 'All controls supported · 6 calendar months',
  B: 'One non-High gap · 3 calendar months',
  C: 'Two or more non-High gaps, no High gaps · 30 days',
  D: 'At least one High gap · ineligible',
  U: 'Incomplete or outdated evidence · ineligible',
}

// Use the evidence date, not the import time. The cutoff is inclusive in UTC.
function current(record, today) {
  if (!['supported', 'action'].includes(record?.status) ||
      typeof record.note !== 'string' || !record.note.trim()) return false
  if (record.attestation === undefined) return true
  const { asOf, value } = record.attestation ?? {}
  if (value !== (record.status === 'supported') ||
      typeof asOf !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(asOf)) return false
  const date = Date.parse(asOf)
  return date <= today && date >= today - evidenceDays * 86400000 &&
    new Date(date).toISOString().slice(0, 10) === asOf
}

export function evidencePlan(review, now = Date.now()) {
  const today = Date.parse(new Date(now).toISOString().slice(0, 10))
  const missing = [], stale = [], gaps = []
  const controls = checklist(review) ?? []
  let reported = 0
  for (const control of controls) {
    const { id } = control
    const record = review.records?.[id]
    if (record?.attestation) reported++
    if (!current(record, today)) {
      if (record?.attestation) stale.push(control)
      else missing.push(control)
    } else if (record.status === 'action') gaps.push(control)
  }
  return { total: controls.length, reported, missing, stale, gaps }
}

export function grade(review, now = Date.now()) {
  const { total, missing, stale, gaps } = evidencePlan(review, now)
  if (!total || missing.length || stale.length) return 'U'
  if (gaps.some(item => item.priority === 'High')) return 'D'
  return gaps.length === 0 ? 'A' : gaps.length === 1 ? 'B' : 'C'
}
