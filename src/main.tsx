import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LazyMotion, MotionConfig } from 'framer-motion'
import './index.css'
import App from './App'
import { installScrollGuard } from './components/ui'

// If the page ever ends up paused with no pop-up open, free it on the next touch
installScrollGuard()

// Keep the app working offline (the service worker is only built for production)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}

// Animation features load in their own file, so the app shows up before they arrive
const loadMotion = () => import('./lib/motion-features').then((mod) => mod.default)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={loadMotion} strict>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
)
