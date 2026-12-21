import { browserMonitor } from './browser-monitor.js'
import { installSiteMonitor } from './site-monitor.js'
import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { installWorkspace, transaction } from './workspace.js'
import { installCertificates } from './certificates.js'
import { installBilling } from './billing.js'
import { installInsights } from './insights.js'

const root = fileURLToPath(new URL('.', import.meta.url))
const dataDir = resolve(process.env.HP_DATA_DIR || resolve(root, '.hackerproof'))
const port = Number(process.env.PORT ?? 4180)
const base = process.env.HP_ORIGIN || `http://localhost:${port}`

export function createServer({ db, origin = base, sendMail, monitor, now }) {
  const url = new URL(origin)
  if (url.origin !== origin || (url.protocol !== 'https:' && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
    throw Error('Use a trusted HTTPS origin, or a local HTTP origin, without a trailing slash.')
  }
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    // Keep WebKit's Origin on same-origin POSTs without sending referrers to other sites.
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin', 'Cache-Control': 'no-store' })
    if (req.headers.host !== url.host) return res.status(400).send('Open the configured HackerProof address.')
    next()
  })
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.path === '/billing/webhook') return next()
    if (req.get('Origin') !== origin || !req.is('application/json')) {
      return res.status(403).json({ error: 'Use the original HackerProof workspace.' })
    }
    next()
  })
  app.post('/api/billing/webhook', express.raw({ type: 'application/json', limit: '256kb' }))
  app.use(express.json({ limit: '96kb' }))
  const workspace = installWorkspace({
    app, db, origin, sendMail,
    invalidate: id => certificates.invalidate(id),
    reminderFor: item => certificates.reminderFor(item),
    statusFor: item => certificates.statusFor(item),
  })
  const services = { app, db, origin, ...workspace }
  const certificates = installCertificates(services)
  installBilling(services)
  const insights = installInsights(services)
  const sites = installSiteMonitor({...services,monitor,now})
  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown workspace route.' }))
  app.use(express.static(resolve(root, 'dist'), { cacheControl: false, redirect: false }))
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    const code = err.status ?? err.statusCode
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
    if (Number.isInteger(code) && code >= 400 && code < 500) {
      return res.status(code).json({ error: err.message })
    }
    console.error('Workspace request failed:', err.code || err.name)
    res.status(500).json({ error: 'The workspace could not complete this request.' })
  })
  let busy = false
  async function tick() {
    if (busy) return
    busy = true
    try {
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now())
      certificates.sweep()
      await insights.collect()
      await sites.collect()
    } finally { busy = false }
  }
  return { app, tick }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.umask(0o077)
  const publicDirs = ['dist', 'dist-firebase'].map(dir => resolve(root, dir))
  if (publicDirs.some(dir => dataDir === dir || dataDir.startsWith(dir + sep))) {
    throw Error('Choose a private database directory outside the public build.')
  }
  mkdirSync(dataDir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(resolve(dataDir, 'workspace.sqlite'))
  db.exec('PRAGMA journal_mode = WAL')
  const monitor=process.env.HP_APPROVED_SITES ? browserMonitor(process.env.HP_APPROVED_SITES) : undefined
  const { app, tick } = createServer({ db, monitor })
  const [command, id] = process.argv.slice(2)
  if (command === 'promote' || command === 'demote') {
    // No default administrator or web-based self-promotion. Only a host operator can grant the role.
    transaction(db, () => {
      const role = command === 'promote' ? 'admin' : 'customer'
      if (!id || !db.prepare('UPDATE accounts SET role=? WHERE id=? AND disabled=0').run(role, id).changes) {
        throw Error('Provide the active account ID shown in Account.')
      }
      db.prepare('DELETE FROM sessions WHERE account=?').run(id)
      db.prepare('INSERT INTO activity(actor,subject,event,time) VALUES (?,?,?,?)')
        .run(id, id, `Host assigned role: ${role}`, Date.now())
      console.log(`Role: ${role}. Sign in again.`)
    })
    db.close()
  } else if (command) {
    throw Error('Unknown command. Use npm start or node server.js promote|demote ACCOUNT_ID.')
  } else {
    app.listen(port, '127.0.0.1', () => {
      console.log(`HackerProof · ${base}`)
      const run = () => tick().catch(err => console.error('Scheduled checks failed:', err.code || err.name))
      run()
      setInterval(run, 60_000).unref()
    })
  }
}
