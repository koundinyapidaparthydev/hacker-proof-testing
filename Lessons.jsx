import React, { useState } from 'react'

const sources = import.meta.glob('./incident-library/*.md', { eager:true, query:'?raw', import:'default' })
const lessons = Object.entries(sources).flatMap(([file, body]) => {
  const chapter = body.split('\n')[0].slice(2)
  return body.split(/^### /m).slice(1).map(section => {
    const title = section.split('\n')[0]
    const lesson = section.match(/\*\*Lesson:\*\* (.*)/)?.[1]
    const review = section.match(/\*\*Review:\*\* (.*)/)?.[1] || ''
    const source = review.match(/\[([^\]]+)\]\((https?:\/\/\S+)\)/)
    return { id:file+title, chapter, title, lesson, review:review.split(' [')[0], source }
  })
})
const key = 'hp:bookmarks'
export function Lessons() {
  const [query, search] = useState('')
  const [chapter, select] = useState('')
  const [onlySaved, filter] = useState(false)
  const [limit, show] = useState(8)
  const [temporary, warn] = useState(false)
  const [saved, update] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(key))) } catch { return new Set() }
  })
  function toggle(id) {
    const next = new Set(saved)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update(next)
    try { localStorage.setItem(key, JSON.stringify([...next])) } catch { warn(true) }
  }
  const matches = lessons.filter(l => (!chapter || chapter === l.chapter) && (!onlySaved || saved.has(l.id)) &&
    [l.title,l.lesson,l.review].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="panel-card lessons">
    <h2>Lessons from public incidents</h2>
    <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={query} onChange={e=>{search(e.target.value);show(8)}}/>
    <select aria-label="Chapter" value={chapter} onChange={e=>{select(e.target.value);show(8)}}>
      <option value="">All chapters</option>
      {[...new Set(lessons.map(l=>l.chapter))].map(c=><option key={c}>{c}</option>)}
    </select>
    <label><input type="checkbox" checked={onlySaved} onChange={e=>filter(e.target.checked)}/> Bookmarked on this device</label>
    {temporary && <p role="alert">Bookmarks are temporary because storage is unavailable.</p>}
    <small role="status">{matches.length} lessons</small>
    {matches.slice(0,limit).map(l=><details key={l.id}>
      <summary>{l.title}</summary>
      <small>{l.chapter}</small><p>{l.lesson}</p><p><strong>Check your records</strong> — {l.review}</p>
      {l.source && <a href={l.source[2]} target="_blank" rel="noreferrer">{l.source[1]} ↗</a>}
      <button aria-pressed={saved.has(l.id)} onClick={()=>toggle(l.id)}>{saved.has(l.id)?'Remove bookmark':'Bookmark'}</button>
    </details>)}
    {limit<matches.length && <button onClick={()=>show(limit+8)}>Show more lessons</button>}
  </section>
}
