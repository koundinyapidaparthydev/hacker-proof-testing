import { buildWebsite } from './build-website.js'
import { buildDiagrams } from './build-diagrams.js'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const firebase = process.argv.includes('--firebase')
const output = firebase ? 'dist-firebase' : 'dist'

// Vite has already inlined scripts, fonts and styles. Keep a separate copy
// without manifest/icon requests so the portable file works by itself.
const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data:; media-src data:; worker-src 'self'; manifest-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">`
const notices = ['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/inter', 'vite']
  .map(name => `${name}\n${readFileSync(`node_modules/${name}/LICENSE${name === 'vite' ? '.md' : ''}`, 'utf8')}`)
  .join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
// Vite's bundled licenses already include the full Apache 2.0 text.
const firebaseNotice = firebase ? '\n\nFirebase JS SDK (Google LLC) — Apache License 2.0, included above.' : ''
if (firebase && !notices.includes('Version 2.0, January 2004')) throw Error('Missing Apache 2.0 license text.')
const portable = readFileSync(`${output}/index.html`, 'utf8')
  .replace('<head>', `<head>\n    ${policy}`)
  .replace('</body>', () => `<pre hidden id="third-party-notices">${notices}${firebaseNotice}</pre></body>`)
writeFileSync(`${output}/hackerproof.html`, portable)
// Only the installed or hosted page may load its own video and diagram renderer.
const hosted = portable.replace("script-src 'unsafe-inline';", "script-src 'unsafe-inline' 'self';").replace('media-src data:', "media-src 'self' data:")
writeFileSync(`${output}/index.html`, hosted.replace("connect-src 'none'", firebase ? "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://*.workers.dev" : "connect-src 'self'").replace('</head>', `
    <link rel="manifest" href="./manifest.webmanifest">
    <link rel="icon" type="image/svg+xml" href="./favicon.svg">
    <link rel="alternate icon" type="image/png" href="./icon-192.png">
    <link rel="apple-touch-icon" href="./apple-touch-icon.png">
  </head>`))
const assets = ['favicon.svg', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'maskable-512.png']
for (const asset of assets) copyFileSync(asset, `${output}/${asset}`)
await buildWebsite(output, notices+firebaseNotice, firebase)
const files = ['website.html', 'index.html', 'hackerproof.html', ...assets]
// Loaded only on demand, so these are published beside the shell but never precached.
const media = ['how-it-works', 'architecture'].flatMap(name => ['mp4', 'webm', 'jpg', 'vtt'].map(type => `${name}.${type}`))
for (const file of media) if (existsSync(file)) copyFileSync(file, `${output}/${file}`)
await buildDiagrams(output)
const onDemand = [...media, 'diagrams.js']
const worker = readFileSync('sw.js', 'utf8')
const digest = createHash('sha256').update(worker)
for (const file of files) digest.update(file).update(readFileSync(`${output}/${file}`))
writeFileSync(`${output}/sw.js`, `const version = '${digest.digest('hex')}'\nconst files = ${JSON.stringify(files)}\n${worker}`)
if (firebase && readdirSync(output).some(name => !files.includes(name) && !onDemand.includes(name) && name !== 'sw.js')) {
  throw Error('Unexpected content in the Firebase Hosting directory. Do not publish.')
}
