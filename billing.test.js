import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import express from 'express'
import Stripe from 'stripe'
import { installBilling } from './billing.js'

const origin = 'https://example.invalid'
const secret = `whsec_${randomBytes(24).toString('hex')}`
const testKey = `sk_test_${randomBytes(24).toString('hex')}`

// Keep the real SDK signature verifier; intercept all resource calls before transport.
function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const sessions = new Map()
  const subscriptions = new Map()
  const calls = []
  let fixtureLive=false
  t.mock.method(Stripe.StripeResource.prototype, '_makeRequest', async (method, path, params, options) => {
    calls.push({ method, path, params, options })
    const live = fixtureLive
    if (path === '/v1/customers') return { id: `cus_${params.metadata.account}`, livemode: live }
    if (path === '/v1/checkout/sessions') {
      const id = `cs_test_${params.client_reference_id}`
      const session = {
        id, object: 'checkout.session', mode: params.mode, status: 'open', customer: params.customer,
        client_reference_id: params.client_reference_id, livemode: live, url: `https://checkout.stripe.com/${id}`,
      }
      sessions.set(id, session)
      return session
    }
    if (path.startsWith('/v1/checkout/sessions/')) return sessions.get(path.split('/').at(-1))
    if (path === '/v1/billing_portal/sessions') return { livemode: live, url: 'https://billing.stripe.com/test' }
    if (path.startsWith('/v1/subscriptions/')) {
      const sub = subscriptions.get(path.split('/').at(-1))
      if (sub) return sub
    }
    throw new Error('Unavailable test resource')
  })

  async function start(key = testKey, signing = secret, mode = undefined) {
    const app = express()
    app.use('/api/billing/webhook', express.raw({ type: 'application/json' }))
    app.use(express.json())
    function auth(req, res, next) {
      const id = req.get('x-test-user')
      if (!id) return res.sendStatus(401)
      req.user = { id, email: `${id}@example.invalid`, role: 'user' }
      next()
    }
    const previous = process.env
    try {
      process.env = { ...previous, STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: signing, HP_STRIPE_MODE:mode }
      installBilling({ app, db, origin, auth })
    } finally {
      process.env = previous
    }
    const server = app.listen(0, '127.0.0.1')
    t.after(() => server.close())
    await once(server, 'listening')
    const base = `http://127.0.0.1:${server.address().port}/api/billing`
    async function request(path = '', body, user = 'alex', expected = 200, signature) {
      const headers = { 'content-type': 'application/json' }
      if (user) headers['x-test-user'] = user
      if (signature) headers['stripe-signature'] = signature
      const response = await fetch(base + path, {
        method: body === undefined ? 'GET' : 'POST', headers,
        body: typeof body === 'string' ? body : JSON.stringify(body),
      })
      assert.equal(response.status, expected)
      if (response.ok) return response.json()
      return response.text()
    }
    function send(type, object, { id = randomUUID(), expected = 200, live = false } = {}) {
      const payload = JSON.stringify({ id, type, livemode: live, data: { object } }, null, 2)
      const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret })
      return request('/webhook', payload, null, expected, signature)
    }
    return { request, send }
  }
  return { start, sessions, subscriptions, calls, db, liveFixtures:()=>{fixtureLive=true} }
}

test('sandbox requires auth, isolates accounts and cannot grant or influence Stripe state', async t => {
  const { start, calls } = fixture(t)
  const { request } = await start('', '')
  await request('', undefined, null, 401)
  await request('/checkout', { mode: 'payment' }, null, 401)
  await request('/portal', {}, null, 401)
  await request('/webhook', {}, null, 503)
  assert.equal((await request()).mode, 'sandbox')
  for (const mode of ['payment', 'subscription']) {
    assert.deepEqual(await request('/checkout', { mode }), { simulated: true })
  }
  assert.equal((await request()).payment, 'simulated')
  assert.equal((await request()).subscription.status, 'simulated')
  assert.equal((await request('', undefined, 'sam')).subscription.status, 'none')
  await request('/portal', { action: 'cancel' })
  assert.equal((await request()).subscription.status, 'canceled')
  const stripe = await start()
  assert.equal((await stripe.request()).subscription.status, 'none')
  assert.equal((await stripe.request()).payment, 'none')
  assert.equal(calls.length, 0)
})

test('partial or non-test configuration fails closed; secrets are not returned', async t => {
  const { start, calls } = fixture(t)
  for (const [key, signing] of [[testKey, ''], ['', secret], [testKey.replace('test', 'live'), secret]]) {
    const { request } = await start(key, signing)
    const error = await request('/checkout', { mode: 'payment' }, 'alex', 503)
    assert.ok(!error.includes(testKey) && !error.includes(secret) && !error.includes('sk_live_'))
    await request('/webhook', {}, null, 503)
  }
  assert.equal(calls.length, 0)
})

test('checkout and portal use only the signed-in account, fixed prices and configured return origin', async t => {
  const { start, calls, sessions } = fixture(t)
  const { request } = await start()
  await request('/portal', {}, 'alex', 409)
  await request('/checkout', { mode: 'payment', amount: 1 }, 'alex', 400)
  await request('/checkout', { mode: 'grade' }, 'alex', 400)
  const body = { mode: 'payment' }
  const checkout = await request('/checkout', body)
  const [session] = sessions.values()
  assert.equal(checkout.url, session.url)
  assert.deepEqual(await request('/checkout', body), checkout)
  assert.equal(calls.filter(c => c.path === '/v1/checkout/sessions').length, 1)
  const { params, options } = calls[1]
  assert.equal(params.line_items[0].price_data.unit_amount, 1500)
  assert.equal(params.line_items[0].price_data.recurring, undefined)
  assert.equal(params.success_url, `${origin}/?billing=return`)
  assert.equal(options.idempotencyKey, session.client_reference_id)
  assert.equal((await request()).payment, 'open')
  await request('/portal', {}, 'sam', 409)
  await request('/portal', { customer: session.customer }, 'sam', 400)
  assert.equal((await request('/portal', {})).url, 'https://billing.stripe.com/test')
  assert.equal(calls.at(-1).params.customer, session.customer)
  assert.equal(calls.at(-1).params.return_url, `${origin}/?billing=return`)
})

