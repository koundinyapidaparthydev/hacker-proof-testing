import {summarize} from './review.js'

export const priorLimit = 10
export function evidenceTime(review) {
  return Math.max(0,...Object.values(review.records).map(row=>Date.parse(row.updated)||0)) || review.modified || Date.now()
}

export function decisionChanges(review, prior) {
  const before = new Map(summarize(prior).rows.map(row=>[row.id,row]))
  return summarize(review).rows.flatMap(row=>{
    const was = before.get(row.id)
    if (row.status===was.status && row.note===was.note &&
        JSON.stringify(row.attestation)===JSON.stringify(was.attestation)) return []
    return [{id:row.id,title:row.title,from:was.status,to:row.status}]
  })
}

export function saveLocalVersion(review,updated) {
  const prior = review.history || []
  if (!decisionChanges(updated,review).length) return review
  const history = Object.keys(review.records).length || prior.length
    ? [{at:evidenceTime(review),records:review.records},...prior].slice(0,priorLimit)
    : []
  return {...updated,modified:Date.now(),history}
}
