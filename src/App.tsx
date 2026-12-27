import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m as motion } from 'framer-motion'
import { BarChart3, Home as HomeIcon, ListOrdered, Plus, RefreshCw, Settings2, Sprout, Target } from 'lucide-react'
import { StoreProvider, useToastList } from './lib/store'
import { UICtx, type Prefill, type Tab } from './lib/ui-context'
import { monthKey, today } from './lib/dates'
import { useUpdate } from './lib/update'
import type { Transaction } from './lib/types'
import { Background, EntranceCtx, Press, springy } from './components/ui'
import { TxEditor } from './components/TxEditor'
import { Home } from './views/Home'
import { Activity } from './views/Activity'
import { Stats } from './views/Stats'
import { Budget } from './views/Budget'
import { Settings } from './views/Settings'

// Invest is mostly reading, so it loads in its own file the first time you open it (the service worker keeps it for offline use)
const Invest = lazy(() => import('./views/Invest'))

// The dock holds five tabs around the + button; Settings is the gear at the top (decision 0007)
const TABS: { id: Exclude<Tab, 'settings'>; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'activity', label: 'Activity', icon: ListOrdered },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'budget', label: 'Budget', icon: Target },
  { id: 'invest', label: 'Invest', icon: Sprout },
]
const TITLES: Record<Tab, string> = { home: 'SpendWise', activity: 'Activity', stats: 'Stats', budget: 'Budget', invest: 'Invest', settings: 'Settings' }

function Toasts() {
  const { toasts, dismiss } = useToastList()
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: -30, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.9 }}
            transition={springy}
            className="liquid pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-[#0c1824]/70 py-2.5 pl-4 pr-2 text-sm"
          >
            <span className="flex-1">{t.text}</span>
            {t.undo ? (
              <button
                type="button"
                className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-black"
                onClick={() => {
                  t.undo?.()
                  dismiss(t.id)
                }}
              >
                Undo
              </button>
            ) : (
              <span className="w-2" />
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** a new version is downloaded and ready: one tap switches to it */
function UpdateBanner() {
  const { ready, apply } = useUpdate()
  if (!ready) return null
  return (
    <div role="status" className="mb-3 flex items-center gap-3 rounded-3xl border border-cyan-300/25 bg-cyan-400/10 py-1.5 pl-4 pr-1.5 md:mb-4">
      <RefreshCw size={18} className="shrink-0 text-cyan-300" />
      <p className="min-w-0 flex-1 text-sm leading-snug text-cyan-100">A new version of SpendWise is ready.</p>
      <Press onClick={apply} className="min-h-11 shrink-0 rounded-full bg-white px-4 text-xs font-semibold text-black">
        Update
      </Press>
    </div>
  )
}

function Shell() {
  const [tab, setTab] = useState<Tab>('home')
  // tabs already shown in this visit: their tiles appear at once instead of animating in again
  const [seen, setSeen] = useState<Set<Tab>>(() => new Set())
  const firstVisit = !seen.has(tab)
  useEffect(() => {
    if (!seen.has(tab)) setSeen((s) => new Set(s).add(tab))
  }, [tab, seen])
  const [editor, setEditor] = useState<{ open: boolean; tx: Transaction | null; type: 'expense' | 'income' | 'transfer'; date?: string; prefill?: Prefill }>({ open: false, tx: null, type: 'expense' })
  const [focusMonth, setFocusMonth] = useState(monthKey(today()))
  const openEditor = useCallback((tx?: Transaction | null, type: 'expense' | 'income' | 'transfer' = 'expense', date?: string, prefill?: Prefill) => setEditor({ open: true, tx: tx ?? null, type, date, prefill }), [])
  const go = useCallback((t: Tab) => {
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  const ui = useMemo(() => ({ openEditor, go, focusMonth, setFocusMonth }), [openEditor, go, focusMonth])
  const View = { home: Home, activity: Activity, stats: Stats, budget: Budget, invest: Invest, settings: Settings }[tab]

  return (
    <UICtx.Provider value={ui}>
      <Background />
      <Toasts />
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-36 pt-[max(1.25rem,env(safe-area-inset-top))] md:px-8">
        <header className="mb-5 flex items-center justify-between">
          <motion.h1 key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="figure text-3xl md:text-4xl">
            {tab === 'home' ? (
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-teal-200 bg-clip-text text-transparent">SpendWise</span>
            ) : (
              TITLES[tab]
            )}
          </motion.h1>
          <div className="flex items-center gap-2">
            <Press onClick={() => openEditor()} className="hidden items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-black md:flex" style={{ background: 'linear-gradient(135deg,#7dd3fc,#67e8f9)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.7)' }}>
              <Plus size={16} /> Add entry
            </Press>
            <Press
              onClick={() => go('settings')}
              aria-label="Settings"
              aria-current={tab === 'settings' ? 'page' : undefined}
              className={`liquid grid h-11 w-11 place-items-center rounded-full ${tab === 'settings' ? 'text-white ring-1 ring-cyan-300/60' : 'text-white/70'}`}
            >
              <Settings2 size={20} />
            </Press>
          </div>
        </header>
        <UpdateBanner />
        <main key={tab} className="page-in">
          <EntranceCtx.Provider value={firstVisit}>
            <Suspense fallback={<div className="py-16 text-center text-sm text-muted">Loading</div>}>
              <View />
            </Suspense>
          </EntranceCtx.Provider>
        </main>
      </div>

      {/* floating liquid-glass dock */}
      <nav className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 sm:px-4">
        <div className="liquid liquid-spin flex items-center gap-0.5 rounded-[30px] bg-[#07111c]/40 p-1.5 sm:gap-1">
          {TABS.slice(0, 2).map((t) => (
            <NavBtn key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} />
          ))}
          <Press
            onClick={() => openEditor()}
            aria-label="Add entry"
            className="mx-1 grid h-14 w-14 place-items-center rounded-[22px] text-black"
            style={{ background: 'linear-gradient(135deg,#7dd3fc,#67e8f9 60%,#5eead4)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.75), inset 0 -3px 8px rgba(8,145,178,.35), 0 12px 30px -8px rgba(103,232,249,.65)' }}
          >
            <Plus size={26} strokeWidth={2.6} />
          </Press>
          {TABS.slice(2).map((t) => (
            <NavBtn key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} />
          ))}
        </div>
      </nav>

      <TxEditor open={editor.open} initial={editor.tx} defaultType={editor.type} initialDate={editor.date} prefill={editor.prefill} onClose={() => setEditor((e) => ({ ...e, open: false }))} />
    </UICtx.Provider>
  )
}

function NavBtn({ t, active, onClick }: { t: (typeof TABS)[number]; active: boolean; onClick: () => void }) {
  const Icon = t.icon
  return (
    <Press onClick={onClick} aria-label={t.label} aria-current={active ? 'page' : undefined} className={`relative grid h-14 w-[3.25rem] place-items-center rounded-[20px] sm:w-16 ${active ? 'text-white' : 'text-white/60'}`}>
      {active && (
        <motion.span
          layoutId="dock-blob"
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className="absolute inset-0 rounded-[20px]"
          style={{ background: 'radial-gradient(120% 120% at 50% 0%, rgba(255,255,255,.28), rgba(59,130,246,.18) 60%, rgba(255,255,255,.04))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), inset 0 0 0 1px rgba(255,255,255,.12)' }}
        />
      )}
      <span className="relative flex flex-col items-center">
        <Icon size={20} />
        <span className="mt-1 text-[11px] leading-none">{t.label}</span>
      </span>
    </Press>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
