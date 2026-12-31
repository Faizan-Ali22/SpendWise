import { AnimatePresence, MotionContext, useIsPresent, m as motion, useMotionValue, useSpring, useTransform, type HTMLMotionProps, type PanInfo } from 'framer-motion'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Tab } from '../lib/ui-context'

export const springy = { type: 'spring', stiffness: 520, damping: 26, mass: 0.7 } as const
export const soft = { type: 'spring', stiffness: 260, damping: 28 } as const

const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches

/** Glass bento tile: pointer spotlight, gentle 3D tilt, squishy press when clickable */
/** false once a tab has been shown, so its tiles don't play the entrance animation again */
export const EntranceCtx = createContext(true)

export function Tile({
  children,
  className = '',
  onClick,
  tilt = true,
  delay = 0,
  liquid = false,
  ...rest
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
  tilt?: boolean
  delay?: number
  liquid?: boolean
} & Omit<HTMLMotionProps<'div'>, 'children' | 'onClick'>) {
  const entrance = useContext(EntranceCtx)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 200, damping: 18 })
  const sry = useSpring(ry, { stiffness: 200, damping: 18 })
  const move = (e: RPE<HTMLDivElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
    el.style.setProperty('--spot', '1')
    if (tilt && finePointer) {
      ry.set((x - 0.5) * 7)
      rx.set(-(y - 0.5) * 7)
    }
  }
  const leave = (e: RPE<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--spot', '0')
    rx.set(0)
    ry.set(0)
  }
  return (
    <motion.div
      initial={entrance ? { opacity: 0, y: finePointer ? 18 : 10, scale: finePointer ? 0.97 : 1 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={finePointer ? { ...soft, delay } : { duration: 0.22, ease: 'easeOut', delay: Math.min(delay, 0.12) }}
      whileTap={onClick ? { scaleX: 1.025, scaleY: 0.965 } : undefined}
      onPointerMove={finePointer ? move : undefined}
      onPointerLeave={finePointer ? leave : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              // only the tile itself: Enter on a button inside it already does its own thing
              if (e.target !== e.currentTarget) return
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      style={finePointer && tilt ? { rotateX: srx, rotateY: sry, transformPerspective: 900 } : undefined}
      className={`glass ${liquid ? 'liquid' : ''} p-5 ${onClick ? 'cursor-pointer select-none' : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/** tactile button: squashes on press, springs back */
export function Press({ className = '', children, ...rest }: HTMLMotionProps<'button'>) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scaleX: 1.08, scaleY: 0.88, transition: { type: 'spring', stiffness: 700, damping: 15 } }}
      transition={springy}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  id,
  className = '',
}: {
  value: T
  options: { value: T; label: ReactNode; tone?: string }[]
  onChange: (v: T) => void
  id: string
  className?: string
}) {
  return (
    <div className={`liquid relative flex rounded-full p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`relative z-10 min-h-11 flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${value === o.value ? 'text-white' : 'text-white/55'}`}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${id}`}
              transition={springy}
              className="absolute inset-0 -z-10 rounded-full"
              style={{
                background: o.tone ?? 'linear-gradient(135deg,rgba(59,130,246,.55),rgba(34,211,238,.35))',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45), 0 6px 18px -6px rgba(0,0,0,.6)',
              }}
            />
          )}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** bottom sheet with drag-to-dismiss (deformable top edge) */
// While a pop-up is closing, let taps reach the page underneath
function SheetLayer({ children }: { children: ReactNode }) {
  const present = useIsPresent()
  return <div className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center ${present ? '' : 'pointer-events-none'}`}>{children}</div>
}

// Pop-ups can stack (a day's list, then an entry on top); Escape closes only the top one
const sheetStack: object[] = []

// Page scrolling is paused while any pop-up is open. Count them, so closing one of two
// stacked pop-ups never leaves the page frozen, and the last one to close always unpauses it.
function lockScroll() {
  document.body.style.overflow = 'hidden'
}
function unlockScrollIfIdle() {
  if (sheetStack.length === 0) document.body.style.removeProperty('overflow')
}

/** Safety net: if the page is paused but no pop-up is open, unpause it. Runs on touches, wheel, focus and back. */
export function installScrollGuard() {
  const check = () => {
    if (document.body.style.overflow === 'hidden' && sheetStack.length === 0) document.body.style.removeProperty('overflow')
  }
  const opts = { passive: true, capture: true } as const
  window.addEventListener('touchstart', check, opts)
  window.addEventListener('wheel', check, opts)
  window.addEventListener('popstate', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  const timer = window.setInterval(check, 1500)
  return () => {
    window.removeEventListener('touchstart', check, opts)
    window.removeEventListener('wheel', check, opts)
    window.removeEventListener('popstate', check)
    window.removeEventListener('pageshow', check)
    document.removeEventListener('visibilitychange', check)
    window.clearInterval(timer)
  }
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const y = useMotionValue(0)
  // Open one tick after mounting, so sheets created already open still slide in
  const [shown, setShown] = useState(false)
  useEffect(() => setShown(open), [open])
  const stretch = useTransform(y, [-120, 0, 300], [1.04, 1, 0.98])
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const me = {}
    sheetStack.push(me)
    lockScroll()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && sheetStack[sheetStack.length - 1] === me && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = sheetStack.indexOf(me)
      if (i >= 0) sheetStack.splice(i, 1)
      unlockScrollIfIdle()
    }
  }, [open])
  const end = (_: unknown, i: PanInfo) => {
    if (i.offset.y > 120 || i.velocity.y > 600) onClose()
  }
  return (
    // Rendered at the top of the page; the slide-in is plain CSS so it never waits on the animation library
    createPortal(<MotionContext.Provider value={{}}><AnimatePresence>
      {shown && (
        <SheetLayer>
          <motion.div className="absolute inset-0 bg-[#02060b]/80" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
          <motion.div className="sheet-in relative z-10 flex w-full max-w-lg justify-center" exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <motion.div
            role="dialog"
            aria-modal="true"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.08, bottom: 0.7 }}
            onDragEnd={end}
            style={{ y, scaleY: stretch, transformOrigin: 'bottom' }}
            className="glass sheet relative z-10 flex max-h-[94dvh] w-full max-w-lg flex-col rounded-b-none sm:rounded-[28px]"
          >
            <div className="shrink-0 px-5 pt-3">
              <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-white/25" />
              {title && (
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="figure text-xl">{title}</h2>
                  <Press onClick={onClose} className="liquid grid h-11 w-11 place-items-center rounded-full" aria-label="Close">
                    <X size={18} />
                  </Press>
                </div>
              )}
            </div>
            <div
              className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 ${footer ? 'pb-2' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'}`}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {children}
            </div>
            {footer && (
              <div className="shrink-0 border-t border-white/[.06] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3" onPointerDown={(e) => e.stopPropagation()}>
                {footer}
              </div>
            )}
          </motion.div>
          </motion.div>
        </SheetLayer>
      )}
    </AnimatePresence></MotionContext.Provider>, document.body)
  )
}

