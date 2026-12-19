import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'
import QRCode from 'qrcode'
import { checklist } from './review.js'
import { grade } from './grading.js'
import { expiresAt, installCertificates } from './certificates.js'

const origin = 'https://proof.example'
const start = Date.parse('2024-01-31T23:35:22.199Z')
const day = 86400000
const signed = { version: 1, signOff: true, authority: 'mandate', source: 'original', caseId: 'REF-123' }

function complete(type = 'website') {
  const records = Object.fromEntries(checklist({ type }).map(({ id }) =>
    [id, { status: 'supported', note: 'Private reference' }]))
  return {
    id: 'review-1', requested: true, version: 1, owner: 'customer-1',
    company: 'Example', url: 'https://private.example', type, records,
  }
}

test('all checklists: incomplete overrides serious gaps and only canonical priorities count', () => {
  for (const type of ['website', 'firewall', 'mobile', 'hardware']) {
    const review = complete(type)
    const high = checklist(review).find(item => item.priority === 'High')
    const [one, two] = checklist(review).filter(item => item.priority !== 'High')
    const { records } = review
    assert.equal(grade(review), 'A')
    records[one.id].status = 'action'
    assert.equal(grade(review), 'B')
    records[two.id].status = 'action'
    assert.equal(grade(review), 'C')
    records[high.id] = { priority: 'Standard', status: 'action', note: 'Gap' }
    assert.equal(grade(review), 'D')
    records[one.id].note = '  '
    assert.equal(grade(review), 'U')
    records[one.id] = { status: 'pending', note: 'Open' }
    assert.equal(grade(review), 'U')
    delete records[one.id]
    assert.equal(grade(review), 'U')
  }
})

test('dated attestations must match and be current at the UTC day boundary', () => {
  const review = complete()
  const record = review.records.mfa
  record.updated = new Date(start).toISOString()
  record.attestation = { value: true, asOf: '2023-11-02' }
  assert.equal(grade(review, start), 'A')
  assert.equal(grade(review, Date.parse('2024-02-01')), 'U')
  for (const asOf of ['2023-11-01', '2023-11-31', '2024-02-01', 'invalid']) {
    record.attestation.asOf = asOf
    assert.equal(grade(review, start), 'U')
  }
  record.attestation = { value: false, asOf: '2024-01-31' }
  assert.equal(grade(review, start), 'U')
  record.status = 'action'
  assert.equal(grade(review, start), 'D')
})

test('UTC calendar terms clamp at month end, including leap years', () => {
  assert.equal(expiresAt('A', start), Date.parse('2024-07-31T23:35:22.199Z'))
  assert.equal(expiresAt('A', Date.parse('2023-08-31')), Date.parse('2024-02-29'))
  assert.equal(expiresAt('B', Date.parse('2024-11-30')), Date.parse('2025-02-28'))
  assert.equal(expiresAt('B', start), Date.parse('2024-04-30T23:35:22.199Z'))
  assert.equal(expiresAt('C', start), start + 30 * day)
  assert.throws(() => expiresAt('D', start))
  assert.throws(() => expiresAt('U', start))
})

