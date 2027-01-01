import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import source from 'virtual:architecture'
import { Brand } from './ui'
import { Reveal } from './motion-kit'
import './public.css'
import './architecture.css'

// A small renderer for the headings, paragraphs, lists, tables and mermaid fences these files use.
function parse(markdown) {
  const sections = []
  const lines = markdown.split('\n')
  let section = { title: '', blocks: [] }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('## ')) { sections.push(section); section = { title: line.slice(3).trim(), blocks: [] } }
    else if (line.startsWith('# ') || !line.trim()) continue
    else if (line.startsWith('```')) {
      const language = line.slice(3).trim()
      const code = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      section.blocks.push({ type: language === 'mermaid' ? 'diagram' : 'code', text: code.join('\n') })
    } else if (line.startsWith('- ')) {
      const last = section.blocks.at(-1)
      if (last?.type === 'list') last.items.push(line.slice(2))
      else section.blocks.push({ type: 'list', items: [line.slice(2)] })
    } else if (line.startsWith('|')) {
      const cells = line.split('|').slice(1, -1).map(cell => cell.trim())
      if (cells.every(cell => /^:?-+:?$/.test(cell))) continue
      const last = section.blocks.at(-1)
      if (last?.type === 'table') last.rows.push(cells)
      else section.blocks.push({ type: 'table', rows: [cells] })
    } else section.blocks.push({ type: 'text', text: line })
  }
  sections.push(section)
  return sections.filter(item => item.title)
}

function Inline({ text }) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) =>
    part.startsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong>
    : part.startsWith('`') ? <code key={index}>{part.slice(1, -1)}</code>
    : part)
}

let renderer
function loadRenderer() {
  return renderer ??= (import.meta.env.DEV
    ? import('mermaid').then(module => module.default)
    : new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = './diagrams.js'
      script.onload = () => window.hpMermaid ? resolve(window.hpMermaid) : reject(Error('Renderer missing'))
      script.onerror = () => { script.remove(); reject(Error('Renderer unavailable')) }
      document.head.append(script)
    })
  ).then(mermaid => {
    mermaid.initialize({
      startOnLoad: false, securityLevel: 'strict', theme: 'base',
      fontFamily: '"Inter Variable", system-ui, sans-serif',
      themeVariables: {
        fontSize: '15px', primaryColor: '#fffefa', primaryBorderColor: '#1e1e1e', primaryTextColor: '#1e1e1e',
        secondaryColor: '#ffe1d7', tertiaryColor: '#eeeae2', lineColor: '#ca3718', textColor: '#1e1e1e',
        actorBkg: '#1e1e1e', actorTextColor: '#ffffff', actorBorder: '#1e1e1e', signalColor: '#ca3718',
        signalTextColor: '#1e1e1e', noteBkgColor: '#ffe1d7', labelBoxBkgColor: '#ffe1d7', labelTextColor: '#1e1e1e', loopTextColor: '#1e1e1e',
      },
    })
    return mermaid
  }).catch(error => { renderer = null; throw error })
}

let diagramCount = 0
let queue = Promise.resolve()

function Diagram({ text, label }) {
  const host = useRef(null)
  const [state, setState] = useState('waiting')
  useEffect(() => {
    let cancelled = false
    const draw = () => {
      // Mermaid measures in the live document, so diagrams are drawn one at a time.
      queue = queue.then(async () => {
        const mermaid = await loadRenderer()
        await document.fonts?.ready
        const { svg } = await mermaid.render(`hp-diagram-${++diagramCount}`, text)
        if (cancelled || !host.current) return
        host.current.innerHTML = svg
        const drawing = host.current.querySelector('svg')
        const width = drawing.viewBox.baseVal.width
        // Keep labels readable on small screens. The frame scrolls, the page does not.
        drawing.style.width = '100%'
        drawing.style.maxWidth = width + 'px'
        drawing.style.minWidth = Math.min(width, width > 700 ? 640 : 340) + 'px'
        setState('ready')
      }).catch(() => { if (!cancelled) setState('failed') })
    }
    if (!window.IntersectionObserver) { draw(); return () => { cancelled = true } }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      draw()
    }, { rootMargin: '300px' })
    observer.observe(host.current.parentElement)
    return () => { cancelled = true; observer.disconnect() }
  }, [text])
  return <figure className="arch-diagram" data-state={state}>
    <div className="arch-canvas" tabIndex="0" role="group" aria-label={label + ' diagram. Scroll sideways on small screens.'}><div ref={host}/></div>
    {state === 'waiting' && <p className="arch-wait" role="status">Drawing the diagram…</p>}
    {state === 'failed' && <p role="status">The diagram could not be drawn here. Its text description is below.</p>}
    <details open={state === 'failed' || undefined}><summary>As text</summary><pre>{text}</pre></details>
  </figure>
}

