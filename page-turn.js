import { flushSync } from 'react-dom'

let active
const motion = () => !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches

// Only wrap the UI update. Saving, form submission and history writes stay synchronous.
export function turnPage(update, back = false, workspace = false, instant = false) {
  active?.skipTransition()
  if (!motion()) return update()
  const root = document.documentElement
  const direction = back ? 'back' : 'forward'
  if (instant || !document.startViewTransition) {
    flushSync(update)
    document.querySelector('main')?.animate?.([
      { opacity: .25, transform: 'translateX(' + (back ? -18 : 18) + 'px) scale(.98)' },
      { opacity: 1, transform: 'translateX(0) scale(1)' },
    ], { duration: 340, easing: 'cubic-bezier(.2,.75,.2,1)' })
    return
  }
  root.dataset.turn = direction
  root.toggleAttribute('data-fixed-nav', workspace)
  const transition = document.startViewTransition(() => flushSync(update))
  // A second navigation may cancel the snapshot before the browser paints it.
  transition.ready.catch(error => {
    if (error.name !== 'AbortError') console.warn('Page transition unavailable', error)
  })
  active = transition
  transition.finished.finally(() => {
    if (active !== transition) return
    active = null
    delete root.dataset.turn
    root.removeAttribute('data-fixed-nav')
  })
}

export function routeChanges(listener) {
  let previous = location.hash
  let position = window.navigation?.currentEntry?.index
  return () => {
    const current = location.hash
    if (current === previous) return
    const index = window.navigation?.currentEntry?.index
    const isWorkspace = hash => /^#\/(local|workspace)([/?]|$)/.test(hash) && !hash.endsWith('/report')
    const back = index < position || previous.endsWith('/report') ||
      (/^#\/(workspace|local)\/[^/]+$/.test(previous) && /^#\/(workspace|local)$/.test(current))
    // Replace authentication fields immediately. Never keep the previous form
    // interactive while the browser schedules a transition snapshot.
    const account = /^#\/(sign-in|sign-up|forgot|verify|reset)(?:[?]|$)/
    const instant = account.test(previous) || account.test(current)
    const fixed = isWorkspace(previous) && isWorkspace(current)
    previous = current
    position = index
    turnPage(listener, back, fixed, instant)
  }
}
