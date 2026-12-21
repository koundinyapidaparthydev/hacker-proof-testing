import { qualityChecks } from './page-quality.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from './server.js'
import { checklist } from './review.js'

async function fixture(t, sendMail, options={}) {
  const directory = mkdtempSync(join(tmpdir(), 'hp-workspace-'))
  const db = new DatabaseSync(join(directory, 'test.sqlite'))
  const server = createHttpServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = `http://127.0.0.1:${server.address().port}`
  const env = { ...process.env }
  delete process.env.OLLAMA_MODEL
  delete process.env.STRIPE_SECRET_KEY
  delete process.env.STRIPE_WEBHOOK_SECRET
  process.env.HP_DATA_DIR = directory
  t.after(() => {
    server.close()
    db.close()
    rmSync(directory, { recursive: true, force: true })
    if (!env.HP_DATA_DIR) delete process.env.HP_DATA_DIR
    Object.assign(process.env, env)
  })
  const { app, tick } = createServer({ db, origin, sendMail, ...options })
  server.on('request', app)
  function client() {
    const headers = { origin, 'content-type': 'application/json' }
    return async (path, body, expected = 200, extra = {}) => {
      const res = await fetch(`${origin}/api/${path}`, {
        method: body ? 'POST' : 'GET', headers: { ...headers, ...extra }, body: JSON.stringify(body),
      })
      const result = await res.json()
      assert.equal(res.status, expected, `${path}: ${result.error || res.status}`)
      assert.equal(res.headers.get('cache-control'), 'no-store')
      const cookie = res.headers.get('set-cookie')
      if (cookie) {
        assert.match(cookie, /HttpOnly/)
        headers.cookie = cookie.split(';')[0]
        headers['x-workspace-user'] = result.user?.id || ''
      }
      return result
    }
  }
  return { db, directory, client, tick, origin }
}

const scope = { company: 'Example', type: 'website', url: 'example.org/private?ignored=1', authorized: true }
const credentials = email => ({ email, password: randomUUID() })

test('same-origin referrer policy keeps registration restricted to the workspace origin', async t => {
  const { origin } = await fixture(t)
  const session = await fetch(`${origin}/api/session`)
  assert.equal(session.headers.get('referrer-policy'), 'same-origin')
  assert.deepEqual(await session.json(), { user: null })
  const body = JSON.stringify(credentials('browser@example.test'))
  for (const source of [undefined, 'null', 'https://different.example', origin]) {
    const headers = { 'content-type': 'application/json' }
    if (source !== undefined) headers.origin = source
    const response = await fetch(`${origin}/api/register`, { method: 'POST', headers, body })
    assert.equal(response.status, source === origin ? 200 : 403, `Origin: ${source}`)
  }
})

