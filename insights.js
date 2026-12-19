import { createHash, randomBytes } from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import { join, resolve } from 'node:path'
import { applyEvidence, maxBytes } from './evidence.js'
import { assetType, checklist } from './review.js'

const hash = value => createHash('sha256').update(value).digest('hex')
const scopeOf = review => hash(JSON.stringify([assetType(review), review.company, review.url]))

// The operator controls the parent directory. Neither the review nor the client
// supplies any part of a path. Never enumerate the inbox or follow a link.
function readDrop(inbox, filename) {
  const { O_RDONLY, O_NOFOLLOW, O_NONBLOCK } = fs.constants
  if (!O_NOFOLLOW || !O_NONBLOCK || !/^[a-f0-9]{48}\.json$/.test(filename)) throw Error()
  const dir = fs.lstatSync(inbox, { throwIfNoEntry: false })
  if (!dir) return null
  if (!dir.isDirectory()) throw Error()
  const path = join(inbox, filename)
  const file = fs.lstatSync(path, { throwIfNoEntry: false })
  if (!file) return null
  if (!file.isFile() || file.nlink !== 1) throw Error()
  const fd = fs.openSync(path, O_RDONLY | O_NOFOLLOW | O_NONBLOCK)
  try {
    const stat = fs.fstatSync(fd)
    if (!stat.isFile() || stat.nlink !== 1 || stat.dev !== file.dev || stat.ino !== file.ino) throw Error()
    if (stat.size > maxBytes) return ''
    const bytes = Buffer.alloc(maxBytes + 1)
    const count = fs.readSync(fd, bytes, 0, bytes.length, 0)
    if (count !== stat.size) throw Error()
    return bytes.toString('utf8', 0, count)
  } finally {
    fs.closeSync(fd)
  }
}

// Request a ranking, never free-form advice. Only trusted checklist text and
// categorical evidence signals reach the model; no identity, target or notes.
function rankLocally(model, candidates, count) {
  const body = JSON.stringify({
    model, stream: false, think: false, options: { temperature: 0, num_predict: 160 },
    prompt: `Rank the next ${count} documentation requests for an evidence reviewer. Consider priority, unresolved decisions and whether a reference exists. Return only distinct IDs in order of importance as JSON {"ids":[...]}. Data: ${JSON.stringify(candidates)}`,
    format: {
      type: 'object', required: ['ids'], additionalProperties: false,
      properties: { ids: { type: 'array', minItems: count, maxItems: count,
        items: { type: 'string', enum: candidates.map(item => item.id) } } },
    },
  })
  return new Promise((resolve, reject) => {
    // A direct connection: no proxy, DNS, redirects or user-selected endpoint.
    const req = http.request({
      hostname: '127.0.0.1', port: 11434, path: '/api/generate', method: 'POST',
      agent: false, signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json' },
    }, res => {
      res.on('error', reject)
      if (res.statusCode !== 200) {
        res.destroy()
        return reject(Error())
      }
      let size = 0
      const chunks = []
      res.on('data', chunk => {
        size += chunk.length
        if (size > 16384) return res.destroy(Error())
        chunks.push(chunk)
      })
      res.on('end', () => {
        try {
          const { response, done } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          const { ids } = JSON.parse(response)
          if (!done || !Array.isArray(ids) || ids.length !== count || new Set(ids).size !== count ||
              !ids.every(id => candidates.some(item => item.id === id))) throw Error()
          resolve(ids)
        } catch { reject(Error()) }
      })
    })
    req.on('error', reject)
    req.end(body)
  })
}

function evidenceSummary(review) {
  const counts = { supported: 0, action: 0, pending: 0 }
  let reported = 0
  const candidates = []
  for (const { id, title, priority } of checklist(review)) {
    const record = review.records[id]
    const status = ['action', 'supported'].includes(record?.status) ? record.status : 'pending'
    counts[status]++
    if (record?.attestation) reported++
    if (status !== 'supported' || record?.attestation) {
      const source = record?.attestation ? 'self-report' : record?.note ? 'reference' : 'none'
      candidates.push({ id, title, priority, status, source })
    }
  }
  const order = ['action', 'pending', 'supported']
  const priority = ['High', 'Medium', 'Standard']
  candidates.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) ||
    priority.indexOf(a.priority) - priority.indexOf(b.priority))
  const summary = `${counts.supported} supported · ${counts.action} ${counts.action === 1 ? 'needs' : 'need'} action · ${counts.pending} unreviewed. ${reported} self-reported.`
  return { summary, candidates }
}

