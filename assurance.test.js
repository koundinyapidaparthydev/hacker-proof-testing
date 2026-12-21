import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assets, listingLabel, websiteLabel } from './assets.js'
import { assetType, checklist, makeReview, sample, summarize, updateRecord } from './review.js'
import { applyEvidence, previewEvidence, template } from './evidence.js'

const scope = {
  website: 'example.org', mobile: 'https://apps.apple.com/us/app/example/id123456789',
  hardware: 'Fleet A', firewall: 'Office perimeter',
}
const read = file => readFileSync(new URL(file, import.meta.url))

test('Spark uses its registered app, a static build and separate private database rules', async () => {
  const { registeredApp } = await import('./firebase-web.js')
  const options={projectId:'hacker-proof-7ba1a',appId:'1:273420502978:web:ae7002d5485eb2613af85b',
    apiKey:'test-only',measurementId:'ignored',authDomain:'hacker-proof-7ba1a.firebaseapp.com'}
  assert.throws(()=>registeredApp({...options,projectId:'wrong-project'}))
  const firebaseApp=registeredApp(options)
  const { projects } = JSON.parse(read('.firebaserc'))
  const config = JSON.parse(read('firebase.json'))
  assert.equal(projects.default, 'hacker-proof-7ba1a')
  assert.equal(firebaseApp.options.projectId, projects.default)
  assert.equal(firebaseApp.options.appId, '1:273420502978:web:ae7002d5485eb2613af85b')
  assert.equal(firebaseApp.automaticDataCollectionEnabled, false)
  assert.equal(firebaseApp.options.measurementId, undefined)
  assert.deepEqual(Object.keys(config), ['hosting','firestore'])
  assert.equal(config.firestore.rules,'firestore.rules')
  assert.equal(config.hosting.public, 'dist-firebase')
  assert.equal(config.hosting.rewrites, undefined)
})

test('real pasted links retain only website origin or store and app ID', () => {
  assert.equal(websiteLabel(' Example.org/shop?source=https://example.net/#section '), 'https://example.org')
  assert.equal(websiteLabel('HTTP://Example.org:8080/catalog/item'), 'http://example.org:8080')
  assert.equal(websiteLabel('https://bücher.example/'), 'https://xn--bcher-kva.example')
  const apple = 'https://apps.apple.com/app/id123456789'
  for (const url of [apple, scope.mobile, ' https://apps.apple.com/jp/app/読書/id123456789?l=en&mt=8#share ']) {
    assert.equal(listingLabel(url), apple)
  }
  const play = 'https://play.google.com/store/apps/details'
  assert.equal(listingLabel(`${play}?hl=en&id=com.Example_app.prod1&referrer=share#fragment`),
    `${play}?id=com.Example_app.prod1`)
})

test('invalid links, store lookalikes and ambiguous identifiers are not accepted', () => {
  for (const invalid of ['https://person@example.org/path', 'file:///example.org', 'https://bad..example',
    'https://.example.org', 'javascript:alert(1)', 'https://example.org\\@example.net', 'foo_bar.test']) {
    assert.throws(() => websiteLabel(invalid), invalid)
  }
  for (const invalid of ['http://apps.apple.com/app/id1', 'https://apps.apple.com.test/app/id1',
    'https://apps.apple.com:444/app/id1', 'https://apps.apple.com/app/id0', 'https://apps.apple.com/app/id1/other',
    'https://apps.apple.com/other/../app/id1', 'https://name@apps.apple.com/app/id1',
    'https://apps.apple.com/app/id1x', 'https://apps.apple.com/app/name',
    'https://play.google.com/store/apps/details?id=single', 'https://play.google.com/store/apps/details?id=a..b',
    'https://play.google.com/store/apps/details?id=a.b&id=c.d', 'https://play.google.com/store/apps/details?id=abc.1',
    'https://play.google.com/store/apps/details?id=abc.def%26x', 'https://play.google.com/store/apps?id=a.b',
    'https://example.org/?next=https://apps.apple.com/app/id1']) {
    assert.throws(() => listingLabel(invalid), invalid)
  }
  assert.throws(() => makeReview('Company', 'https://example.org', 'hardware'))
  assert.throws(() => makeReview('Company', '192.0.2.1', 'firewall'))
  assert.throws(() => makeReview('Company', 'Device', 'unknown'))
})