test('customer accounts, separate admin sign-off and public verification end to end', async t => {
  const { client, db, origin } = await fixture(t)
  const owner = client(), admin = client(), guest = client()
  const email = credentials('owner@example.org')
  await guest('reviews', undefined, 401)
  const { user } = await owner('register', { ...email, role: 'admin' })
  assert.equal(user.role, 'customer')
  assert.equal(JSON.stringify(user).includes(email.password), false)
  await owner('admin', undefined, 403)
  await owner('reviews', { ...scope, authorized: false }, 400)
  await owner('reviews', scope, 409, { 'x-workspace-user': 'different' })
  let item = await owner('reviews', scope, 201)
  assert.equal(item.url, 'https://example.org')
  const path = `reviews/${item.id}`, certificate = `certificates/review/${item.id}`
  const signer = (await admin('register', credentials('review@example.org'))).user
  db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(signer.id)
  assert.deepEqual((await admin('reviews')).items, [])
  await admin(certificate, undefined, 404)
  await owner(`${path}/save`, { version: 1, records: { mfa: { status: 'supported', note: '' } } }, 400)
  const records = Object.fromEntries(checklist(item).map(control => [control.id, {
    status: 'supported', note: 'Internal reference', priority: 'Standard', updated: 'not-a-date',
  }]))
  item = await owner(`${path}/save`, { records, version: 1, owner: signer.id, requested: true })
  assert.equal(item.owner, user.id)
  assert.equal(item.requested, false)
  assert.ok(Date.parse(item.records.mfa.updated))
  assert.equal(item.records.mfa.priority, undefined)
  await owner(`${path}/save`, { records, version: 1 }, 409)
  item = await owner(`${path}/request`, { version: item.version, requested: true })
  assert.equal((await admin('reviews')).items[0].id, item.id)
  await admin(`${path}/save`, item, 403)
  await admin(`insights/${item.id}`, undefined, 403)
  await owner(`${certificate}/issue`, { version: item.version, signOff: true }, 403)
  const issued = await admin(`${certificate}/issue`, { version: item.version, signOff: true, authority: 'mandate', source: 'original', caseId: 'REF-123' }, 201)
  const verify = `certificates/verify/${issued.id}`
  const publicPage = await guest(verify)
  assert.equal(publicPage.status, 'valid')
  assert.equal(publicPage.grade, 'A')
  assert.equal(publicPage.scope, 'https://example.org')
  assert.equal(publicPage.url, `${origin}/?verify=${issued.id}`)
  assert.match(publicPage.qr, /^data:image\/png;base64,/)
  assert.doesNotMatch(JSON.stringify(publicPage), /Internal reference|owner@example|ignored=1|REF-123|mandate|original/)
  const portfolio = await admin('reviews?selected=')
  assert.equal(portfolio.items[0].certificate.status, 'valid')
  assert.equal(portfolio.items[0].certificate.needsUpdate, false)
  assert.equal(portfolio.items[0].records, undefined)
  assert.doesNotMatch(JSON.stringify(portfolio), /Internal reference|REF-123/)
  await admin(`${path}/return`, { version: item.version, reason: 'gap' }, 409)
  records.mfa.status = 'action'
  const changed = await owner(`${path}/save`, { records, version: item.version })
  assert.equal(changed.requested, false)
  assert.equal((await guest(verify)).status, 'revoked')
  assert.equal((await owner('reviews')).reminders[0].id, item.id)
  assert.equal((await owner(certificate)).grade, 'D')
  assert.deepEqual((await admin('reviews')).items, [])
  await admin(`admin/${user.id}/access`, { disabled: true })
  await owner('reviews', undefined, 401)
  await owner('login', email, 401)
  await admin(`admin/${user.id}/access`, { disabled: false })
  await owner('login', email)
  assert.equal((await owner('reviews')).items.length, 1)
  await owner('logout', {})
  await owner('reviews', undefined, 401)
})

test('scheduled inbox import, recommendations and sandbox payment remain separate', async t => {
  const { client, tick, directory } = await fixture(t)
  const owner = client(), other = client()
  await owner('register', credentials('reviewee@example.org'))
  await other('register', credentials('other@example.org'))
  const item = await owner('reviews', scope, 201)
  const path = `insights/${item.id}`
  await other(path, undefined, 404)
  const source = await owner(`${path}/collection`, { enabled: true, version: item.version })
  mkdirSync(join(directory, 'inbox'), { recursive: true })
  writeFileSync(join(directory, 'inbox', source.filename), JSON.stringify({
    version: 1, asOf: new Date().toISOString().slice(0, 10), assetType: 'website', controls: { mfa: true },
  }))
  await tick()
  await tick()
  const [updated] = (await owner('reviews')).items
  assert.equal(updated.records.mfa.attestation.value, true)
  assert.equal(updated.version, item.version + 1)
  const analysis = await owner(`${path}/analyze`, {})
  assert.equal(analysis.ai, false)
  assert.ok(analysis.requests.length)
  assert.equal((await owner('billing')).mode, 'sandbox')
  await owner('billing/checkout', { mode: 'subscription' })
  assert.equal((await owner('billing')).subscription.status, 'simulated')
  assert.equal((await other('billing')).subscription.status, 'none')
  assert.equal((await owner(`certificates/review/${item.id}`)).grade, 'U')
  await owner(`reviews/${item.id}/remove`, { version: updated.version })
  await tick()
  assert.deepEqual((await owner('reviews')).items, [])
})

