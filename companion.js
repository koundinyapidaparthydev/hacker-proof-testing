#!/usr/bin/env node
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { applyEvidence, maxBytes, template } from './evidence.js'
import { evidenceDays } from './grading.js'
import { checklist, labels, summarize } from './review.js'

const usage = `HackerProof offline documentation companion
  node companion.js
  node companion.js create <hardware|firewall> <new-file.json>
  node companion.js check <file.json>
Use only a private local folder. No device testing or network requests.`
const types = ['hardware', 'firewall']
const yes = answer => answer === 'y' || answer === 'yes'
const skip = answer => ['', 'skip', 'unknown'].includes(answer)

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function localFile(path) {
  return /\.json$/i.test(path) && !/^[\\/]{2}|^[a-z]+:\/\/|[\x00-\x1f]/i.test(path)
}

function readEvidence(path) {
  if (!lstatSync(path).isFile()) throw Error()
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.size > maxBytes) throw Error()
    // Bound the read even if the file grows after the size check.
    const bytes = Buffer.alloc(maxBytes + 1)
    const count = readSync(fd, bytes, 0, bytes.length, 0)
    if (count !== stat.size) throw Error()
    return bytes.toString('utf8', 0, count)
  } finally {
    closeSync(fd)
  }
}

function report(review) {
  const { rows, reviewed, count } = summarize(review)
  const { asOf } = rows.find(row => row.attestation).attestation
  const today = new Date().toISOString().slice(0, 10)
  const age = (Date.parse(today) - Date.parse(asOf)) / 86400000
  const freshness = age <= evidenceDays ? 'fresh' : 'stale'
  console.log(`${review.type} self-report dated ${asOf} UTC: ${freshness} (age in days: ${age}; limit: ${evidenceDays}).`)
  console.log(`${reviewed}/${rows.length} answered (${reviewed === rows.length ? 'complete' : 'incomplete'}): ` +
    `${count('supported')} supported, ${count('action')} need action, ${count('pending')} skipped.`)
}

function check(path) {
  try {
    const text = readEvidence(path)
    const type = JSON.parse(text)?.assetType
    if (!types.includes(type)) throw Error()
    report(applyEvidence({ type, records: {} }, text))
  } catch {
    // Parser and filesystem diagnostics can include file contents or paths.
    fail(`Cannot check evidence. Use a local, regular hardware or firewall evidence JSON file up to ${maxBytes} bytes.`)
  }
}

async function create(type, path) {
  const input = createInterface({ input: process.stdin, terminal: false, crlfDelay: Infinity })
  const lines = input[Symbol.asyncIterator]()
  async function ask(prompt) {
    process.stdout.write(prompt + ' ')
    const { value, done } = await lines.next()
    if (done) throw Error()
    return value.trim().toLowerCase()
  }
  try {
    console.log('Offline documentation only. Do not enter names, addresses, IDs, secrets, logs or configuration.')
    while (!types.includes(type)) type = await ask('Choose hardware or firewall:')
    if (!path) {
      path = `${type}-evidence.json`
      console.log(`Default output: ${path}`)
    }
    if (!yes(await ask('Record answers from authorized, redacted documentation? [y/N]'))) {
      return console.log('Nothing saved.')
    }

    const review = { type, records: {} }
    const data = JSON.parse(template(review))
    console.log('Yes = supported, no = needs action. Press Enter or type skip if unknown.')
    for (const { id, question, evidence } of checklist(review)) {
      console.log(`\n${question}\nReview: ${evidence}`)
      let answer = await ask('[y/n/skip]')
      while (!yes(answer) && !skip(answer) && !['n', 'no'].includes(answer)) {
        answer = await ask('Use y, n or skip:')
      }
      if (skip(answer)) delete data.controls[id]
      else data.controls[id] = yes(answer)
    }
    if (!Object.keys(data.controls).length) return console.log('No answers. Nothing saved.')

    let text, preview
    while (!preview) {
      data.asOf = await ask('Source date (YYYY-MM-DD, UTC):')
      text = JSON.stringify(data, null, 2) + '\n'
      try {
        preview = applyEvidence(review, text)
      } catch {
        console.log('Use a real source date, no later than today in UTC.')
      }
    }
    for (const { id, title } of checklist(review)) {
      if (preview.records[id]) console.log(`${title}: ${labels[preview.records[id].status]}`)
    }
    report(preview)
    if (!yes(await ask('Save these decisions to a new JSON file? [y/N]'))) return console.log('Nothing saved.')
    try {
      writeFileSync(path, text, { flag: 'wx', mode: 0o600 })
      console.log('Saved. Use Import evidence in the matching assessment.')
    } catch (error) {
      fail(error.code === 'EEXIST' ? 'File already exists. Nothing overwritten.' : 'Cannot save evidence. Choose a new file in a writable local folder.')
    }
  } finally {
    input.close()
  }
}

const args = process.argv.slice(2)
if (!args.length || (args.length === 3 && args[0] === 'create' && types.includes(args[1]) && localFile(args[2]))) {
  await create(args[1], args[2]).catch(() => fail('Input ended. Nothing saved.'))
} else if (args.length === 2 && args[0] === 'check' && localFile(args[1])) {
  check(args[1])
} else if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
  console.log(usage)
} else {
  fail(usage)
}
