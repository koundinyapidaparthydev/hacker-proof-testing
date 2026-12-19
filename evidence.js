import { assetType, checklist } from './review.js'

export const maxBytes = 4096
const today = () => new Date().toISOString().slice(0, 10)

export function template(review) {
  const controls = Object.fromEntries(checklist(review).map(({ id }) => [id, null]))
  return JSON.stringify({ version: 1, assetType: assetType(review), asOf: today(), controls }, null, 2)
}

export function previewEvidence(review, text) {
  if (new TextEncoder().encode(text).length > maxBytes) throw Error('Choose a JSON file up to 4 KiB.')
  let data
  try { data = JSON.parse(text) } catch { throw Error('Invalid JSON. Start from the template.') }
  if (data?.version !== 1 || Object.keys(data).length !== 4 ||
      !data.controls || Array.isArray(data.controls) || typeof data.controls !== 'object') {
    throw Error('Use only version, assetType, asOf and controls from the v1 template.')
  }
  if (data.assetType !== assetType(review)) throw Error('Choose the template for this asset type.')
  const { asOf, controls } = data
  if (typeof asOf !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(asOf) ||
      !Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString().slice(0, 10) !== asOf || asOf > today()) {
    throw Error('Use a valid evidence date (YYYY-MM-DD), no later than today in UTC.')
  }
  // The closed schema has no free text or escaped strings. Count member separators
  // before accepting JSON.parse's last-write-wins handling of duplicate keys.
  const entries = Object.entries(controls)
  if (text.includes('\\') || text.split(':').length !== 5 + entries.length) {
    throw Error('Use each key once and avoid escape sequences.')
  }
  if (!entries.length) throw Error('Include at least one true or false decision.')
  return entries.map(([id, value]) => {
    const control = checklist(review).find(item => item.id === id)
    if (!control || typeof value !== 'boolean') {
      throw Error('Use known control IDs with true or false only. Delete unknown or unanswered rows, including nulls.')
    }
    const existing = review.records[id]
    return {
      ...control, asOf, value, status: value ? 'supported' : 'action',
      skip: Boolean(existing && (existing.status !== 'pending' || existing.note)),
    }
  })
}

export function applyEvidence(review, text) {
  const records = { ...review.records }
  const updated = new Date().toISOString()
  for (const { id, asOf, status, skip, value } of previewEvidence(review, text)) {
    if (!skip) records[id] = {
      status, updated, attestation: { asOf, value },
      note: `Self-reported ${asOf}: ${value ? 'yes' : 'no'}.`,
    }
  }
  return { ...review, records }
}
