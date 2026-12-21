import { websiteLabel } from './assets.js'

export const HTML_LIMIT = 2_000_000

export function pageAddress(value, base) {
  const input = value.trim()
  const error = 'Use a public HTTPS page without login details, query parameters or fragments.'
  if (!input || input.length > 2048 || /[?#\\\s\p{Cc}\p{Cf}]/u.test(input)) throw Error(error)
  let url
  try {
    if (!base && !/^https:\/\//i.test(input) && /^(?:[a-z][\w+.-]*:|\/)/i.test(input)) throw Error(error)
    const bare = !base && !/^[a-z][\w+.-]*:/i.test(input)
    url = new URL(bare ? 'https://' + input : input, base)
    websiteLabel(url.href)
  } catch { throw Error(error) }
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      /(?:^|\.)(?:local|internal|localhost|home|lan|arpa|\d+)$/i.test(url.hostname) ||
      (base && url.origin !== new URL(base).origin)) throw Error(error)
  return url.href
}

// Prefer the steps a visitor takes to complete a purchase or enquiry.
const priorities = [
  [/\b(checkout|check out|place order)\b/i, 'Complete a purchase'],
  [/\b(cart|basket|bag)\b/i, 'Review an order'],
  [/\b(book|subscribe|register|sign up|signup|get started)\b/i, 'Start a service'],
  [/\b(product[s]?|pricing|plans|shop|store)\b/i, 'Compare options'],
  [/\b(contact|help|support)\b/i, 'Get help'],
]

export function suggestions(start, anchors) {
  const unique = new Map()
  for (const { href, label } of anchors) {
    if (!label || !href) continue
    let url
    try { url = pageAddress(href, start) } catch { continue }
    if (url === start || unique.has(url)) continue
    const path = new URL(url).pathname
    if (/\.(?:pdf|zip|png|jpe?g|webp|mp4|css|js|json|xml|csv|svg)$/i.test(path)) continue
    const words = (label+' '+path).replace(/[-_/]/g,' ')
    if (/\b(?:log out|logout|sign out|signout|delete|remove|unsubscribe|add to cart|reset|confirm order|admin)\b/i.test(words)) continue
    const rank = priorities.findIndex(([pattern]) => pattern.test(words))
    unique.set(url, { url, label, order:rank < 0 ? priorities.length : rank,
      reason:priorities[rank]?.[1] || 'Site navigation' })
  }
  return [...unique.values()].sort((a,b)=>a.order-b.order).slice(0,12)
}

const definitions = [
  ['Page title', 'Add a title that describes the page.'],
  ['Search description', 'Write a short description for search previews.'],
  ['Mobile viewport', 'Set the viewport to the device width.'],
  ['Main heading', 'Use one clear, visible H1 heading.'],
  ['Main content landmark', 'Mark the primary content with a main element.'],
  ['Image alternatives', 'Provide alt text for images and an empty alt for decoration.'],
  ['Form labels', 'Give every form field a label.'],
]
export function qualityChecks(values) {
  if (values.length !== definitions.length) throw Error('Incomplete page checks.')
  return definitions.map(([label,tip],i)=>{
    const ok=values[i]
    if (typeof ok!=='boolean' && !(i>=5 && ok===null)) throw Error('Invalid check result.')
    return [label,ok,tip]
  })
}

export function readPage(html, url, source, includeLinks = false) {
  // A template has an inert owner document. Never mount, render or run the input.
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  const root = tpl.content
  const all = selector => [...root.querySelectorAll(selector)]
  const scripts = all('script[src]').length
  const styles = all('link[rel~=stylesheet]').length
  for (const el of all('script,style,noscript,[hidden],[aria-hidden="true"]')) el.remove()
  const text = el => el?.textContent.trim().replace(/\s+/g,' ') || ''
  const meta = name => root.querySelector('meta[name="'+name+'" i]')?.getAttribute('content')?.trim() || ''
  const images = all('img')
  const headings = all('h1').filter(text)
  const controls = all('input:not([type=hidden],[type=submit],[type=reset],[type=button],[type=image]),select,textarea')
  const ids = new Set(all('label[for]').filter(text).map(el=>el.htmlFor))
  const named = el => !!(text(el.closest('label')) || (el.id && ids.has(el.id)) ||
    el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby')?.split(/\s+/).some(id=>text(root.getElementById(id))))
  const links = all('a[href]:not([download])')
  const anchors = links.slice(0,500).map(el=>({href:el.getAttribute('href'),label:
    (el.getAttribute('aria-label')?.trim() || text(el) || el.querySelector('img')?.getAttribute('alt') || '').slice(0,72)}))
  // An external base changes the meaning of relative paths. Do not guess at them.
  const base = root.querySelector('base[href]')?.getAttribute('href')
  let options = []
  if (includeLinks) {
    const resolved = anchors.map(item=>{
      if (!base) return item
      try { return {...item, href:new URL(item.href,new URL(base,url)).href} }
      catch { return {...item,href:''} }
    })
    options = suggestions(url,resolved)
  }
  if (!images.length && !controls.length && !all('main,h1,h2,p,a,button,article').some(text)) {
    throw Error('No readable page content. Save the rendered page as HTML and try again.')
  }
  const checks = qualityChecks([
    !!text(root.querySelector('title')),
    !!meta('description'),
    /width\s*=\s*device-width/i.test(meta('viewport')),
    headings.length===1,
    !!root.querySelector('main,[role=main]'),
    images.length ? images.every(el=>el.hasAttribute('alt')) : null,
    controls.length ? controls.every(named) : null,
  ])
  const applicable = checks.filter(([,pass])=>pass!==null)
  const passed = applicable.filter(([,pass])=>pass).length
  return { url, source, options, checks, passed, total:applicable.length,
    score:Math.round(100*passed/applicable.length), images:images.length, fields:controls.length, scripts, styles, size:new TextEncoder().encode(html).length }
}

// Only use the totals and measured load time, never request URLs or headers.
export function loadMetrics(json, page) {
  const report = json?.lighthouseResult || json
  if (!report?.lighthouseVersion || report.runtimeError ||
      pageAddress(report.finalDisplayedUrl || report.finalUrl || '') !== page)
    throw Error('Choose a completed Lighthouse JSON report for this exact page.')
  const total = report.audits?.['resource-summary']?.details?.items?.find(item=>item.resourceType==='total')
  const paint = report.audits?.['largest-contentful-paint']?.numericValue
  if (!Number.isSafeInteger(total?.requestCount) || total.requestCount<0 ||
      !Number.isSafeInteger(total.transferSize) || total.transferSize<0) throw Error('The report has no usable network totals.')
  return { requests:total.requestCount, bytes:total.transferSize,
    lcp:Number.isFinite(paint) && paint>0 ? Math.round(paint) : null }
}

export async function publicPage(url, signal) {
  const started = performance.now()
  const response = await fetch(pageAddress(url), {
    mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store', signal,
  })
  if (!response.ok || !/^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type') || '') || !response.body)
    throw Error('The site did not return a readable HTML page.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0, html = ''
  while (true) {
    const {done,value} = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > HTML_LIMIT) {
      await reader.cancel()
      throw Error('This page exceeds the 2 MB limit.')
    }
    html += decoder.decode(value,{stream:true})
  }
  return {html:html + decoder.decode(), elapsed:Math.round(performance.now()-started)}
}
