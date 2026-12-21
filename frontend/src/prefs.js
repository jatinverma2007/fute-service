// Display preferences. Stored in localStorage only after the user changes them on /cookie-preferences.
// Nothing here is sent to the server, and the app sets no cookies.
import { useSyncExternalStore } from 'react'

const KEY = 'pcd_prefs'
const DEFAULTS = { motion: 'system', model3d: 'on' } // motion: system | reduce | full ; model3d: on | off

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...DEFAULTS } }
}

let current = read()
const listeners = new Set()

export function setPrefs(patch) {
  current = { ...current, ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* storage unavailable: keep in memory */ }
  listeners.forEach((l) => l())
}

export function clearPrefs() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  current = { ...DEFAULTS }
  listeners.forEach((l) => l())
}

export function getPrefs() { return current }

/** Mirror the motion choice onto <html> so CSS animations obey it too. */
export function applyMotionClass(prefs = current) {
  const el = document.documentElement
  el.classList.toggle('motion-off', prefs.motion === 'reduce')
  el.classList.toggle('motion-full', prefs.motion === 'full')
}
if (typeof document !== 'undefined') applyMotionClass()
listeners.add(() => applyMotionClass())

export function usePrefs() {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => current)
}

export function systemPrefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** True when animation should be minimised: user choice wins over the operating-system setting. */
export function motionReduced(prefs = current) {
  if (prefs.motion === 'reduce') return true
  if (prefs.motion === 'full') return false
  return systemPrefersReducedMotion()
}
