import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { maxBytes, previewEvidence } from './evidence.js'
import { evidenceDays } from './grading.js'
import { checklist } from './review.js'

const dateAgo = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'hp-companion-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const file = name => join(cwd, name)
  function run(args = [], lines = []) {
    const result = spawnSync(process.execPath, [join(import.meta.dirname, 'companion.js'), ...args], {
      cwd, input: lines.join('\n') + '\n', encoding: 'utf8', timeout: 5000,
    })
    assert.ifError(result.error)
    assert.equal(result.signal, null)
    return { code: result.status, output: result.stdout + result.stderr }
  }
  return { file, run }
}

test('interactive hardware review uses real prompts and exports only confirmed decisions', t => {
  const { file, run } = fixture(t)
  const review = { type: 'hardware', records: {} }
  const controls = checklist(review)
  const answers = controls.map((_, i) => ['yes', 'N', 'unknown', 'skip'][i] ?? '')
  const asOf = dateAgo(1)
  const { code, output } = run([], [
    'hardware', 'y', 'private-input', ...answers, '2025-02-29', dateAgo(-2), asOf, 'yes',
  ])
  assert.equal(code, 0, output)
  for (const control of controls) {
    assert.ok(output.includes(control.question))
    assert.ok(output.includes(control.evidence))
  }
  assert.doesNotMatch(output, /private-input/)
  assert.match(output, /2\/8 answered \(incomplete\): 1 supported, 1 need action, 6 skipped/)
  const path = file('hardware-evidence.json')
  const text = readFileSync(path, 'utf8')
  assert.deepEqual(JSON.parse(text), { version: 1, assetType: 'hardware', asOf, controls: { custody: true, firmware: false } })
  assert.deepEqual(previewEvidence(review, text).map(row => row.status), ['supported', 'action'])
  if (process.platform !== 'win32') assert.equal(statSync(path).mode & 0o077, 0)
  const checked = run(['check', 'hardware-evidence.json'])
  assert.equal(checked.code, 0, checked.output)
  assert.match(checked.output, /fresh.*\n2\/8 answered \(incomplete\)/)
  assert.doesNotMatch(checked.output, /custody|firmware|hardware-evidence\.json/i)
})

test('firewall check distinguishes completeness from freshness at the UTC cutoff', t => {
  const { file, run } = fixture(t)
  const controls = checklist({ type: 'firewall' })
  for (const age of [evidenceDays, evidenceDays + 1]) {
    const name = `sample-${age}.json`
    const created = run(['create', 'firewall', name], ['yes', ...controls.map(() => 'no'), dateAgo(age), 'y'])
    assert.equal(created.code, 0, created.output)
    const before = readFileSync(file(name), 'utf8')
    const checked = run(['check', name])
    assert.equal(checked.code, 0, checked.output)
    assert.match(checked.output, age === evidenceDays ? /fresh/ : /stale/)
    assert.match(checked.output, /8\/8 answered \(complete\): 0 supported, 8 need action/)
    assert.equal(readFileSync(file(name), 'utf8'), before)
  }
})

test('opt-out, skipped questions, negative confirmation and interrupted input never write', t => {
  const { file, run } = fixture(t)
  const args = ['create', 'hardware', 'out.json']
  const answers = checklist({ type: 'hardware' }).map(() => '')
  assert.equal(run(args, ['']).code, 0)
  assert.equal(run(args, ['y', ...answers]).code, 0)
  answers[0] = 'y'
  const pending = ['y', ...answers, dateAgo(0)]
  assert.equal(run(args, [...pending, 'no']).code, 0)
  assert.equal(run(args, pending).code, 1)
  assert.equal(existsSync(file('out.json')), false)
})

test('confirmed save refuses an existing file without disclosing its name or contents', t => {
  const { file, run } = fixture(t)
  const name = 'private-name.json'
  writeFileSync(file(name), 'private-value')
  const { code, output } = run(['create', 'firewall', name],
    ['y', ...checklist({ type: 'firewall' }).map(() => 'y'), dateAgo(0), 'y'])
  assert.equal(code, 1)
  assert.match(output, /already exists/)
  assert.doesNotMatch(output, /private-/)
  assert.equal(readFileSync(file(name), 'utf8'), 'private-value')
})

test('check rejects malformed, oversized, unsupported or missing files with redacted errors', t => {
  const { file, run } = fixture(t)
  const name = 'private-file.json'
  const data = { version: 1, assetType: 'hardware', asOf: dateAgo(0), controls: { custody: true } }
  for (const text of [
    null, 'private-value', JSON.stringify(data).padEnd(maxBytes + 1),
    JSON.stringify({ ...data, assetType: 'website', controls: { mfa: true } }),
    JSON.stringify({ ...data, controls: { custody: 'private-value' } }),
    JSON.stringify({ ...data, controls: { policy: true } }),
    JSON.stringify({ ...data, asOf: dateAgo(-2) }),
    JSON.stringify(data).replace('"custody":true', '"custody":true,"custody":false'),
  ]) {
    if (text !== null) writeFileSync(file(name), text)
    const { code, output } = run(['check', name])
    assert.equal(code, 1)
    assert.match(output, /Cannot check evidence/)
    assert.doesNotMatch(output, /private-|custody|SyntaxError|ENOENT/)
  }
})