async function fixture(t) {
  const db = new DatabaseSync(':memory:')
  const app = express()
  app.use(express.json())
  const review = complete()
  const second = { ...complete(), id: 'review-2', owner: 'customer-2' }
  const users = {
    owner: { id: review.owner, role: 'customer' },
    other: { id: second.owner, role: 'customer' },
    admin: { id: 'reviewer', role: 'admin' },
  }
  function auth(req, res, next) {
    req.user = users[req.get('user')]
    if (!req.user) return res.status(401).json({})
    next()
  }
  function getReview(user, id) {
    const item = [review, second].find(item => item.id === id)
    if (!item || (user.role !== 'admin' && item.owner !== user.id)) {
      throw Object.assign(Error('Missing assessment'), { status: 404 })
    }
    return item
  }
  const hooks = installCertificates({ app, db, auth, origin, getReview })
  app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.message }))
  const server = app.listen(0, '127.0.0.1')
  t.after(() => { server.close(); db.close() })
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api/certificates`
  async function request(expected, path, user, body) {
    const result = await fetch(base + path, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { user, 'content-type': 'application/json' },
    })
    const value = await result.json()
    assert.equal(result.status, expected, `${path}: ${value.error || result.status}`)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    return value
  }
  const issue = (status = 201, body = signed, user = 'admin') =>
    request(status, '/review/review-1/issue', user, body)
  const verify = id => request(200, `/verify/${id}`, 'guest')
  const dashboard = () => request(200, '/review/review-1', 'owner')
  return { ...hooks, review, request, issue, verify, dashboard }
}

test('issuance requires an independent admin, explicit sign-off, consent, current version and eligible evidence', async t => {
  const { review, issue, dashboard } = await fixture(t)
  await issue(401, signed, 'guest')
  await issue(403, signed, 'owner')
  await issue(400, { version: 1, signOff: 'true' })
  await issue(400, { version: 1, signOff: true })
  await issue(400, { ...signed, authority: 'unconfirmed' })
  await issue(400, { ...signed, source: 'unconfirmed' })
  await issue(400, { ...signed, caseId: 'private email@example.org' })
  await issue(409, { ...signed, version: 2 })
  review.owner = 'reviewer'
  await issue(403)
  review.owner = 'customer-1'
  review.requested = false
  await issue(403)
  review.requested = true
  review.records.mfa.status = 'action'
  await issue(400, { ...signed, grade: 'A' })
  review.records.mfa.status = 'supported'
  review.records.mfa.attestation = { asOf: '2000-01-01', value: true }
  await issue(400)
  assert.equal((await dashboard()).certificate, null)
  delete review.records.mfa.attestation
  review.records.logging.status = 'action'
  const cert = await issue(201, { ...signed, grade: 'A', expires: 0 })
  assert.equal(cert.grade, 'B')
  assert.equal(cert.expires, expiresAt('B', cert.issued))
  await issue(409)
})

test('public QR and allowlisted snapshot are independent of request host and private records', async t => {
  const { review, issue, verify, request } = await fixture(t)
  const cert = await issue()
  review.company = 'Changed'
  review.url = 'https://changed.example'
  const value = await verify(cert.id)
  const url = `${origin}/?verify=${cert.id}`
  assert.deepEqual(value, {
    id: cert.id, status: 'valid', company: 'Example', type: 'website', scope: 'https://private.example', grade: 'A',
    issued: cert.issued, expires: expiresAt('A', cert.issued), url,
    qr: await QRCode.toDataURL(url, { width: 320, margin: 4 }),
  })
  await request(404, '/verify/review-1', 'guest')
  await request(401, '/review/review-1', 'guest')
  await request(404, '/review/review-1', 'other')
})

test('revocation, material changes and invalidation isolate assessments and previous public links', async t => {
  const { issue, request, review, verify, dashboard, invalidate } = await fixture(t)
  const first = await issue()
  const second = await request(201, '/review/review-2/issue', 'admin', signed)
  const revoke = '/review/review-1/revoke'
  await request(404, revoke, 'other', { id: first.id })
  await request(409, revoke, 'owner', { id: second.id })
  assert.equal((await verify(first.id)).status, 'valid')
  await request(200, revoke, 'admin', { id: first.id })
  assert.equal((await verify(first.id)).status, 'revoked')
  assert.equal((await dashboard()).needsUpdate, true)
  await issue(409)
  review.version++
  await issue(409, { ...signed, version: 2 })
  assert.equal((await dashboard()).needsUpdate, true)
  review.records.backup.note = 'New recovery exercise reference'
  const next = await issue(201, { ...signed, version: 2 })
  await request(409, revoke, 'owner', { id: first.id })
  await request(200, '/review/review-1/change', 'owner', { id: next.id })
  assert.match((await dashboard()).reminder, /Material change/)
  assert.equal((await verify(next.id)).status, 'revoked')
  review.version++
  review.records.logging.note = 'Reassessed following the change'
  const last = await issue(201, { ...signed, version: 3 })
  invalidate(review.id)
  invalidate(review.id)
  assert.match((await dashboard()).reminder, /Assessment changed/)
  assert.equal((await verify(last.id)).status, 'revoked')
  assert.equal((await verify(first.id)).status, 'revoked')
  assert.equal((await verify(second.id)).status, 'valid')
})

test('expiry, upcoming reassessment and sweep use the same boundary', async t => {
  let now = start
  t.mock.method(Date, 'now', () => now)
  const { issue, review, verify, dashboard, sweep, invalidate } = await fixture(t)
  review.records.logging.status = review.records.release.status = 'action'
  const cert = await issue()
  assert.equal(cert.grade, 'C')
  assert.equal(cert.expires, start + 30 * day)
  assert.equal((await dashboard()).reminder, null)
  now = cert.expires - 7 * day
  assert.match((await dashboard()).reminder, /within a week/)
  now = cert.expires - 1
  sweep()
  assert.equal((await verify(cert.id)).status, 'valid')
  now++
  assert.equal((await verify(cert.id)).status, 'expired')
  assert.match((await dashboard()).reminder, /expired/)
  sweep()
  invalidate(review.id)
  assert.equal((await verify(cert.id)).status, 'expired')
  await issue(409)
})
