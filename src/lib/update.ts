// Lets the app offer a new version as soon as it has downloaded, instead of waiting for every SpendWise
// tab to close (an app on the home screen is rarely fully closed).
import { useEffect, useState } from 'react'

let waiting: ServiceWorker | null = null
const listeners = new Set<() => void>()
const announce = (w: ServiceWorker) => {
  waiting = w
  listeners.forEach((f) => f())
}

/** registers the service worker (it also keeps the app working offline) and watches for a new version; production builds only */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // on the very first visit the worker takes over a page that is already current, so there's nothing to reload for
  let controlled = navigator.serviceWorker.controller !== null
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) location.reload()
    controlled = true
  })
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      if (reg.waiting && navigator.serviceWorker.controller) announce(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const w = reg.installing
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) announce(w)
        })
      })
      // look for a new version whenever the app comes back to the front
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void reg.update().catch(() => {}))
    } catch {
      /* no offline support in this browser */
    }
  })
}

/** true once a new version is ready; call apply() to switch to it (the page reloads) */
export function useUpdate(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(() => waiting !== null)
  useEffect(() => {
    const f = () => setReady(true)
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
  }, [])
  return { ready, apply: () => waiting?.postMessage('skip-waiting') }
}
