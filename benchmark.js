// Synthetic, single-client, loopback benchmark. Never open the operator's database.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer as httpServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from './server.js'
import { checklist } from './review.js'
import { applyEvidence } from './evidence.js'
import { grade } from './grading.js'

const directory = mkdtempSync(join(tmpdir(), 'hp-benchmark-'))
process.env.HP_DATA_DIR = directory
for (const key of ['OLLAMA_MODEL', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']) delete process.env[key]
const db = new DatabaseSync(join(directory, 'benchmark.sqlite'))
db.exec('PRAGMA journal_mode = WAL')
const http = httpServer()
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const origin = `http://127.0.0.1:${http.address().port}`
const headers = { origin, 'content-type': 'application/json' }
const bytes = text => Buffer.byteLength(text)
const size = () => db.prepare('SELECT page_count * page_size AS size FROM pragma_page_count(), pragma_page_size()').get().size
async function api(path, body, status = 200) {
  const response = await fetch(`${origin}/api/${path}`, {
    method: body ? 'POST' : 'GET', headers, body: JSON.stringify(body),
  })
  const text = await response.text()
  assert.equal(response.status, status, path)
  const result = JSON.parse(text)
  if (path === 'register') {
    headers.cookie = response.headers.get('set-cookie').split(';')[0]
    headers['x-workspace-user'] = result.user.id
  }
  return { result, bytes: bytes(text) }
}
async function measure(name, run) {
  for (let i = 0; i < 5; i++) await run()
  const times = []
  let payload
  for (let i = 0; i < 50; i++) {
    const start = performance.now()
    payload = await run()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  return { name, p50ms: +times[24].toFixed(3), p95ms: +times[47].toFixed(3), payloadBytes: payload }
}
try {
  const { app } = createServer({ db, origin })
  http.on('request', app)
  await api('register', { email: 'benchmark@example.invalid', password: randomUUID() })
  const initial = size()
  const data = Object.entries({
    website: 'https://sample.example', mobile: 'https://apps.apple.com/app/id1234',
    hardware: 'Example equipment', firewall: 'Example policy',
  }).map(([type, url]) => {
    const controls = Object.fromEntries(checklist({ type }).map(({ id }) => [id, true]))
    const text = JSON.stringify({ version: 1, assetType: type, asOf: new Date().toISOString().slice(0, 10), controls })
    return { type, url, text, answers: Object.keys(controls).length }
  })
  console.log('All-supported example inputs:', data.map(({ type, answers, text }) => ({ type, answers, bytes: bytes(text) })))
  const stats = []
  let latest, count = 0
  for (const target of [1, 100, 500]) {
    while (count < target) {
      const { type, url, text } = data[count % data.length]
      const { result: item } = await api('reviews', { type, url, authorized: true, company: `Example ${++count}` }, 201)
      const { records } = applyEvidence(item, text)
      latest = (await api(`reviews/${item.id}/save`, { version: item.version, records })).result
      assert.equal(grade(latest), 'A')
    }
    console.log(`${count} reviews: ${size() - initial} additional SQLite bytes (database pages, excluding WAL)`)
    stats.push(await measure(`Full list x ${count}`, async () => {
      const all = await api('reviews')
      assert.equal(all.result.items.length, count)
      return all.bytes
    }))
    const path = `reviews?selected=${latest.id}`
    stats.push(await measure(`Dashboard x ${count}`, async () => {
      const dashboard = await api(path)
      assert.equal(dashboard.result.items.length, count)
      const open = dashboard.result.items.find(row => row.id === latest.id)
      assert.ok(open.records)
      assert.ok(dashboard.result.items.every(row => row.id === latest.id || row.records === undefined))
      assert.doesNotMatch(JSON.stringify(dashboard.result.items.filter(row => row.id !== latest.id)), /Self-reported/)
      return dashboard.bytes
    }))
  }
  stats.push(await measure('One rules summary', async () => (await api(`insights/${latest.id}/analyze`, {})).bytes))
  console.log('50 sequential HTTP calls per case after 5 warmups. Includes JSON parsing. No external services.')
  console.table(stats)
} finally {
  http.close()
  db.close()
  rmSync(directory, { recursive: true, force: true })
}
