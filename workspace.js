import { decisionChanges, evidenceTime, priorLimit } from './review-history.js'
import { deliver } from './mail.js'
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { rateLimit } from 'express-rate-limit'
import { makeReview, checklist, labels, summarize } from './review.js'
import { previewEvidence } from './evidence.js'
import { returnReasons } from './grading.js'

const derive = promisify(scrypt)
const sessionDuration = 8 * 60 * 60
const digest = value => createHash('sha256').update(value).digest('hex')
const hashPassword = (value, salt) => derive(value, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 << 20 })

export function fail(status, message) {
  throw Object.assign(new Error(message), { status, expose: true })
}

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

function normalizeRecords(review, input) {
  if (!input || Array.isArray(input) || typeof input !== 'object') fail(400, 'Expected a set of decisions.')
  const allowed = new Set(checklist(review).map(c => c.id))
  const records = {}
  for (const [key, record] of Object.entries(input)) {
    if (!allowed.has(key) || typeof record?.status !== 'string' || !Object.hasOwn(labels, record.status) ||
        typeof record.note !== 'string' || record.note.length > 1000 ||
        (record.status !== 'pending' && !record.note.trim())) fail(400, 'Invalid control decision or missing note.')
    const clean = { status: record.status, note: record.note.trim() }
    if (Object.hasOwn(record, 'attestation')) {
      const { asOf, value } = record.attestation ?? {}
      try {
        const [row] = previewEvidence(review, JSON.stringify({
          version: 1, assetType: review.type, asOf, controls: { [key]: value },
        }))
        if (row.status !== clean.status) throw Error()
      } catch { fail(400, 'Invalid dated attestation.') }
      clean.attestation = { asOf, value }
      clean.note = `Self-reported ${asOf}: ${value ? 'yes' : 'no'}.`
    }
    const previous = review.records[key]
    // Updating another control must not refresh old evidence.
    const unchanged = previous && previous.status === clean.status && previous.note === clean.note &&
      JSON.stringify(previous.attestation) === JSON.stringify(clean.attestation)
    records[key] = unchanged ? previous : { ...clean, updated: new Date().toISOString() }
  }
  return records
}