test('private equipment labels stay off published records; changing consent cannot recertify unchanged evidence', async t => {
  const { client, db } = await fixture(t)
  const owner = client(), admin = client(), guest = client()
  await owner('register', credentials('plant@example.org'))
  const { user } = await admin('register', credentials('staff@example.org'))
  db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(user.id)
  let item = await owner('reviews', { ...scope, type: 'hardware', url: 'Private plant' }, 201)
  const path = `reviews/${item.id}`
  const cert = `certificates/review/${item.id}`
  const records = Object.fromEntries(checklist(item).map(row => [row.id, { status: 'supported', note: 'Review log' }]))
  item = await owner(`${path}/save`, { records, version: item.version })
  item = await owner(`${path}/request`, { requested: true, version: item.version })
  const first = await admin(`${cert}/issue`, { signOff: true, version: item.version, authority: 'mandate', source: 'original', caseId: 'HW-01' }, 201)
  const verification = `certificates/verify/${first.id}`
  assert.equal((await guest(verification)).scope, null)
  item = await owner(`${path}/request`, { requested: false, version: item.version })
  assert.equal((await guest(verification)).status, 'revoked')
  item = await owner(`${path}/request`, { requested: true, version: item.version })
  await admin(`${cert}/issue`, { signOff: true, version: item.version, authority: 'mandate', source: 'original', caseId: 'HW-01' }, 409)
  assert.equal((await admin(cert)).needsUpdate, true)
  records.custody.note = 'Updated custody review'
  item = await owner(`${path}/save`, { records, version: item.version })
  item = await owner(`${path}/request`, { requested: true, version: item.version })
  const second = await admin(`${cert}/issue`, { signOff: true, version: item.version, authority: 'confirmation', source: 'independent', caseId: 'HW-02' }, 201)
  assert.notEqual(first.id, second.id)
  await owner(`${cert}/change`, { id: second.id })
  assert.match((await owner('reviews')).reminders[0].reminder, /Material change/)
})

test('dashboard summaries omit notes and reviewer returns stay private to the owner', async t => {
  const { client, db } = await fixture(t)
  const owner = client(), admin = client()
  await owner('register', credentials('dash@example.org'))
  const signer = (await admin('register', credentials('reviewer@example.org'))).user
  db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(signer.id)
  let first = await owner('reviews', scope, 201)
  const second = await owner('reviews', { ...scope, company: 'Other', url: 'other.example' }, 201)
  const records = Object.fromEntries(checklist(first).map(row => [row.id, { status: 'supported', note: 'Private note' }]))
  first = await owner(`reviews/${first.id}/save`, { records, version: first.version })
  const dashboard = await owner(`reviews?selected=${second.id}`)
  const hidden = dashboard.items.find(item => item.id === first.id)
  const open = dashboard.items.find(item => item.id === second.id)
  assert.equal(hidden.records, undefined)
  assert.equal(hidden.progress.reviewed, 12)
  assert.equal(hidden.grade, 'A')
  assert.ok(open.records)
  assert.doesNotMatch(JSON.stringify(hidden), /Private note/)
  first = await owner(`reviews/${first.id}/request`, { requested: true, version: first.version })
  await owner(`reviews/${first.id}/return`, { reason: 'gap', version: first.version }, 403)
  await admin(`reviews/${first.id}/return`, { reason: 'invalid', version: first.version }, 400)
  await admin(`reviews/${first.id}/return`, { reason: 'gap', version: first.version - 1 }, 409)
  await admin(`reviews/${first.id}/return`, { reason: 'incomplete', version: first.version })
  const after = await owner(`reviews?selected=${first.id}`)
  assert.equal(after.items.find(item => item.id === first.id).returnReason, 'incomplete')
  assert.match(after.reminders.find(item => item.id === first.id).reminder, /missing decisions/)
  assert.deepEqual((await admin('reviews')).items, [])
  const returned = after.items.find(item => item.id === first.id)
  records.mfa.note = 'Revised reference'
  const edited = await owner(`reviews/${first.id}/save`, { records, version: returned.version })
  assert.equal(edited.returnReason, 'incomplete')
  const resubmitted = await owner(`reviews/${first.id}/request`, { requested: true, version: edited.version })
  assert.equal(resubmitted.returnReason, null)
  assert.equal((await admin('reviews')).items[0].id, first.id)
})

test('verified signup and single-use recovery revoke previous sessions', async t => {
  const messages = []
  const { client } = await fixture(t, message => messages.push(message))
  const first = client()
  const email = 'review@example.test'
  const password = randomUUID()
  const token = () => new URLSearchParams(messages.at(-1).link.split('?')[1]).get('token')
  await first('register', { email, password }, 403)
  await first('signup-link', { email })
  assert.equal(messages[0].purpose, 'verify')
  await first('verify', { token: token(), password })
  await first('verify', { token: token(), password }, 400)
  await first('login', { email, password })
  const second = client()
  await second('forgot', { email })
  assert.equal(messages[1].purpose, 'reset')
  const reset = { token: token(), password: randomUUID() }
  await second('reset', reset)
  await second('reset', reset, 400)
  assert.equal((await first('session')).user, null)
  await second('login', { email, password }, 401)
  assert.equal((await second('login', { email, password: reset.password })).user.email, email)
})