/**
 * Progress ring. `value` fills the ring; `time` (optional, 0 to 1) puts a white dot where the
 * fill would be if spending kept pace with the calendar. `className` sets the size with CSS
 * (so it follows the screen width); without it the ring is `size` pixels.
 */
export function Ring({
  value,
  time,
  size = 92,
  stroke = 10,
  color = 'url(#ringGrad)',
  className,
  label,
  children,
}: {
  value: number
  time?: number
  size?: number
  stroke?: number
  color?: string
  className?: string
  label?: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = size / 2
  const v = Math.max(0, Math.min(1, value))
  const tm = time === undefined ? undefined : Math.max(0, Math.min(1, time))
  return (
    <div className={`relative grid shrink-0 place-items-center ${className ?? ''}`} style={className ? undefined : { width: size, height: size }} title={label}>
      {label && <span className="sr-only">{label}</span>}
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v }}
          transition={{ type: 'spring', stiffness: 60, damping: 16 }}
        />
        {tm !== undefined && tm > 0 && tm < 1 && (
          <circle cx={c + r * Math.cos(2 * Math.PI * tm)} cy={c + r * Math.sin(2 * Math.PI * tm)} r={stroke / 2.4} fill="white" stroke="#07111c" strokeWidth={1.5} />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function Bar({ value, color, className = '' }: { value: number; color?: string; className?: string }) {
  const over = value > 1
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-white/8 ${className}`}>
      <motion.div
        className="h-full rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, value * 100)}%` }}
        transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        style={{
          background: over ? 'linear-gradient(90deg,#fb7185,#f43f5e)' : color ?? 'linear-gradient(90deg,#3b82f6,#22d3ee)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)',
        }}
      />
    </div>
  )
}

/** the ambient light behind the glass: a base that every tab shares, plus the open tab's own light */
export function Background({ tab }: { tab: Tab }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="blob" style={{ width: '55vmax', height: '55vmax', left: '-15vmax', top: '-20vmax', background: 'radial-gradient(circle,#1d4ed8,transparent 65%)', animation: 'drift1 22s ease-in-out infinite' }} />
      <div className="blob" style={{ width: '45vmax', height: '45vmax', right: '-15vmax', top: '15vh', background: 'radial-gradient(circle,#0891b2,transparent 65%)', animation: 'drift2 26s ease-in-out infinite' }} />
      <div className="blob" style={{ width: '40vmax', height: '40vmax', left: '20vw', bottom: '-20vmax', background: 'radial-gradient(circle,#0d9488,transparent 65%)', opacity: 0.35, animation: 'drift3 30s ease-in-out infinite' }} />
      <AnimatePresence initial={false}>
        <motion.div key={tab} className={`ambient ambient-${tab}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      </AnimatePresence>
      <div className="noise" />
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="py-8 text-center text-sm text-muted">{children}</div>
}

/** what the budget ring shows, in words: for screen readers and the hover tooltip */
export function ringLabel(ps: { total: number; remaining: number; daysLeft: number; span: number; state: string }) {
  const money = ps.total > 0 ? Math.round((Math.max(0, ps.remaining) / ps.total) * 100) : 0
  if (ps.state !== 'live' || ps.span <= 0) return `${money}% of the budget left`
  const time = Math.round((ps.daysLeft / ps.span) * 100)
  return `${money}% of the budget left, ${time}% of the days left (white dot)`
}