export function installInsights({ app, db, auth, getReview, saveReview }) {
  const inbox = resolve(process.env.HP_DATA_DIR || resolve(import.meta.dirname, '.hackerproof'), 'inbox')
  const configured = process.env.OLLAMA_MODEL?.trim()
  const model = configured && !/cloud/i.test(configured) ? configured : null
  let analyzing = false
  db.exec(`
    CREATE TABLE IF NOT EXISTS insight_sources (
      owner TEXT NOT NULL, review TEXT NOT NULL, scope TEXT NOT NULL,
      filename TEXT UNIQUE NOT NULL, checked TEXT, outcome TEXT, imported TEXT, applied INTEGER,
      PRIMARY KEY (owner, review)
    );
    CREATE TABLE IF NOT EXISTS insight_receipts (
      filename TEXT NOT NULL REFERENCES insight_sources(filename) ON DELETE CASCADE,
      digest TEXT NOT NULL, PRIMARY KEY (filename, digest)
    );
  `)
  const lookup = db.prepare('SELECT * FROM insight_sources WHERE owner=? AND review=?')
  const remove = db.prepare('DELETE FROM insight_sources WHERE owner=? AND review=?')
  const enable = db.prepare('INSERT INTO insight_sources (owner,review,scope,filename) VALUES (?,?,?,?)')
  const seen = db.prepare('SELECT 1 FROM insight_receipts WHERE filename=? AND digest=?')
  const receipt = db.prepare('INSERT OR IGNORE INTO insight_receipts VALUES (?,?)')
  const update = db.prepare(`UPDATE insight_sources SET checked=?, outcome=?,
    imported=coalesce(?,imported), applied=coalesce(?,applied) WHERE filename=?`)
  // Scheduled reads don't have an authenticated session to screen suspended accounts.
  const activeAccount = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='accounts'").get()
    ? db.prepare('SELECT 1 FROM accounts WHERE id=? AND disabled=0') : null

  function sourceFor(user, review) {
    const source = lookup.get(user.id, review.id)
    if (!source || source.scope === scopeOf(review)) return source
    // A different asset needs fresh consent and a different drop name.
    remove.run(user.id, review.id)
  }

  function state(user, review) {
    const source = sourceFor(user, review)
    return {
      enabled: Boolean(source), filename: source?.filename, checked: source?.checked,
      outcome: source?.outcome, imported: source?.imported, applied: source?.applied,
      aiConfigured: Boolean(model), version: review.version,
    }
  }

  function sync(user, review, source) {
    const { filename } = source
    const now = new Date().toISOString()
    function finish(outcome, applied = null) {
      update.run(now, outcome, applied ? now : null, applied, filename)
      return review
    }
    let text
    try { text = readDrop(inbox, filename) } catch { return finish('unavailable') }
    if (text === null) return finish('waiting')
    const digest = hash(text)
    if (seen.get(filename, digest)) return finish('unchanged')
    let next
    try { next = applyEvidence(review, text) } catch { return finish('invalid') }
    const applied = Object.keys(next.records).filter(id => next.records[id] !== review.records[id]).length
    if (applied) {
      try { review = saveReview(user, next) } catch { return finish('saveFailed') }
    }
    receipt.run(filename, digest)
    return finish(applied ? 'imported' : 'skipped', applied || null)
  }

  function collect() {
    for (const { owner, review: id } of db.prepare('SELECT owner,review FROM insight_sources').all()) {
      // Reauthorize by owner ID on every pass. Never persist or replay an elevated role.
      const user = { id: owner }
      try {
        if (activeAccount && !activeAccount.get(owner)) {
          remove.run(owner, id)
          continue
        }
        const review = getReview(user, id)
        if (review.owner != null && review.owner !== owner) {
          remove.run(owner, id)
          continue
        }
        const source = sourceFor(user, review)
        if (source) sync(user, review, source)
      } catch (error) {
        if ([403, 404].includes(error.status)) remove.run(owner, id)
      }
    }
  }

  const path = '/api/insights/:id'
  function authorized(handler) {
    return async (req, res) => {
      res.set('Cache-Control', 'no-store')
      let review
      try { review = getReview(req.user, req.params.id) }
      catch { return res.status(404).json({ error: 'Assessment unavailable.' }) }
      if (review.owner != null && review.owner !== req.user.id) {
        return res.status(403).json({ error: 'Only the assessment owner can use insights.' })
      }
      try {
        await handler(req, res, review)
      } catch {
        res.status(500).json({ error: 'Insights unavailable. Try again later.' })
      }
    }
  }

  app.get(path, auth, authorized((req, res, review) => res.json(state(req.user, review))))
  app.post(`${path}/collection`, auth, authorized((req, res, review) => {
    const { enabled, version } = req.body ?? {}
    if (typeof enabled !== 'boolean') return res.status(400).json({ error: 'Choose whether to enable collection.' })
    if (enabled) {
      if (version !== review.version) return res.status(409).json({ error: 'Reload this assessment before enabling collection.' })
      if (!sourceFor(req.user, review)) {
        enable.run(req.user.id, review.id, scopeOf(review), `${randomBytes(24).toString('hex')}.json`)
      }
    } else remove.run(req.user.id, review.id)
    res.json(state(req.user, review))
  }))
  app.post(`${path}/sync`, auth, authorized((req, res, review) => {
    const source = sourceFor(req.user, review)
    if (!source) return res.status(409).json({ error: 'Enable collection first.' })
    const saved = sync(req.user, review, source)
    res.json({ state: state(req.user, saved), review: saved })
  }))
  app.post(`${path}/analyze`, auth, authorized(async (req, res, review) => {
    const { summary, candidates } = evidenceSummary(review)
    const count = Math.min(3, candidates.length)
    let ids = candidates.slice(0, count).map(item => item.id)
    let ai = false
    if (model && count && !analyzing) {
      analyzing = true
      try {
        ids = await rankLocally(model, candidates, count)
        ai = true
      } catch { /* Keep the deterministic order on any provider failure. */ }
      finally { analyzing = false }
    }
    const requests = ids.map(id => {
      const { title, evidence } = checklist(review).find(control => control.id === id)
      const { status, source } = candidates.find(item => item.id === id)
      const reason = status === 'action' ? 'Needs action' :
        status === 'supported' ? 'Confirm self-report' : source === 'reference' ? 'Review reference' : 'Unreviewed'
      return `${title} (${reason}): ${evidence}`
    })
    res.json({ ai, summary, requests, version: review.version })
  }))
  return { collect }
}
