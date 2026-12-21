import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// A separate document keeps the workspace's existing same-origin policy intact.
export async function buildWebsite(output, notices, firebase) {
  await build({mode:firebase?'firebase':'production',build:{ outDir: output, emptyOutDir:false, rolldownOptions:{input:'website.html'} }})
  const path = output+'/website.html'
  const html = readFileSync(path,'utf8')
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  if (scripts.length!==1 || !scripts[0][1]) throw Error('Expected a self-contained website check')
  const hash = createHash('sha256').update(scripts[0][1]).digest('base64')
  const policy = "default-src 'none'; script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; font-src data:; connect-src 'self' https:; base-uri 'none'; form-action 'none'"
  writeFileSync(path,html.replace('<head>','<head>'+(firebase?'':'<meta name="hp-account-server" content="same-origin">')+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace('</body>',()=>'<pre hidden>'+notices+'</pre></body>'))
}
