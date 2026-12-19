import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const chapters = [...read('README.md').matchAll(/\]\((incident-library\/[\w-]+\.md)\)/g)].map(match => match[1])

test('the README links each service once', () => {
  assert.equal(chapters.length, 8)
  assert.equal(new Set(chapters).size, chapters.length)
})

for (const file of chapters) {
  test(`${file}: sequential, sourced lessons with separate defensive reviews`, () => {
    const entries = read(file).split(/^### /m).slice(1)
    assert.ok(entries.length >= 40, `${entries.length} entries`)
    const sources = new Set()
    const titles = new Set()
    for (const [index, entry] of entries.entries()) {
      const heading = entry.split('\n')[0]
      const number = String(index + 1).padStart(2, '0')
      assert.ok(heading.startsWith(`${number}. `), heading)
      const title = heading.slice(number.length + 2).trim().toLowerCase()
      assert.ok(title && !titles.has(title), heading)
      titles.add(title)
      assert.match(entry, /\*\*Observed:\*\*\s+\S[^]*\*\*Lesson:\*\*\s+\S[^]*\*\*Review:\*\*\s+\S/, heading)
      const links = [...entry.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)]
      assert.ok(links.length, `Missing citation: ${heading}`)
      for (const [, , url] of links) {
        const source = new URL(url)
        assert.notEqual(source.pathname, '/', `Use a specific report: ${heading}`)
        sources.add(`${source.host}${source.pathname}`)
      }
    }
    assert.ok(sources.size >= 10, `${sources.size} distinct report links`)
  })
}
