import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LazyMotion, MotionConfig } from 'framer-motion'
import './index.css'
import App from './App'
import { installScrollGuard } from './components/ui'
import { registerServiceWorker } from './lib/update'

// If the page ever ends up paused with no pop-up open, free it on the next touch
installScrollGuard()

registerServiceWorker()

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
