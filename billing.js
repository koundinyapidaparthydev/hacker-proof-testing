import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'

const closed = ['expired', 'failed', 'canceled', 'incomplete_expired']
const checkoutEvents = new Set([
  'checkout.session.completed', 'checkout.session.expired',
  'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed',
])
const subscriptionEvents = new Set([
  'customer.subscription.created', 'customer.subscription.updated',
  'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed',
])

function checkoutParams(product, customer, token, origin) {
  const recurring = product.mode === 'subscription'
  return {
    mode: product.mode,
    customer,
    client_reference_id: token,
    ...(recurring && { subscription_data: { metadata: { billing_order: token } } }),
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd', unit_amount: product.cents, product_data: { name: product.name },
        ...(recurring && { recurring: { interval: 'month' } }),
      },
    }],
    success_url: `${origin}/?billing=return`,
    cancel_url: `${origin}/?billing=cancel`,
  }
}

function hostedUrl(session, host, live) {
  if (session.livemode !== live || new URL(session.url).origin !== `https://${host}`) {
    throw new Error('Unexpected Stripe session')
  }
  return session.url
}

export function installBilling({ app, db, origin, auth }) {
  const { STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: secret } = process.env
  const live = process.env.HP_STRIPE_MODE === 'live'
  const sandbox = !key && !secret && !process.env.HP_STRIPE_MODE
  const mode = live ? 'stripe-live' : 'stripe-test'
  const products = [
    { mode: 'payment', name: 'One-time supporter', cents: 1500 },
    { mode: 'subscription', name: 'Monthly supporter', cents: 500 },
  ]
  const base = new URL(origin).origin
  const configured=live
    ? base.startsWith('https://') && /^sk_live_[A-Za-z0-9]+$/.test(key)
    : (!process.env.HP_STRIPE_MODE || process.env.HP_STRIPE_MODE==='test') && /^sk_test_[A-Za-z0-9]+$/.test(key)

  db.exec(`
    CREATE TABLE IF NOT EXISTS billing_environment (
      id INTEGER PRIMARY KEY CHECK(id=1), mode TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS billing_demo (
      user_id TEXT PRIMARY KEY, payment INTEGER DEFAULT 0, subscription TEXT DEFAULT 'none'
    );
    CREATE TABLE IF NOT EXISTS billing_customers (
      user_id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, customer TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS billing_orders (
      id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, mode TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL, session TEXT UNIQUE, subscription TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'open', cancel_at INTEGER, revision INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS billing_current ON billing_orders(user_id, mode)
      WHERE status NOT IN ('expired','failed','canceled','incomplete_expired');
    CREATE TABLE IF NOT EXISTS billing_events (event_id TEXT PRIMARY KEY);
  `)
  // Existing Stripe rows predate live mode and belong to a test account.
  if (db.prepare('SELECT 1 FROM billing_customers LIMIT 1').get())
    db.prepare("INSERT OR IGNORE INTO billing_environment VALUES (1,'stripe-test')").run()
  let stripe=null
  if (configured && /^whsec_[a-zA-Z0-9]+$/.test(secret)) {
    db.prepare('INSERT OR IGNORE INTO billing_environment VALUES (1,?)').run(mode)
    if (db.prepare('SELECT mode FROM billing_environment WHERE id=1').get().mode===mode)
      stripe=new Stripe(key,{timeout:10000,maxNetworkRetries:1})
  }
  const account = db.prepare('SELECT * FROM billing_customers WHERE user_id = ?')
  const latest = db.prepare('SELECT * FROM billing_orders WHERE user_id = ? AND mode = ? ORDER BY id DESC LIMIT 1')
  const demo = db.prepare('SELECT * FROM billing_demo WHERE user_id = ?')

  function available(req, res, next) {
    res.set('Cache-Control', 'no-store')
    if (!sandbox && !stripe) return res.status(503).json({ error: 'Stripe billing is not configured correctly.' })
    next()
  }

  app.get('/api/billing', auth, available, (req, res) => {
    const id = req.user.id
    if (sandbox) {
      const row = demo.get(id)
      return res.json({
        mode: 'sandbox', products, payment: row?.payment ? 'simulated' : 'none',
        subscription: { status: row?.subscription ?? 'none' }, portal: false,
      })
    }
    const sub = latest.get(id, 'subscription')
    res.json({
      mode, products, payment: latest.get(id, 'payment')?.status ?? 'none',
      subscription: { status: sub?.status ?? 'none', cancelAt: sub?.cancel_at },
      portal: Boolean(account.get(id)?.customer),
    })
  })

  async function customerFor(id) {
    db.prepare('INSERT OR IGNORE INTO billing_customers(user_id, token) VALUES (?, ?)').run(id, randomUUID())
    const row = account.get(id)
    if (row.customer) return row.customer
    const customer = await stripe.customers.create({ metadata: { account: row.token } }, { idempotencyKey: row.token })
    if (customer.livemode !== live) throw new Error('Unexpected payment environment')
    db.prepare('UPDATE billing_customers SET customer = ? WHERE user_id = ? AND customer IS NULL').run(customer.id, id)
    return account.get(id).customer
  }

  app.post('/api/billing/checkout', auth, available, async (req, res) => {
    const id = req.user.id
    const product = products.find(p => p.mode === req.body?.mode)
    if (!product || Object.keys(req.body).length !== 1) return res.status(400).json({ error: 'Choose a billing product.' })
    if (sandbox) {
      db.prepare('INSERT OR IGNORE INTO billing_demo(user_id) VALUES (?)').run(id)
      if (product.mode === 'payment') db.prepare('UPDATE billing_demo SET payment = 1 WHERE user_id = ?').run(id)
      else db.prepare("UPDATE billing_demo SET subscription = 'simulated' WHERE user_id = ?").run(id)
      return res.json({ simulated: true })
    }

    try {
      const customer = await customerFor(id)
      // Persist the attempt before calling Stripe, so retries share a key even after a restart.
      db.prepare('INSERT OR IGNORE INTO billing_orders(user_id, mode, token) VALUES (?, ?, ?)')
        .run(id, product.mode, randomUUID())
      const order = latest.get(id, product.mode)
      if (order.status !== 'open') return res.status(409).json({ error: 'This product is already purchased or pending.' })
      const session = order.session
        ? await stripe.checkout.sessions.retrieve(order.session)
        : await stripe.checkout.sessions.create(checkoutParams(product, customer, order.token, base), { idempotencyKey: order.token })
      if (session.status !== 'open') return res.status(409).json({ error: 'Checkout ended. Refresh billing after Stripe confirms.' })
      const url = hostedUrl(session, 'checkout.stripe.com', live)
      db.prepare('UPDATE billing_orders SET session = ? WHERE id = ? AND session IS NULL').run(session.id, order.id)
      res.json({ url })
    } catch {
      res.status(502).json({ error: 'Could not open Stripe checkout. Try again.' })
    }
  })

  app.post('/api/billing/portal', auth, available, async (req, res) => {
    const id = req.user.id
    if (sandbox && req.body?.action === 'cancel' && Object.keys(req.body).length === 1) {
      db.prepare("UPDATE billing_demo SET subscription = 'canceled' WHERE user_id = ? AND subscription = 'simulated'").run(id)
      return res.json({ simulated: true })
    }
    if (Object.keys(req.body ?? {}).length) return res.status(400).json({ error: 'Invalid portal request.' })
    if (sandbox) return res.json({ simulated: true })
    const customer = account.get(id)?.customer
    if (!customer) return res.status(409).json({ error: 'Start a checkout first.' })
    try {
      const session = await stripe.billingPortal.sessions.create({ customer, return_url: `${base}/?billing=return` })
      res.json({ url: hostedUrl(session, 'billing.stripe.com', live) })
    } catch {
      res.status(502).json({ error: 'Could not open the Stripe customer portal. Try again.' })
    }
  })

  async function changesFor(event, order, object) {
    if (event.type === 'checkout.session.expired') return { status: 'expired' }
    if (order.mode === 'payment') {
      if (event.type === 'checkout.session.async_payment_failed') return { status: 'failed' }
      return { status: object.payment_status === 'paid' ? 'paid' : 'processing' }
    }
    // Refresh from Stripe: delivery order (even within a single second) is not guaranteed.
    const id = object.object === 'subscription' ? object.id : object.subscription
    if (!id || (order.subscription && order.subscription !== id)) return null
    const sub = event.type === 'customer.subscription.deleted' ? object : await stripe.subscriptions.retrieve(id)
    if (sub.livemode !== live || sub.id !== id || sub.customer !== object.customer ||
        sub.metadata?.billing_order !== order.token) return null
    const status = event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status
    const periodEnd = sub.items?.data[0]?.current_period_end ?? sub.current_period_end
    const cancelAt = closed.includes(status) ? null : sub.cancel_at ?? (sub.cancel_at_period_end ? periodEnd : null)
    return { status, subscription: id, cancelAt }
  }

  const seen = db.prepare('SELECT 1 FROM billing_events WHERE event_id = ?')
  async function apply(event) {
    const object = event.data.object
    const checkout = checkoutEvents.has(event.type)
    if ((!checkout && !subscriptionEvents.has(event.type)) || seen.get(event.id)) return
    const token = checkout ? object.client_reference_id : object.metadata?.billing_order
    if (!token || !object.customer) return
    const order = db.prepare(`SELECT o.* FROM billing_orders o JOIN billing_customers c USING(user_id)
      WHERE o.token = ? AND c.customer = ?`).get(token, object.customer)
    if (!order || closed.includes(order.status) || order.status === 'paid') return
    if (checkout) {
      if (object.object !== 'checkout.session' || object.id !== order.session || object.mode !== order.mode) return
      if (event.type === 'checkout.session.expired' && order.status !== 'open') return
      if (live && order.mode==='payment' && event.type!=='checkout.session.expired' &&
          (object.currency!=='usd' || object.amount_total!==products[0].cents)) throw Error('Unexpected checkout amount')
    } else if (object.object !== 'subscription' || order.mode !== 'subscription') return

    const change = await changesFor(event, order, object)
    if (!change) return
    // Never hold a SQLite transaction across I/O. Retry concurrent updates against fresh state.
    db.exec('BEGIN IMMEDIATE')
    try {
      if (db.prepare('INSERT OR IGNORE INTO billing_events VALUES (?)').run(event.id).changes) {
        const updated = db.prepare(`UPDATE billing_orders SET status = ?, subscription = ?, cancel_at = ?,
          revision = revision + 1 WHERE id = ? AND revision = ?`)
          .run(change.status, change.subscription ?? null, change.cancelAt ?? null, order.id, order.revision)
        if (!updated.changes) throw new Error('Concurrent billing update')
      }
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  app.post('/api/billing/webhook', async (req, res) => {
    if (!stripe) return res.sendStatus(503)
    if (!Buffer.isBuffer(req.body)) return res.sendStatus(400)
    let event
    try {
      event = stripe.webhooks.constructEvent(req.body, req.get('Stripe-Signature'), secret)
    } catch {
      return res.sendStatus(400)
    }
    if (!event?.id || event.livemode !== live || event.data?.object?.livemode !== live) return res.sendStatus(400)
    try {
      await apply(event)
      res.json({ received: true })
    } catch {
      res.sendStatus(503)
    }
  })
}