test('copying a guest review requires consent and preserves evidence dates across retries', async t => {
  const { client } = await fixture(t)
  const api = client()
  await api('register', credentials('copy@example.test'))
  const key = checklist(scope)[0].id
  const updated = '2024-01-01T00:00:00.000Z'
  const guest = { ...scope, id: randomUUID(), records:{ [key]:{ status:'supported', note:'Policy', updated } } }
  await api('copy-local', {...guest, authorized:false}, 400)
  const first = await api('copy-local', guest)
  assert.equal(first.item.records[key].updated, updated)
  const retry = await api('copy-local', guest)
  assert.equal(retry.copied, false)
  assert.equal(retry.item.id, first.item.id)
})

test('report history stays with its owner, excludes no-ops, caps versions and disappears on deletion',async t=>{
  const {client,db}=await fixture(t)
  const owner=client(),other=client(),admin=client()
  await owner('register',credentials('private@example.org'))
  await other('register',credentials('viewer@example.org'))
  const reviewer=(await admin('register',credentials('history@example.org'))).user
  db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(reviewer.id)
  let review=await owner('reviews',scope,201)
  const path='reviews/'+review.id
  for (let i=0;i<13;i++) {
    review=await owner(path+'/save',{version:review.version,records:{mfa:{status:'supported',note:'Decision '+i}}})
  }
  const history=await owner(path+'/history')
  assert.equal(history.history.length,10)
  assert.equal(history.history[0].records.mfa.note,'Decision 11')
  assert.equal(history.history[9].records.mfa.note,'Decision 2')
  await owner(path+'/save',review)
  await owner(path+'/save',{version:1,records:{}},409)
  assert.deepEqual(await owner(path+'/history'),history)
  review=await owner(path+'/request',{version:review.version,requested:true})
  await admin(path+'/history',undefined,403)
  await other(path+'/history',undefined,404)
  assert.doesNotMatch(JSON.stringify(await admin('reviews?selected='+review.id)),/Decision 11/)
  await owner(path+'/remove',{version:review.version})
  assert.equal(db.prepare('SELECT count(*) AS n FROM review_history').get().n,0)
})

test('private website history and scheduled retries require current authorization and respect pause',async t=>{
  let time=Date.now(),approved=false,calls=0,block=true
  const page={url:'https://store.example/',source:'Public HTML',checks:qualityChecks([true,true,true,true,true,null,null]),
    size:100,images:0,fields:0,styles:0,scripts:0}
  const monitor={permits:()=>approved,measure:async urls=>{
    calls++
    assert.deepEqual(urls,[page.url])
    if(block)throw Error('Failed')
    return [{...page,metrics:{requests:2,bytes:500,lcp:500,duration:1200,errors:0,storageKeys:1}}]
  }}
  const {client,tick}=await fixture(t,null,{monitor,now:()=>time})
  const a=client(),b=client()
  await a('register',credentials('a@example.org'))
  await b('register',credentials('b@example.org'))
  const input={pages:[{...page,html:'DO NOT STORE'}],version:0,authorized:true}
  await a('sites',{...input,authorized:false},400)
  let site=await a('sites',input)
  assert.equal(JSON.stringify(site).includes('DO NOT STORE'),false)
  assert.deepEqual((await b('sites')).sites,[])
  const path='sites/'+site.id
  const config={version:1,repeat:'Hourly',authorized:true}
  await b(path+'/schedule',config,404)
  await a(path+'/schedule',config,403)
  approved=true
  site=await a(path+'/schedule',config)
  await a('sites',input,409)
  time=site.next
  await Promise.all([tick(),tick()])
  assert.equal(calls,1)
  await tick()
  assert.equal(calls,1)
  block=false
  time+=61000
  await tick()
  site=(await a('sites')).sites[0]
  assert.equal(site.runs.length,2)
  assert.equal(site.runs[0].pages[0].metrics.measured,true)
  time=site.next
  approved=false
  await tick()
  assert.equal(calls,2)
  site=(await a('sites')).sites[0]
  assert.equal(site.repeat,'')
  await a(path+'/remove',{version:site.version})
  assert.deepEqual((await a('sites')).sites,[])
})
