import React, { useEffect, useRef, useState } from 'react'
import { Play, Pause, Clapperboard } from 'lucide-react'
import './motion-kit.css'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Content stays visible by default. The entrance only plays when a block scrolls into view,
// so a missing observer, a print or a full-page capture can never leave it blank.
export function useReveal(ref) {
  useEffect(() => {
    const element = ref.current
    if (!element || !window.IntersectionObserver || reducedMotion()) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.classList.add('is-revealed')
      observer.disconnect()
    }, { threshold: .12 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
}

export function Reveal({ as: Tag = 'div', className = '', children, ...props }) {
  const ref = useRef(null)
  useReveal(ref)
  return <Tag ref={ref} className={'reveal ' + className} {...props}>{children}</Tag>
}

// Screen readers get the final figure. Only the visible digits count up.
export function CountUp({ value }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (!window.IntersectionObserver || reducedMotion()) { setShown(value); return }
    let frame
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const tick = now => {
        const amount = Math.min(1, (now - start) / 900)
        setShown(Math.round(value * (1 - (1 - amount) ** 3)))
        if (amount < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    })
    observer.observe(ref.current)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value])
  return <span ref={ref} className="count-up"><span aria-hidden="true">{shown}</span><span className="sr-only">{value}</span></span>
}

export function Ticker({ items, label }) {
  const [paused, setPaused] = useState(false)
  return <section className="ticker" data-paused={paused} aria-label={label}>
    <ul className="sr-only">{items.map(([name, state]) => <li key={name}>{name}: {state}</li>)}</ul>
    <div className="ticker-window" aria-hidden="true"><div className="ticker-track">
      {[0, 1].map(copy => <div className="ticker-set" key={copy}>{items.map(([name, state]) =>
        <span key={name} data-state={state}><i/>{name}<b>{state}</b></span>)}</div>)}
    </div></div>
    <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Resume the moving examples' : 'Pause the moving examples'}>
      {paused ? <Play/> : <Pause/>}
    </button>
  </section>
}

export const walkthroughSteps = [
  ['Create an assessment', 'Choose a website, mobile app, hardware group or firewall, then give it a label.'],
  ['Record a decision', 'Compare a control with your records. Mark it Supported or Needs action and add a redacted note.'],
  ['Read the report', 'See progress, the documentation grade and open follow-ups. Print or save a PDF.'],
  ['Review a public page', 'On the hosted site, enter a page you may review and watch the evidence arrive.'],
  ['Approve, then generate', 'Check what is shared. Only after you consent is the summary sent for AI review.'],
]

// The recording is a separate file next to the page. It is requested only after Play,
// so neither the app shell nor the portable file carries it.
export function HowItWorks() {
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  const video = useRef(null)
  const available = location.protocol !== 'file:' && (import.meta.env.DEV || Boolean(document.querySelector('link[rel=manifest]')))
  useEffect(() => {
    if (!playing) return
    video.current.focus({ preventScroll: true })
    video.current.play().catch(() => { /* Native controls remain available. */ })
  }, [playing])
  return <section className="how-video" aria-labelledby="how-video-title">
    <div className="how-video-copy">
      <p className="how-video-kicker"><Clapperboard size={14}/> Under a minute · captioned · no sound</p>
      <h2 id="how-video-title">How HackerProof works</h2>
      <p>One pass from an empty workspace to a report, recorded in the app with made-up records.</p>
      <details>
        <summary>Read the walkthrough</summary>
        <ol>{walkthroughSteps.map(([name, text]) => <li key={name}><strong>{name}.</strong> {text}</li>)}</ol>
      </details>
    </div>
    {available && !error ? <div className="how-video-frame">
      {playing ? <video ref={video} controls playsInline muted preload="metadata" poster="./how-it-works.jpg" aria-label="How HackerProof works">
        <source src="./how-it-works.mp4" type="video/mp4"/>
        <source src="./how-it-works.webm" type="video/webm" onError={() => setError(true)}/>
      </video> : <button type="button" className="how-video-poster" onClick={() => setPlaying(true)} aria-label="Play the how it works video">
        <img src="./how-it-works.jpg" alt="" width="1280" height="720" loading="lazy" onError={() => setError(true)}/>
        <span><Play/></span>
      </button>}
    </div> : <p className="how-video-missing" role="status">The video is available in the installed or hosted app. The written walkthrough covers the same steps.</p>}
  </section>
}