test('expired checkout can be replaced without a late event changing the new order', async t => {
  const { start, sessions } = fixture(t)
  const { request, send } = await start()
  const body = { mode: 'payment' }
  const first = await request('/checkout', body)
  const [old] = sessions.values()
  await send('checkout.session.expired', { ...old, status: 'expired' })
  assert.equal((await request()).payment, 'expired')
  assert.notEqual((await request('/checkout', body)).url, first.url)
  await send('checkout.session.completed', { ...old, status: 'complete', payment_status: 'paid' })
  assert.equal((await request()).payment, 'open')
})

test('only signed, registered test payments settle; event deduplication survives reinstall', async t => {
  const { start, sessions, db } = fixture(t)
  const { request, send } = await start()
  await request('/checkout', { mode: 'payment' })
  const [session] = sessions.values()
  const paid = { ...session, status: 'complete', payment_status: 'paid' }
  const completed = 'checkout.session.completed'
  await request('/webhook', {}, null, 400)
  await request('/webhook', JSON.stringify(paid), null, 400, Stripe.webhooks.generateTestHeaderString({ payload: '{}', secret }))
  await send(completed, paid, { live: true, expected: 400 })
  await send(completed, { ...paid, livemode: true }, { expected: 400 })
  await send(completed, { ...paid, customer: 'unrelated' })
  await send(completed, { ...paid, id: 'other_session' })
  assert.equal((await request()).payment, 'open')
  await send(completed, { ...paid, payment_status: 'unpaid' }, { id: 'pending' })
  assert.equal((await request()).payment, 'processing')
  const restarted = await start()
  await restarted.send(completed, paid, { id: 'pending' })
  assert.equal((await restarted.request()).payment, 'processing')
  await restarted.send('checkout.session.async_payment_succeeded', paid, { id: 'settled' })
  await restarted.send('checkout.session.async_payment_succeeded', paid, { id: 'settled' })
  await restarted.send('checkout.session.expired', session)
  assert.equal((await restarted.request()).payment, 'paid')
  assert.equal(db.prepare('SELECT count(*) AS n FROM billing_events').get().n, 2)
  assert.equal((await restarted.request('', undefined, 'sam')).payment, 'none')
  await restarted.request('/checkout', { mode: 'payment' }, 'alex', 409)
  const sandbox = await start('', '')
  assert.equal((await sandbox.request()).payment, 'none')
})

test('monthly checkout refreshes current status, retries failed webhooks and respects cancellation', async t => {
  const { start, sessions, subscriptions, calls } = fixture(t)
  const { request, send } = await start()
  const body = { mode: 'subscription' }
  await request('/checkout', body)
  const [session] = sessions.values()
  const { params } = calls.at(-1)
  assert.deepEqual(params.line_items[0].price_data.recurring, { interval: 'month' })
  assert.equal(params.line_items[0].price_data.unit_amount, 500)
  const sub = {
    object: 'subscription', id: 'sub_example', status: 'active', livemode: false,
    customer: session.customer, metadata: params.subscription_data.metadata,
    items: { data: [{ current_period_end: 2000000000 }] },
  }
  const complete = { ...session, status: 'complete', subscription: sub.id }
  await send('checkout.session.completed', complete, { id: 'retry', expected: 503 })
  assert.equal((await request()).subscription.status, 'open')
  subscriptions.set(sub.id, sub)
  await send('checkout.session.completed', complete, { id: 'retry' })
  assert.equal((await request()).subscription.status, 'active')
  await request('/checkout', body, 'alex', 409)
  subscriptions.set(sub.id, { ...sub, status: 'past_due' })
  await send('customer.subscription.updated', sub)
  assert.equal((await request()).subscription.status, 'past_due')
  subscriptions.set(sub.id, { ...sub, cancel_at_period_end: true })
  await send('customer.subscription.updated', sub)
  assert.deepEqual((await request()).subscription, { status: 'active', cancelAt: 2000000000 })
  await send('customer.subscription.deleted', { ...sub, status: 'canceled' })
  await send('customer.subscription.updated', sub)
  assert.deepEqual((await request()).subscription, { status: 'canceled', cancelAt: null })
  await request('/checkout', body)
  await send('customer.subscription.created', sub)
  assert.equal((await request()).subscription.status, 'open')
  assert.equal(sessions.size, 2)
})

test('live mode needs explicit selection, its own database and matching signed amount',async t=>{
  const {start,liveFixtures,sessions}=fixture(t)
  liveFixtures()
  const key=testKey.replace('test','live')
  const {request,send}=await start(key,secret,'live')
  assert.equal((await request()).mode,'stripe-live')
  await request('/checkout',{mode:'payment'})
  const [s]=sessions.values()
  const paid={...s,payment_status:'paid',currency:'usd',amount_total:1500}
  await send('checkout.session.completed',paid,{expected:400})
  await send('checkout.session.completed',{...paid,amount_total:100},{live:true,expected:503})
  assert.equal((await request()).payment,'open')
  await send('checkout.session.completed',paid,{live:true})
  assert.equal((await request()).payment,'paid')
  const switched=await start()
  await switched.request('',undefined,'alex',503)
})