export function installWorkspace({ app, db, origin, sendMail, invalidate, reminderFor, statusFor }) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, pass BLOB NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer', disabled INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id), company TEXT NOT NULL,
      url TEXT NOT NULL, type TEXT NOT NULL, records TEXT NOT NULL, version INTEGER NOT NULL,
      requested INTEGER NOT NULL DEFAULT 0, modified INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS review_history (
      assessment TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      version INTEGER NOT NULL, at INTEGER NOT NULL, records TEXT NOT NULL,
      PRIMARY KEY(assessment,version)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS local_copies (
      owner TEXT NOT NULL, source TEXT NOT NULL, assessment TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      PRIMARY KEY(owner,source)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS by_owner ON assessments(owner);
    CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY, actor TEXT NOT NULL, subject TEXT NOT NULL, event TEXT NOT NULL, time INTEGER NOT NULL
    ) STRICT;
  `)
  if (!db.prepare('PRAGMA table_info(assessments)').all().some(row => row.name === 'returnReason')) {
    db.exec('ALTER TABLE assessments ADD COLUMN returnReason TEXT')
  }
  const audit = (user, id, event) => db.prepare('INSERT INTO activity(actor,subject,event,time) VALUES (?,?,?,?)')
    .run(user.id, id, event, Date.now())
  const cookie = { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/' }
  const name = cookie.secure ? '__Host-hackerproof' : 'hackerproof_local'
  const tokenKey = req => digest(req.headers.cookie?.split(/;\s*/).find(pair => pair.startsWith(name + '='))?.slice(name.length + 1) || '')
  const session = req => db.prepare(`SELECT a.id, a.email, a.role FROM accounts a JOIN sessions s ON a.id=s.account
    WHERE s.token=? AND s.expires>? AND a.disabled=0`).get(tokenKey(req), Date.now())
  function auth(req, res, next) {
    req.user = session(req)
    if (!req.user) fail(401, 'Sign in again to access your workspace.')
    if ((req.method !== 'GET' || req.get('X-Workspace-User')) && req.get('X-Workspace-User') !== req.user.id) {
      fail(409, 'Account changed. Reload before saving.')
    }
    next()
  }
  function admin(req, res, next) {
    if (req.user.role !== 'admin') fail(403, 'Administrator access required.')
    next()
  }
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 15, skipSuccessfulRequests: true,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  })
  const requireMail = Boolean(sendMail || origin.startsWith('https:') || process.env.HP_MAIL_URL)
  db.exec('CREATE TABLE IF NOT EXISTS mail_links (hash TEXT PRIMARY KEY, email TEXT, purpose TEXT, expires INTEGER) STRICT')
  const mailLimit = rateLimit({windowMs:900000,limit:8,message:{error:'Please wait before requesting another link.'}})
  async function issue(email,purpose) {
    const token = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM mail_links WHERE expires<=?').run(Date.now())
    db.prepare('INSERT INTO mail_links VALUES (?,?,?,?)').run(digest(token),email,purpose,Date.now()+1800000)
    try { await (sendMail || deliver)({email,purpose,link:origin+'/#/'+purpose+'?token='+token}) }
    catch { db.prepare('DELETE FROM mail_links WHERE hash=?').run(digest(token));fail(503,'Email delivery is unavailable.') }
  }
  app.post(['/api/forgot','/api/signup-link'],mailLimit,async(req,res)=>{
    const email=String(req.body?.email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) fail(400,'Check your email.')
    if (!sendMail && (!process.env.HP_MAIL_URL || !process.env.HP_MAIL_KEY)) fail(503,'Email delivery is unavailable.')
    const found=db.prepare('SELECT id FROM accounts WHERE email=? AND disabled=0').get(email)
    if(req.path==='/api/forgot'){
      if(found) await issue(email,'reset')
    } else if(!found) await issue(email,'verify')
    res.json({pending:true})
  })
  app.post(['/api/verify','/api/reset'],authLimit,async(req,res)=>{
    const {token,password}=req.body||{}
    if(typeof token!=='string'||typeof password!=='string'||password.length<12||password.length>128)fail(400,'Check the link and password length.')
    const salt=randomBytes(16).toString('hex')
    const pass=await hashPassword(password,salt)
    transaction(db,()=>{
      const row=db.prepare('SELECT email,purpose FROM mail_links WHERE hash=? AND purpose=? AND expires>?').get(digest(token),req.path.slice(5),Date.now())
      if(!row)fail(400,'Link invalid or expired. Request a new link.')
      if(row.purpose==='verify'){
        if(!db.prepare('INSERT OR IGNORE INTO accounts(id,email,salt,pass) VALUES (?,?,?,?)').run(randomUUID(),row.email,salt,pass).changes)fail(409,'Account already exists.')
      } else {
        const account=db.prepare('SELECT id FROM accounts WHERE email=? AND disabled=0').get(row.email)
        if(!account)fail(400,'Account unavailable.')
        db.prepare('UPDATE accounts SET salt=?, pass=? WHERE id=?').run(salt,pass,account.id)
        db.prepare('DELETE FROM sessions WHERE account=?').run(account.id)
      }
      db.prepare('DELETE FROM mail_links WHERE email=?').run(row.email)
    })
    res.json({ok:true})
  })
  app.get('/api/session', (req, res) => res.json({ user: session(req) ?? null, ...(requireMail ? { requireMail } : {}) }))
  app.post(['/api/register', '/api/login'], authLimit, async (req, res) => {
    const { email: input, password } = req.body ?? {}
    const email = typeof input === 'string' ? input.trim().toLowerCase() : ''
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 12 || password.length > 128) {
      fail(400, 'Use a valid email and a password of 12–128 characters.')
    }
    const register = req.path === '/api/register'
    if(register && requireMail) fail(403,'Verify your email first.')
    const existing = db.prepare('SELECT salt FROM accounts WHERE email=?').get(email)
    const salt = existing?.salt ?? randomBytes(16).toString('hex')
    const hash = await hashPassword(password, salt)
    const token = randomBytes(32).toString('hex')
    const user = transaction(db, () => {
      if (register) {
        const inserted = db.prepare('INSERT OR IGNORE INTO accounts(id,email,salt,pass) VALUES (?,?,?,?)')
          .run(randomUUID(), email, salt, hash)
        if (!inserted.changes) fail(409, 'Account unavailable. Try signing in.')
      }
      const row = db.prepare('SELECT * FROM accounts WHERE email=?').get(email)
      if (!row || row.disabled || !timingSafeEqual(row.pass, hash)) fail(401, 'Sign-in failed. Check your email and password.')
      db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(tokenKey(req), Date.now())
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token), row.id, Date.now() + sessionDuration * 1000)
      audit(row, row.id, register ? 'Account created' : 'Signed in')
      return { id: row.id, email, role: row.role }
    })
    res.cookie(name, token, { ...cookie, maxAge: sessionDuration * 1000 }).json({ user })
  })
  app.post('/api/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token=?').run(tokenKey(req))
    res.clearCookie(name, cookie).json({ ok: true })
  })
  app.get('/api/admin', auth, admin, (req, res) => {
    const users = db.prepare(`SELECT id,email,role,disabled FROM accounts ORDER BY email`).all()
    const recent = db.prepare(`SELECT a.email, e.event, e.time, e.subject FROM activity e
      JOIN accounts a ON e.actor=a.id ORDER BY e.id DESC LIMIT 30`).all()
    res.json({ users, recent })
  })
  app.post('/api/admin/:id/access', auth, admin, (req, res) => {
    const id = req.params.id
    if (typeof req.body?.disabled !== 'boolean') fail(400, 'Choose the account status.')
    transaction(db, () => {
      const disabled = Number(req.body.disabled)
      if (!db.prepare("UPDATE accounts SET disabled=? WHERE id=? AND role='customer'").run(disabled, id).changes) {
        fail(404, 'Customer not found.')
      }
      if (disabled) {
        db.prepare('DELETE FROM sessions WHERE account=?').run(id)
        for (const { id: reviewId } of db.prepare('SELECT id FROM assessments WHERE owner=?').all(id)) invalidate(reviewId)
        db.prepare('UPDATE assessments SET requested=0, version=version+1 WHERE owner=?').run(id)
      }
      audit(req.user, id, disabled ? 'Customer suspended' : 'Customer enabled')
    })
    res.json({ ok: true })
  })

  const decode = row => ({ ...row, requested: Boolean(row.requested), records: JSON.parse(row.records) })
  function getReview(user, id) {
    if (typeof id !== 'string') fail(400, 'Assessment ID required.')
    const row = db.prepare(`SELECT * FROM assessments WHERE id=? AND
      (owner=? OR (?='admin' AND requested=1))`).get(id, user.id, user.role ?? 'customer')
    if (!row) fail(404, 'Assessment unavailable.')
    return decode(row)
  }
  function owned(user, id, version) {
    const review = getReview(user, id)
    if (review.owner !== user.id) fail(403, 'Only the owner can change decisions.')
    if (review.version !== version) fail(409, 'Assessment changed. Refresh and review the latest version.')
    return review
  }
  function saveReview(user, input) {
    return transaction(db, () => {
      const review = owned(user, input.id, input.version)
      const records = normalizeRecords(review, input.records)
      if (!decisionChanges({...review,records},review).length) return review
      if (Object.keys(review.records).length ||
          db.prepare('SELECT 1 FROM review_history WHERE assessment=?').get(review.id)) {
        db.prepare('INSERT INTO review_history(assessment,version,at,records) VALUES(?,?,?,?)')
          .run(review.id,review.version,evidenceTime(review),JSON.stringify(review.records))
        db.prepare(`DELETE FROM review_history WHERE assessment=? AND version NOT IN
          (SELECT version FROM review_history WHERE assessment=? ORDER BY version DESC LIMIT ?)`)
          .run(review.id,review.id,priorLimit)
      }
      invalidate(review.id)
      db.prepare('UPDATE assessments SET records=?, requested=0, version=version+1, modified=? WHERE id=?')
        .run(JSON.stringify(records), Date.now(), review.id)
      audit(user, review.id, 'Evidence updated')
      return getReview(user, review.id)
    })
  }
  app.get('/api/reviews', auth, (req, res) => {
    // Keep the original API for older clients. The dashboard needs private notes
    // for just one assessment, including when a reviewer has a long queue.
    const selected = req.query.selected
    const compact = typeof selected === 'string'
    const rows = db.prepare(`SELECT * FROM assessments WHERE owner=? OR (?='admin' AND requested=1)
      ORDER BY modified DESC, id`).all(req.user.id, req.user.role)
    const reminders = []
    const items = rows.map(row => {
      const review = decode(row)
      const status = compact ? statusFor(review) : null
      const reminder = returnReasons[review.returnReason] || (compact ? status.reminder : reminderFor(review))
      if (reminder) reminders.push({ id: review.id, reminder })
      if (!compact) return review
      const summary = summarize(review)
      const card = {
        id: review.id, owner: review.owner, type: review.type, company: review.company, url: review.url,
        requested: review.requested, returnReason: review.returnReason, version: review.version,
        progress: {
          reviewed: summary.reviewed, total: summary.rows.length, percent: summary.percent,
          supported: summary.count('supported'), action: summary.count('action'), pending: summary.count('pending'),
        },
        grade: status.grade,
        certificate: status.certificate && {
          status: status.certificate.status, grade: status.certificate.grade, expires: status.certificate.expires,
          needsUpdate: status.needsUpdate,
        },
      }
      return review.id === selected ? { ...card, records: review.records } : card
    })
    res.json({ items, reminders, user: req.user })
  })
  app.post('/api/copy-local', auth, (req, res) => {
    const { id, company, url, type, records, authorized } = req.body ?? {}
    if (authorized !== true || typeof id !== 'string' || !id || id.length > 100 ||
        typeof company !== 'string' || company.length > 90 || typeof url !== 'string' ||
        url.length > 4096 || typeof type !== 'string') fail(400, 'Select a local assessment and confirm permission.')
    let item
    try { item = makeReview(company, url, type) } catch (err) { fail(400, err.message) }
    const clean = normalizeRecords(item, records)
    for (const [key, decision] of Object.entries(clean)) {
      const date = Date.parse(records[key].updated)
      if (!Number.isFinite(date) || date > Date.now()) fail(400, 'Check the original evidence dates.')
      decision.updated = new Date(date).toISOString()
    }
    const result = transaction(db, () => {
      const existing = db.prepare('SELECT assessment FROM local_copies WHERE owner=? AND source=?').get(req.user.id, id)
      if (existing) return { id: existing.assessment, copied:false }
      db.prepare('INSERT INTO assessments(id,owner,company,url,type,records,version,modified) VALUES (?,?,?,?,?,?,1,?)')
        .run(item.id, req.user.id, item.company, item.url, item.type, JSON.stringify(clean), Date.now())
      db.prepare('INSERT INTO local_copies VALUES (?,?,?)').run(req.user.id, id, item.id)
      audit(req.user, item.id, 'Local assessment copied')
      return { id:item.id, copied:true }
    })
    res.json({ item:getReview(req.user, result.id), copied:result.copied })
  })
  app.post('/api/reviews', auth, (req, res) => {
    const { company, url, type, authorized } = req.body ?? {}
    if (authorized !== true || typeof company !== 'string' || company.length > 90 ||
        typeof url !== 'string' || url.length > 4096 || typeof type !== 'string') fail(400, 'Check the assessment details and authorization.')
    let item
    try { item = makeReview(company, url, type) } catch (err) { fail(400, err.message) }
    db.prepare(`INSERT INTO assessments(id,owner,company,url,type,records,version,modified) VALUES (?,?,?,?,?,'{}',1,?)`)
      .run(item.id, req.user.id, item.company, item.url, item.type, Date.now())
    audit(req.user, item.id, 'Assessment created')
    res.status(201).json(getReview(req.user, item.id))
  })
  app.get('/api/reviews/:id/history', auth, (req,res)=>{
    const review = getReview(req.user,req.params.id)
    if (review.owner!==req.user.id) fail(403,'Only the owner can view report history.')
    const history = db.prepare('SELECT at,records FROM review_history WHERE assessment=? ORDER BY version DESC')
      .all(review.id).map(row=>({at:row.at,records:JSON.parse(row.records)}))
    res.json({version:review.version,history})
  })
  app.post('/api/reviews/:id/save', auth, (req, res) => {
    res.json(saveReview(req.user, { ...req.body, id: req.params.id }))
  })
  app.post('/api/reviews/:id/request', auth, (req, res) => {
    const { requested, version } = req.body ?? {}
    if (typeof requested !== 'boolean') fail(400, 'Confirm the review request.')
    const result = transaction(db, () => {
      const review = owned(req.user, req.params.id, version)
      if (requested === review.requested) return review
      if (!requested) invalidate(review.id)
      db.prepare('UPDATE assessments SET requested=?,returnReason=NULL,version=version+1,modified=? WHERE id=?')
        .run(Number(requested), Date.now(), review.id)
      audit(req.user, review.id, requested ? 'Review requested' : 'Review withdrawn')
      return getReview(req.user, review.id)
    })
    res.json(result)
  })
  app.post('/api/reviews/:id/return', auth, admin, (req, res) => {
    const { reason, version } = req.body ?? {}
    if (typeof reason !== 'string' || !Object.hasOwn(returnReasons, reason)) fail(400, 'Choose the reason for returning this review.')
    transaction(db, () => {
      const review = getReview(req.user, req.params.id)
      if (review.owner === req.user.id || !review.requested) fail(403, 'Select a shared assessment from another owner.')
      if (version !== review.version || statusFor(review).certificate?.status === 'valid') {
        fail(409, 'The review changed or has an active certificate. Refresh before continuing.')
      }
      db.prepare('UPDATE assessments SET requested=0,returnReason=?,version=version+1,modified=? WHERE id=?')
        .run(reason, Date.now(), review.id)
      audit(req.user, review.id, `Returned: ${returnReasons[reason]}`)
    })
    res.json({ ok: true })
  })
  app.post('/api/reviews/:id/remove', auth, (req, res) => {
    transaction(db, () => {
      const review = owned(req.user, req.params.id, req.body?.version)
      invalidate(review.id)
      db.prepare('DELETE FROM assessments WHERE id=?').run(review.id)
      audit(req.user, review.id, 'Assessment deleted')
    })
    res.json({ ok: true })
  })
  return { auth, getReview, saveReview }
}