function Block({ block, title }) {
  if (block.type === 'diagram') return <Diagram text={block.text} label={title}/>
  if (block.type === 'code') return <pre>{block.text}</pre>
  if (block.type === 'list') return <ul>{block.items.map(item => <li key={item}><Inline text={item}/></li>)}</ul>
  if (block.type === 'table') return <div className="arch-table" tabIndex="0" role="group" aria-label={title + ' table'}><table>
    <thead><tr>{block.rows[0].map(cell => <th key={cell} scope="col"><Inline text={cell}/></th>)}</tr></thead>
    <tbody>{block.rows.slice(1).map((row, index) => <tr key={index}>{row.map((cell, i) => <td key={i}><Inline text={cell}/></td>)}</tr>)}</tbody>
  </table></div>
  return <p><Inline text={block.text}/></p>
}

// Diagrams and tables carry the page. Prose stays one click away.
const visual = block => block.type === 'diagram' || block.type === 'table'
function Blocks({ blocks, title }) {
  const prose = blocks.filter(block => !visual(block))
  return <>
    {blocks.filter(visual).map((block, i) => <Block key={i} block={block} title={title}/>)}
    {prose.length > 0 && <details className="arch-more"><summary aria-label={'Details: ' + title}>Details</summary>
      {prose.map((block, i) => <Block key={i} block={block} title={title}/>)}
    </details>}
  </>
}

const sections = parse(source)
const anchor = index => 'arch-section-' + index

export function Architecture() {
  const [flowing, setFlowing] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  function jump(index) {
    const target = document.getElementById(anchor(index))
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    target.focus({ preventScroll: true })
  }
  return <div className="public architecture" data-flow={flowing}>
    <header><nav><Brand/><a href="#/methodology">How it works</a><a href="#/demo">Sample review</a><a className="ink" href="#/local">Open workspace<ArrowRight size={16}/></a></nav></header>
    <main>
      <section className="arch-hero">
        <b>System design</b>
        <h1><span>How HackerProof</span> <span>is built.</span></h1>
        <p>AI sees a summary only after you approve.</p>
        <button type="button" aria-pressed={!flowing} onClick={() => setFlowing(!flowing)}>{flowing ? <><Pause size={15}/> Pause diagram motion</> : <><Play size={15}/> Animate diagrams</>}</button>
      </section>
      <figure className="arch-video">
        <video controls preload="none" playsInline poster="./architecture.jpg" aria-label="Narrated design walkthrough">
          <source src="./architecture.webm" type="video/webm"/>
          <source src="./architecture.mp4" type="video/mp4"/>
          <track kind="captions" src="./architecture.vtt" srcLang="en" label="English"/>
        </video>
        <figcaption>Narrated walkthrough of the high-level and low-level design.</figcaption>
      </figure>
      <div className="arch-layout">
        <nav className="arch-toc" aria-label="On this page">{sections.map((section, index) =>
          <button key={section.title} type="button" onClick={() => jump(index)}><b>{String(index + 1).padStart(2, '0')}</b>{section.title}</button>)}</nav>
        <div className="arch-body">{sections.map((section, index) =>
          <Reveal as="section" key={section.title} id={anchor(index)} tabIndex="-1" aria-labelledby={anchor(index) + '-title'}>
            <h2 id={anchor(index) + '-title'}>{section.title}</h2>
            <Blocks blocks={section.blocks} title={section.title}/>
          </Reveal>)}</div>
      </div>
    </main>
    <footer><a href="#/">HackerProof</a><a href="#/about">About</a><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a><a href="#/local">Local workspace</a></footer>
  </div>
}
