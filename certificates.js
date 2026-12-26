import { createHash, randomUUID } from 'node:crypto'
import QRCode from 'qrcode'
import { grade, authorityMethods, sourceMethods } from './grading.js'
import { assetType, checklist } from './review.js'

// Consent changes increment the review version but are not a reassessment.
export function evidenceDigest(review) {
  const decisions = checklist(review).map(({ id }) => {
    const entry = review.records[id]
    return [id, entry?.status, entry?.note, entry?.attestation?.asOf]
  })
  return createHash('sha256').update(JSON.stringify(decisions)).digest('hex')
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function expiresAt(letter, issued) {
  if (letter === 'C') return issued + 30 * 86400000
  if (letter !== 'A' && letter !== 'B') fail(400, 'This grade is not eligible for a certificate.')
  // Move from day 1 to avoid carrying the 29th–31st into the following month.
  const end = new Date(issued)
  const day = end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth() + (letter === 'A' ? 6 : 3), 1)
  const last = new Date(end)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  end.setUTCDate(Math.min(day, last.getUTCDate()))
  return end.getTime()
}

const reminders = {
  expired: 'Certificate expired. Reassess the controls and update the evidence.',
  changed: 'Assessment changed. Reassess the affected controls before a new review.',
  material: 'Material change reported. Reassess the affected controls and update the evidence.',
  revoked: 'Certificate revoked. Reassess the controls and update the evidence.',
}

