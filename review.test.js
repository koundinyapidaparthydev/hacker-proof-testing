import assert from 'node:assert/strict'
import test from 'node:test'
import { controls, makeReview, sample, summarize, updateRecord, websiteOrigin } from './review.js'

test('accepts website origins only and never needs to contact them', () => {
  assert.equal(websiteOrigin(' Example.COM '), 'https://example.com')
  assert.equal(websiteOrigin('http://shop.example:8080/'), 'http://shop.example:8080')
  for (const invalid of ['', 'not a website', 'ftp://shop.example', 'https://shop.example/account',
    'shop.example?example=test', 'shop.example#test', 'https://name@shop.example']) {
    assert.throws(() => websiteOrigin(invalid))
  }
  assert.throws(() => makeReview('  ', 'shop.example'))
})

test('new reviews start with no decisions, including repeat engagements', () => {
  const first = makeReview('Sample', 'shop.example')
  const second = makeReview('Sample', 'shop.example')
  assert.notEqual(first.id, second.id)
  assert.equal(summarize(first).count('pending'), controls.length)
  assert.equal(summarize(first).percent, 0)
  assert.deepEqual(summarize(first).actions, [])
})

test('only documented decisions count as reviewed', () => {
  for (const status of ['action', 'supported']) {
    assert.throws(() => updateRecord(sample, 'backup', status, '  '))
  }
  assert.throws(() => updateRecord(sample, 'backup', 'pass', 'note'))
  assert.throws(() => updateRecord(sample, 'unknown', 'supported', 'note'))
  const draft = updateRecord(sample, 'backup', 'pending', 'Awaiting documentation')
  assert.equal(summarize(draft).percent, 75)
  const decided = updateRecord(draft, 'backup', 'action', ' No recent restore record. ')
  assert.equal(summarize(decided).reviewed, 10)
  assert.equal(summarize(decided).count('supported'), 6)
  assert.equal(decided.records.backup.note, 'No recent restore record.')
  assert.equal(sample.records.backup.status, 'pending')
})

test('action plan is priority ordered and reflects resolved or reopened decisions', () => {
  let review = updateRecord(sample, 'owner', 'action', 'Needs an owner')
  review = updateRecord(review, 'offboarding', 'action', 'Needs records')
  assert.deepEqual(summarize(review).actions.map(row => row.priority),
    ['High', 'High', 'Medium', 'Medium', 'Standard'])
  review = updateRecord(review, 'access', 'supported', 'Review completed')
  assert.equal(summarize(review).actions.length, 4)
  review = updateRecord(review, 'owner', 'pending', '')
  assert.equal(summarize(review).actions.length, 3)
  assert.equal(summarize(review).reviewed, 10)
})

test('a fully reviewed assessment can still need action on every control', () => {
  const result = summarize(controls.reduce((review, row) =>
    updateRecord(review, row.id, 'action', 'Policy update needed'), makeReview('Example', 'shop.example')))
  assert.equal(result.percent, 100)
  assert.equal(result.actions.length, controls.length)
  assert.equal(result.count('supported'), 0)
})
