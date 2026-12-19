import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'

const [, , target, port] = process.argv
const host = '127.0.0.1'
const origin = `http://${host}:${port}`

if (target === 'node') {
  // Use the real API without the CLI's persistent database, scheduler or operator settings.
  process.env.HP_DATA_DIR = join(tmpdir(), `hp-e2e-${randomUUID()}`)
  delete process.env.OLLAMA_MODEL
  delete process.env.STRIPE_SECRET_KEY
  delete process.env.STRIPE_WEBHOOK_SECRET
  const { createServer } = await import('../server.js')
  const { app } = createServer({ db: new DatabaseSync(':memory:'), origin })
  app.listen(Number(port), host)
} else if (target === 'firebase') {
  express().use(express.static('dist-firebase')).listen(Number(port), host)
} else {
  throw Error(`Unknown test target: ${target}`)
}