export function installCertificates({ app, db, auth, origin, getReview }) {
  const base = '/api/certificates'
  const path = `${base}/review/:id`
  const site = new URL(origin)
  if (!['http:', 'https:'].includes(site.protocol)) throw Error('Invalid certificate origin.')
  const link = id => `${site.origin}/?verify=${id}`

  db.exec(`
    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      review_id TEXT NOT NULL,
      owner TEXT NOT NULL,
      version INTEGER NOT NULL,
      reviewer TEXT NOT NULL,
      company TEXT NOT NULL,
      type TEXT NOT NULL,
      scope TEXT,
      evidence_digest TEXT,
      grade TEXT NOT NULL CHECK (grade IN ('A', 'B', 'C')),
      issued INTEGER NOT NULL,
      expires INTEGER NOT NULL,
      ended TEXT,
      UNIQUE (review_id, owner, version)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS certificates_active
      ON certificates(review_id) WHERE ended IS NULL;
    CREATE TABLE IF NOT EXISTS certificate_checks (
      certificate TEXT PRIMARY KEY REFERENCES certificates(id),
      authority TEXT NOT NULL, source TEXT NOT NULL, case_id TEXT NOT NULL
    ) STRICT;
  `)
  if (!db.prepare('PRAGMA table_info(certificates)').all().some(column => column.name === 'scope')) {
    db.exec('ALTER TABLE certificates ADD COLUMN scope TEXT')
  }
  if (!db.prepare('PRAGMA table_info(certificates)').all().some(column => column.name === 'evidence_digest')) {
    db.exec('ALTER TABLE certificates ADD COLUMN evidence_digest TEXT')
  }

  const latest = db.prepare(`SELECT * FROM certificates WHERE review_id = ? AND owner = ?
    ORDER BY version DESC LIMIT 1`)
  const byId = db.prepare('SELECT * FROM certificates WHERE id = ?')
  const expire = db.prepare(`UPDATE certificates SET ended = 'expired'
    WHERE ended IS NULL AND expires <= ?`)
  const invalidateReview = db.prepare(`UPDATE certificates
    SET ended = CASE WHEN expires <= ? THEN 'expired' ELSE 'changed' END
    WHERE review_id = ? AND ended IS NULL`)
  function sweep() { expire.run(Date.now()) }
  function invalidate(id) { invalidateReview.run(Date.now(), id) }

  function assessment(req) {
    const review = getReview(req.user, req.params.id)
    if (review.owner !== req.user.id && req.user.role !== 'admin') fail(403, 'Access denied.')
    return review
  }

  // Expiration is effective even if the scheduled sweep has not yet run.
  function ending(row) {
    return row.ended ?? (row.expires <= Date.now() ? 'expired' : null)
  }

  // Explicit allowlist: never serialize a review or the internal certificate row.
  function summary(row) {
    const { id, company, type, scope, grade, issued, expires } = row
    const end = ending(row)
    const status = !end ? 'valid' : end === 'expired' ? 'expired' : 'revoked'
    return { id, company, type, scope, grade, issued, expires, status, url: link(id) }
  }

  app.use(base, (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  app.get(`${base}/verify/:id`, async (req, res) => {
    const { id } = req.params
    if (!byId.get(id)) fail(404, 'Certificate not found.')
    const qr = await QRCode.toDataURL(link(id), { width: 320, margin: 4 })
    // Re-read in case it was revoked during PNG encoding.
    res.json({ ...summary(byId.get(id)), qr })
  })

  function reminderFor(review, row = latest.get(review.id, review.owner)) {
    if (!row) return null
    return reminders[ending(row)] ??
      (row.expires - Date.now() <= 7 * 86400000 ? 'Expires within a week. Schedule a reassessment.' : null)
  }
  function statusFor(review) {
    const row = latest.get(review.id, review.owner)
    return {
      version: review.version, grade: grade(review),
      certificate: row ? summary(row) : null, reminder: row ? reminderFor(review, row) : null,
      needsUpdate: Boolean(row && ending(row) &&
        (row.version === review.version || row.evidence_digest === evidenceDigest(review))),
    }
  }
  app.get(path, auth, (req, res) => res.json(statusFor(assessment(req))))

  app.post(`${path}/issue`, auth, (req, res) => {
    if (req.user.role !== 'admin') fail(403, 'An administrator must review the assessment.')
    if (req.body?.signOff !== true) fail(400, 'Reviewer sign-off is required.')
    // Keep consent, version, evidence and the insert in the same SQLite snapshot.
    db.exec('BEGIN IMMEDIATE')
    let row
    try {
      const review = assessment(req)
      if (review.owner === req.user.id) fail(403, 'You cannot certify your own assessment.')
      if (review.requested !== true) fail(403, 'The owner must request review first.')
      if (req.body.version !== review.version) fail(409, 'Assessment changed. Reload before signing.')
      const { authority, source, caseId } = req.body
      if (typeof authority !== 'string' || !Object.hasOwn(authorityMethods, authority) ||
          typeof source !== 'string' || !Object.hasOwn(sourceMethods, source) ||
          typeof caseId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,39}$/.test(caseId)) {
        fail(400, 'Record the authorization check, source check and a redacted case ID before signing.')
      }
      const previous = latest.get(review.id, review.owner)
      const digest = evidenceDigest(review)
      if (previous && (!ending(previous) || previous.version >= review.version || previous.evidence_digest === digest)) {
        fail(409, 'This version has already been certified. Reassess and update it first.')
      }
      const issued = Date.now()
      const letter = grade(review, issued)
      const expires = expiresAt(letter, issued)
      const id = randomUUID()
      invalidate(review.id)
      const type = assetType(review)
      const scope = ['website', 'mobile'].includes(type) ? review.url : null
      db.prepare(`INSERT INTO certificates
        (id, review_id, owner, version, reviewer, company, type, scope, grade, issued, expires, evidence_digest)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        id, review.id, review.owner, review.version, req.user.id, review.company,
        type, scope, letter, issued, expires, digest)
      db.prepare('INSERT INTO certificate_checks(certificate, authority, source, case_id) VALUES (?,?,?,?)')
        .run(id, authority, source, caseId)
      row = byId.get(id)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    res.status(201).json(summary(row))
  })

  for (const [action, reason] of [['revoke', 'revoked'], ['change', 'material']]) {
    app.post(`${path}/${action}`, auth, (req, res) => {
      const review = assessment(req)
      if (typeof req.body?.id !== 'string') fail(400, 'Specify the certificate to withdraw.')
      const result = db.prepare(`UPDATE certificates SET ended = ?
        WHERE id = ? AND review_id = ? AND owner = ? AND ended IS NULL AND expires > ?`)
        .run(reason, req.body.id, review.id, review.owner, Date.now())
      if (!result.changes) fail(409, 'No matching active certificate. Reload the assessment.')
      res.json({ status: 'revoked' })
    })
  }

  return { invalidate, sweep, statusFor, reminderFor }
}
