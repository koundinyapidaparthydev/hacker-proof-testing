import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'

const address = 'https://kp-mcp.live-demo-service.workers.dev/hackerproof/mcp'
const command = `claude mcp add --transport http hackerproof ${address}`
const works = [
  ['Check security headers', 'Shows which of five common protective headers your page sends.'],
  ['Flag code to look at', 'Points out patterns in the page code and addresses that deserve a closer look.'],
  ['Look over forms', 'Counts forms, including password, file upload and off-site ones.'],
  ['Read the page', 'Collects headings, links, visible text and images with no description.'],
  ['Take screenshots', 'Captures up to three views of the page.'],
  ['Guide the report', 'Gives your AI a report outline with plain wording rules and OWASP Top 10 labels.'],
  ['Count reviews left', 'Tells you how many of today’s shared reviews remain.'],
]
const prompts = [
  'I own https://example.com. Review it with HackerProof and write a short report for a non-technical owner.',
  'Which security headers does my page send, and which should I add first? I have permission to review it.',
  'How many HackerProof reviews are left today?',
]

function CopyField({ value, label }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Copied')
    } catch { setStatus('Could not copy. Select the text and copy it.') }
  }
  return <div className="copy-field">
    <code>{value}</code>
    <button onClick={copy} aria-label={`Copy ${label}`}>{status === 'Copied' ? <Check/> : <Copy/>} Copy</button>
    <span role="status">{status}</span>
  </div>
}

export function ConnectAi() {
  return <section className="essay connect-ai">
    <h1>Review a page from your own AI</h1>
    <p>HackerProof opens one public page in a read-only cloud browser and returns the evidence. Your AI writes the report. No account is needed.</p>
    <h2>What it can do</h2>
    <ul>{works.map(([name, detail]) => <li key={name}><strong>{name}.</strong> {detail}</li>)}</ul>
    <h2>Connector address</h2>
    <CopyField value={address} label="connector address"/>
    <h2>Claude</h2>
    <ol>
      <li>Open Settings, then Connectors.</li>
      <li>Choose Add custom connector and paste the address.</li>
      <li>Select Connect. There is nothing to sign in to.</li>
    </ol>
    <h2>Claude Code</h2>
    <CopyField value={command} label="Claude Code command"/>
    <h2>Try asking</h2>
    <ul>{prompts.map(prompt => <li key={prompt}>{prompt}</li>)}</ul>
    <h2>Before you start</h2>
    <ul>
      <li>Review only pages you own or have permission to review.</li>
      <li>Page text and up to three screenshots go to your AI app. HackerProof does not save them.</li>
      <li>Everyone shares 10 reviews a day. When they run out, the connector says when the next one opens.</li>
      <li>This is not a penetration test. A missing header or code signal is something to check, not a confirmed flaw.</li>
    </ul>
  </section>
}
