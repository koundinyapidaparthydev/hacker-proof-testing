import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { EventEmitter, once } from 'node:events'
import { Readable } from 'node:stream'
import fs from 'node:fs'
import http from 'node:http'
import { join, resolve } from 'node:path'
import express from 'express'
import { installInsights } from './insights.js'
import { checklist } from './review.js'

const evidence = controls => JSON.stringify({ version: 1, assetType: 'website', asOf: '2024-01-01', controls })
const optIn = { enabled: true, version: 1 }

// No files or model service needed. The only listener is the app under test.
async function setup(t, model = '') {
  const app = express()
  app.use(express.json())
  const db = new DatabaseSync(':memory:')
  db.exec(`CREATE TABLE accounts (id TEXT PRIMARY KEY, disabled INTEGER);
    INSERT INTO accounts VALUES ('alice',0),('bob',0)`)
  const reviews = new Map(['alice', 'bob'].map(owner => [owner, {
    owner, id: owner + '-review', version: 1, type: 'website',
    company: 'Private Company', url: 'https://private.example', records: {
      mfa: { status: 'action', note: 'Private reference' },
      backup: { status: 'pending', note: 'Private draft' },
    },
  }]))
  const auth = (req, res, next) => {
    const id = req.get('user')
    if (!id) return res.sendStatus(401)
    req.user = { id, role: id === 'admin' ? 'admin' : 'customer', email: `${id}@private.example` }
    next()
  }
  const getReview = (user, id) => {
    const review = reviews.get(user.role === 'admin' ? 'alice' : user.id)
    if (!review || review.id !== id) throw Object.assign(Error('Private failure'), { status: 404 })
    return structuredClone(review)
  }
  const saves = []
  function saveReview(user, review) {
    if (fixture.failSave) throw Error('Private conflict')
    const previous = getReview(user, review.id)
    assert.deepEqual({ ...review, records: previous.records }, previous)
    const saved = { ...review, version: previous.version + 1 }
    saves.push(saved)
    reviews.set(user.id, saved)
    return saved
  }
  const original = process.env.OLLAMA_MODEL
  process.env.OLLAMA_MODEL = model
  const { collect } = installInsights({ app, db, auth, getReview, saveReview })
  if (original === undefined) delete process.env.OLLAMA_MODEL
  else process.env.OLLAMA_MODEL = original
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  async function api(action = '', body, user = 'alice', id = 'alice-review', status = 200) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/insights/${id}${action}`, {
      method: body ? 'POST' : 'GET', headers: { user, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status)
    if (status !== 401) return response.json()
  }

  const inbox = resolve(process.env.HP_DATA_DIR || resolve(import.meta.dirname, '.hackerproof'), 'inbox')
  const files = new Map()
  const reads = []
  const fixture = { api, collect, db, files, reads, reviews, saves, calls: [] }
  let current
  const stat = () => ({ isFile: () => true, nlink: 1, size: Buffer.byteLength(current), ino: 1, dev: 1 })
  t.mock.method(fs, 'lstatSync', path => {
    reads.push(path)
    if (path === inbox) return { isDirectory: () => !fixture.linkedInbox }
    const name = path.slice(inbox.length + 1)
    assert.equal(path, join(inbox, name))
    current = files.get(name)
    if (current === undefined) return undefined
    if (typeof current !== 'string') return current
    return stat()
  })
  t.mock.method(fs, 'openSync', (path, flags) => {
    assert.ok(flags & fs.constants.O_NOFOLLOW)
    assert.ok(flags & fs.constants.O_NONBLOCK)
    return 20
  })
  t.mock.method(fs, 'fstatSync', () => ({ ...stat(), ino: fixture.swapped ? 2 : 1 }))
  t.mock.method(fs, 'readSync', (fd, bytes) => Buffer.from(current).copy(bytes))
  t.mock.method(fs, 'closeSync', () => {})
  t.mock.method(http, 'request', (options, callback) => {
    const req = new EventEmitter()
    req.end = body => {
      fixture.calls.push({ options, body })
      if (fixture.failure) return req.emit('error', Error('Private provider failure'))
      const stream = Readable.from([Buffer.from(JSON.stringify({ done: true, response: fixture.response }))])
      stream.statusCode = fixture.status ?? 200
      callback(stream)
    }
    return req
  })
  return fixture
}

test('every route requires auth and ownership, even for a read-authorized admin', async t => {
  const { api, collect, reads } = await setup(t)
  for (const action of ['', '/collection', '/sync', '/analyze']) {
    const body = action ? optIn : undefined
    await api(action, body, '', undefined, 401)
    const denied = await api(action, body, 'bob', undefined, 404)
    assert.doesNotMatch(JSON.stringify(denied), /Private/)
    await api(action, body, 'admin', undefined, 403)
  }
  await api('/collection', { enabled: 'yes' }, 'alice', undefined, 400)
  await api('/collection', { ...optIn, version: 0 }, 'alice', undefined, 409)
  await api('/sync', {}, 'alice', undefined, 409)
  assert.equal((await api()).enabled, false)
  collect()
  assert.deepEqual(reads, [])
})

test('timer and manual sync share versioned saves, preserve drafts and skip replays', async t => {
  const { api, collect, files, reviews, saves, calls } = await setup(t, 'local')
  const { filename } = await api('/collection', { ...optIn, filename: '../ignored' })
  assert.match(filename, /^[a-f0-9]{48}\.json$/)
  assert.equal((await api('/collection', optIn)).filename, filename)
  const bob = await api('/collection', optIn, 'bob', 'bob-review')
  assert.notEqual(bob.filename, filename)
  collect()
  assert.equal((await api()).outcome, 'waiting')
  const first = evidence({ mfa: true, backup: false, logging: false, transport: true })
  files.set(filename, first)
  files.set(bob.filename, evidence({ logging: true }))
  collect()
  const state = await api()
  assert.equal(state.applied, 2)
  assert.equal(state.version, 2)
  const alice = reviews.get('alice')
  assert.equal(alice.records.mfa.status, 'action')
  assert.equal(alice.records.backup.note, 'Private draft')
  assert.equal(alice.records.transport.status, 'supported')
  assert.equal(alice.records.logging.attestation.value, false)
  assert.equal(reviews.get('bob').records.logging.attestation.value, true)
  assert.equal((await api('/sync', {})).state.outcome, 'unchanged')
  files.set(filename, evidence({ logging: true }))
  assert.equal((await api('/sync', {})).state.outcome, 'skipped')
  files.set(filename, evidence({ retention: true }))
  const result = await api('/sync', {})
  assert.deepEqual(result.review, reviews.get('alice'))
  assert.equal(result.review.version, 3)
  delete reviews.get('alice').records.transport
  files.set(filename, first)
  collect()
  assert.equal((await api()).outcome, 'unchanged')
  assert.equal(saves.length, 3)
  assert.equal(calls.length, 0)
})

test('disabling, suspension, scope changes and loss of authorization retire consent', async t => {
  const { api, collect, db, reads, reviews } = await setup(t)
  const first = await api('/collection', optIn)
  await api('/collection', { enabled: false })
  collect()
  assert.notEqual((await api('/collection', optIn)).filename, first.filename)
  reviews.get('alice').url = 'https://other.example'
  collect()
  assert.equal((await api()).enabled, false)
  await api('/collection', optIn)
  db.exec("UPDATE accounts SET disabled=1 WHERE id='alice'")
  collect()
  db.exec("UPDATE accounts SET disabled=0 WHERE id='alice'")
  assert.equal((await api()).enabled, false)
  await api('/collection', optIn)
  reviews.clear()
  collect()
  assert.equal(db.prepare('SELECT count(*) AS n FROM insight_sources').get().n, 0)
  assert.deepEqual(reads, [])
})

test('unsafe files and invalid records fail closed; save conflicts can retry', async t => {
  const f = await setup(t)
  const { filename } = await f.api('/collection', optIn)
  async function check(file, expected) {
    f.files.set(filename, file)
    const { state } = await f.api('/sync', { path: '../ignored' })
    assert.equal(state.outcome, expected)
    assert.doesNotMatch(JSON.stringify(state), /Private|ignored/)
  }
  await check({ isFile: () => false }, 'unavailable')
  await check({ isFile: () => true, nlink: 2 }, 'unavailable')
  const valid = evidence({ logging: true })
  f.linkedInbox = true
  await check(valid, 'unavailable')
  f.linkedInbox = false
  f.swapped = true
  await check(valid, 'unavailable')
  f.swapped = false
  for (const bad of [valid.padEnd(4097), '{', evidence({ logging: true, extra: 'Private' }),
    valid.replace('website', 'mobile')]) await check(bad, 'invalid')
  f.failSave = true
  await check(valid, 'saveFailed')
  assert.equal(f.saves.length, 0)
  f.failSave = false
  await check(valid, 'imported')
  assert.equal(f.saves.length, 1)
})

test('unconfigured analysis is deterministic, evidence-aware, and never saves or requests AI', async t => {
  const { api, calls, saves } = await setup(t)
  const result = await api('/analyze', {})
  assert.equal(result.ai, false)
  assert.deepEqual(result, await api('/analyze', {}))
  assert.match(result.summary, /1 needs action/)
  assert.match(result.requests[0], /Multi-factor authentication/)
  assert.doesNotMatch(JSON.stringify(result), /Private/)
  assert.deepEqual([calls.length, saves.length], [0, 0])
})

test('only self-reports need confirmation on a fully supported checklist', async t => {
  const { reviews, api, calls } = await setup(t, 'local')
  const review = reviews.get('alice')
  for (const { id } of checklist(review)) review.records[id] = { status: 'supported', note: 'Reference' }
  assert.deepEqual((await api('/analyze', {})).requests, [])
  assert.equal(calls.length, 0)
  review.records.backup.attestation = { asOf: '2024-01-01', value: true }
  const result = await api('/analyze', {})
  assert.match(result.summary, /1 self-reported/)
  assert.equal(result.requests.length, 1)
  assert.match(result.requests[0], /Confirm self-report/)
  assert.doesNotMatch(calls[0].body, /2024-01-01/)
})

test('explicit AI request sends only checklist signals to fixed loopback and accepts only valid rankings', async t => {
  const f = await setup(t, 'local')
  assert.equal((await f.api()).aiConfigured, true)
  assert.equal(f.calls.length, 0)
  f.response = JSON.stringify({ ids: ['backup', 'mfa', 'logging'] })
  const result = await f.api('/analyze', { prompt: 'Private', endpoint: 'https://ignored.example' })
  assert.equal(result.ai, true)
  assert.match(result.requests[0], /Backup & recovery \(Review reference\)/)
  const [{ options, body }] = f.calls
  assert.equal(options.hostname, '127.0.0.1')
  assert.equal(options.port, 11434)
  assert.equal(options.path, '/api/generate')
  assert.equal(options.agent, false)
  assert.ok(options.signal instanceof AbortSignal)
  assert.doesNotMatch(body, /private|example|alice|ignored/i)
  for (const invalid of ['<b>Private</b>', JSON.stringify({ ids: ['mfa', 'mfa', 'backup'] }),
    JSON.stringify({ ids: ['backup', 'mfa', 'Private'] }), 'x'.repeat(17000)]) {
    f.response = invalid
    const fallback = await f.api('/analyze', {})
    assert.equal(fallback.ai, false)
    assert.doesNotMatch(JSON.stringify(fallback), /Private/)
  }
  f.status = 302
  assert.equal((await f.api('/analyze', {})).ai, false)
  f.failure = true
  assert.equal((await f.api('/analyze', {})).ai, false)
  assert.equal(f.saves.length, 0)
})