test('workspace v1 keeps website decisions, notes and legacy scope', () => {
  assert.equal(assetType(sample), 'website')
  assert.equal(summarize(sample).reviewed, 9)
  const imported = applyEvidence(sample, JSON.stringify({
    version: 1, assetType: 'website', asOf: '2024-02-29', controls: { mfa: false, backup: true },
  }))
  assert.deepEqual(imported.records.mfa, sample.records.mfa)
  assert.equal(imported.records.backup.status, 'supported')
  assert.equal(sample.records.backup.status, 'pending')
})

for (const type of Object.keys(assets)) {
  test(`${type}: unique questions, reviewed counts, confirmed evidence and manual provenance`, () => {
    const review = makeReview('Example', scope[type], type)
    const rows = checklist(review)
    const ids = rows.map(row => row.id)
    assert.equal(new Set(ids).size, type === 'website' ? 12 : 8)
    assert.ok(rows.every(row => row.title && row.question && row.action && row.evidence && row.category))
    assert.deepEqual(Object.keys(JSON.parse(template(review)).controls), ids)
    assert.throws(() => previewEvidence(review, template(review))) // null is not evidence
    assert.throws(() => updateRecord(review, type === 'website' ? 'policy' : 'mfa', 'action', 'Wrong type'))
    const text = read(`examples/${type}.json`).toString()
    const preview = previewEvidence(review, text)
    assert.equal(preview.length, 5)
    assert.equal(summarize(review).reviewed, 0)
    const imported = applyEvidence(review, text)
    const summary = summarize(imported)
    assert.equal(summary.reviewed, 5)
    assert.equal(summary.actions.length, 2)
    assert.equal(summary.count('supported'), 3)
    assert.equal(summary.count('pending'), rows.length - 5)
    assert.equal(summary.percent, Math.round(500 / rows.length))
    assert.equal(summary.rows[0].attestation.value, true)
    assert.equal(summary.rows[1].attestation.asOf, '2026-01-15')
    assert.ok(Date.parse(summary.rows[1].updated))
    assert.ok(previewEvidence(imported, text).every(row => row.skip))
    const edited = updateRecord(imported, ids[0], 'pending', 'Waiting for next review')
    assert.equal(edited.records[ids[0]].attestation, undefined)
    assert.deepEqual(applyEvidence(edited, text), edited)
  })
}

test('malformed evidence never applies even a partial result', () => {
  const review = makeReview('Example', scope.firewall, 'firewall')
  const valid = { version: 1, assetType: 'firewall', asOf: '2024-02-29', controls: { policy: true } }
  const json = JSON.stringify(valid)
  for (const invalid of ['null', '[]', 'false', '{}', '{', json.padEnd(4097),
    json.replace('"version"', '"version":1,"version"'),
    json.replace('"policy"', '"policy":false,"policy"'),
    json.replace('"policy"', '"\\u0070olicy"'),
    ...[{ version: 2 }, { assetType: 'hardware' }, { asOf: '2025-02-29' }, { asOf: '9999-12-31' },
      { asOf: '2025-05-01T00:00:00Z' }, { notes: 'no extra fields' }, { controls: {} }, { controls: null },
      { controls: [] }, { controls: { policy: 'false' } }, { controls: { policy: 1 } },
      { controls: { policy: true, changes: {} } }, { controls: { policy: true, mfa: true } },
      { controls: { constructor: true } }].map(item => JSON.stringify({ ...valid, ...item }))]) {
    assert.throws(() => applyEvidence(review, invalid))
    assert.deepEqual(review.records, {})
  }
})

test('install manifest has full-size PNGs, a maskable icon and an Apple icon', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.start_url, './')
  assert.equal(manifest.scope, './')
  assert.equal(manifest.display, 'standalone')
  assert.deepEqual(manifest.icons.map(icon => `${icon.sizes}:${icon.purpose}`),
    ['192x192:any', '512x512:any', '512x512:maskable'])
  for (const icon of [...manifest.icons, { src: 'apple-touch-icon.png', sizes: '180x180' }]) {
    const png = read(icon.src)
    assert.equal(png.slice(1, 4).toString(), 'PNG')
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes)
  }
})
