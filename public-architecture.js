// Builds the public text of the architecture page. ARCHITECTURE.md stays the source; sections and
// names meant only for maintainers are removed here, so they never reach the published bundle.
import { readFileSync } from 'node:fs'

const hidden = /^(Deployment ownership)$/i
const rewrites = [
  [/Cloudflare Worker<br\/>kp-live-demo/g, 'Cloudflare Worker<br/>review API'],
  [/`\.\.\/live-demo-service\/worker\.mjs` exposes/g, 'A Cloudflare Worker exposes'],
  [/sessions, quota, short-lived proofs/g, 'sessions and quota'],
  [/short-lived session quota events, reservations, owner test allowances, reset records, and temporary host-verification proofs/g, 'short-lived session allowances and reservations'],
  [/the configured `\/review` endpoint with a server-only shared secret/g, 'the review service using a server-only credential'],
]

export function publicMarkdown(source) {
  let skip = false
  const kept = source.split('\n').filter(line => {
    const heading = line.match(/^##\s+(.*)$/)
    if (heading) skip = hidden.test(heading[1].trim())
    return !skip
  }).join('\n')
  const text = rewrites.reduce((all, [from, to]) => all.replace(from, to), kept)
  const leak = text.match(/kp-live-demo|workers\.dev|run\.app|live-demo-service|work\/|shared secret|REVIEW_MODEL/i)
  if (leak) throw Error(`The public architecture page would include an internal detail: ${leak[0]}`)
  return text
}

export function publicArchitecture() {
  const id = 'virtual:architecture'
  const files = ['HLD.md', 'LLD.md', 'ARCHITECTURE.md', 'architecture-design.md']
  return {
    name: 'public-architecture',
    resolveId: source => source === id ? '\0' + id : null,
    load(resolved) {
      if (resolved !== '\0' + id) return null
      const text = files.map(file => {
        const path = new URL(file, import.meta.url)
        this.addWatchFile(path.pathname)
        return publicMarkdown(readFileSync(path, 'utf8'))
      })
      return `export default ${JSON.stringify(text.map(part => part.replace(/^# .*\n/, '')).join('\n\n'))}`
    },
  }
}
