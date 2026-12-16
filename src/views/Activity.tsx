import { useMemo, useState } from 'react'
import { m as motion } from 'framer-motion'
import { CalendarCheck, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useActions, useData } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { inCats, inRange, sortTx, totals } from '../lib/calc'
import { fmtDay, monthEnd, monthKey, monthStart, today } from '../lib/dates'
import { money } from '../lib/format'
import type { TxType } from '../lib/types'
import { Empty, Press, Tile } from '../components/ui'
import { TxRow } from '../components/TxRow'
import { MonthSwitch, YearSwitch } from '../components/MonthSwitch'
import { CalendarGrid, MonthsList, WeeksList, YearsList } from '../components/CalendarViews'
import { DaySheet, type Range } from '../components/DaySheet'

type View = 'daily' | 'calendar' | 'weekly' | 'monthly' | 'yearly'
const VIEWS: { id: View; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
]
const VIEW_KEY = 'spendwise.activityView'

export function Activity() {
  const data = useData()
  const { focusMonth, setFocusMonth } = useUI()
  const [view, setViewState] = useState<View>(() => {
    const v = localStorage.getItem(VIEW_KEY) as View | null
    return v && VIEWS.some((x) => x.id === v) ? v : 'daily'
  })
  const setView = (v: View) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      /* private mode */
    }
  }
  const [range, setRange] = useState<Range | null>(null)
  const openDay = (d: string) => setRange({ start: d, end: d })
  const t = today()
  const year = focusMonth.slice(0, 4)

  // totals for whatever period the view shows
  const period = useMemo(() => {
    if (view === 'yearly') return data.transactions
    if (view === 'monthly') return data.transactions.filter((x) => x.date.startsWith(year))
    return data.transactions.filter((x) => inRange(x, monthStart(focusMonth), monthEnd(focusMonth)))
  }, [data.transactions, view, focusMonth, year])
  const tt = totals(period)
  const onToday = view === 'yearly' || (view === 'monthly' ? year === t.slice(0, 4) : focusMonth === monthKey(t))

  return (
    <div className="space-y-3">
      <div className="liquid relative flex rounded-full p-1" role="tablist" aria-label="View">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={`relative z-10 min-w-0 flex-1 rounded-full px-1 py-2 text-[clamp(11.5px,3.3vw,14px)] font-semibold transition-colors ${view === v.id ? 'text-white' : 'text-white/55'}`}
          >
            {view === v.id && (
              <motion.span
                layoutId="seg-actview"
                transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full"
                style={{ background: 'linear-gradient(135deg,rgba(59,130,246,.55),rgba(34,211,238,.35))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45), 0 6px 18px -6px rgba(0,0,0,.6)' }}
              />
            )}
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-11 items-center justify-between gap-2">
        {view === 'yearly' ? (
          <div className="liquid rounded-full px-4 py-2.5 text-sm font-semibold">All time</div>
        ) : view === 'monthly' ? (
          <YearSwitch value={focusMonth} onChange={setFocusMonth} />
        ) : (
          <MonthSwitch value={focusMonth} onChange={setFocusMonth} />
        )}
        {!onToday && (
          <Press onClick={() => setFocusMonth(monthKey(t))} className="liquid flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm font-semibold text-cyan-200">
            <CalendarCheck size={15} /> Today
          </Press>
        )}
      </div>

      {view !== 'daily' && (
        <div className="glass grid grid-cols-3 rounded-2xl px-1 py-3 text-center">
          <Sum label="Income" value={money(tt.income)} className="text-emerald-300" />
          <Sum label="Expenses" value={money(tt.expense)} className="text-rose-300" />
          <Sum label="Total" value={money(tt.net, true)} className={tt.net < 0 ? 'text-rose-300' : tt.net > 0 ? 'text-emerald-300' : ''} />
        </div>
      )}

      <div key={view} className="page-in space-y-3">
        {view === 'daily' && <DailyList onDay={openDay} />}
        {view === 'calendar' && (
          <>
            <CalendarGrid month={focusMonth} onMonth={setFocusMonth} onDay={openDay} />
            <p className="pb-2 text-center text-xs text-faint">Tap any day to see, change or add entries. Swipe the calendar to change month.</p>
          </>
        )}
        {view === 'weekly' && <WeeksList month={focusMonth} onWeek={setRange} />}
        {view === 'monthly' && (
          <MonthsList
            year={year}
            onMonth={(m) => {
              setFocusMonth(m)
              setView('calendar')
            }}
          />
        )}
        {view === 'yearly' && (
          <YearsList
            onYear={(y) => {
              setFocusMonth(y === t.slice(0, 4) ? monthKey(t) : `${y}-12`)
              setView('monthly')
            }}
          />
        )}
      </div>

      <DaySheet range={range} onClose={() => setRange(null)} />
    </div>
  )
}

function Sum({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0 px-1">
      <div className="text-xs text-muted">{label}</div>
      <div className={`figure truncate text-[clamp(14px,4vw,19px)] ${className}`}>{value}</div>
    </div>
  )
}

function DailyList({ onDay }: { onDay: (d: string) => void }) {
  const data = useData()
  const { deleteTx } = useActions()
  const { openEditor, focusMonth } = useUI()
  const [q, setQ] = useState('')
  const [type, setType] = useState<TxType | 'all'>('all')
  const [cat, setCat] = useState<string>('all')
  // type and category filters fold away behind one button; they stay open while one is set
  const [showFilters, setShowFilters] = useState(false)
  const activeFilters = (type !== 'all' ? 1 : 0) + (cat !== 'all' ? 1 : 0)
  const filtersOpen = showFilters || activeFilters > 0
  const idx = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const accIdx = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return data.transactions
      .filter((t) => inRange(t, monthStart(focusMonth), monthEnd(focusMonth)))
      .filter((t) => type === 'all' || t.type === type)
      .filter((t) => cat === 'all' || inCats(t.categoryId, [cat], idx))
      .filter((t) => !s || t.note.toLowerCase().includes(s) || (idx.get(t.categoryId ?? '')?.name.toLowerCase().includes(s) ?? false) || String(t.amount).includes(s))
      .sort(sortTx)
  }, [data.transactions, focusMonth, type, cat, q, idx])

  const groups = useMemo(() => {
    const g: { date: string; items: typeof list }[] = []
    for (const t of list) {
      const last = g[g.length - 1]
      if (last && last.date === t.date) last.items.push(t)
      else g.push({ date: t.date, items: [t] })
    }
    return g
  }, [list])
  const tt = totals(list)
  const parents = data.categories.filter((c) => !c.parentId)

  return (
    <div className="space-y-3">
      <div className="glass grid grid-cols-3 rounded-2xl px-1 py-3 text-center">
        <Sum label="Income" value={money(tt.income)} className="text-emerald-300" />
        <Sum label="Expenses" value={money(tt.expense)} className="text-rose-300" />
        <Sum label="Total" value={money(tt.net, true)} className={tt.net < 0 ? 'text-rose-300' : tt.net > 0 ? 'text-emerald-300' : ''} />
      </div>
      <div className="glass flex items-center gap-2 rounded-2xl px-4 py-1">
        <Search size={16} className="text-white/40" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes, categories, amounts" aria-label="Search entries" className="w-full bg-transparent py-2.5 outline-none placeholder:text-white/35" />
        <Press
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={filtersOpen}
          aria-label={activeFilters ? `Filters, ${activeFilters} on` : 'Filters'}
          className={`-mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs ${activeFilters ? 'bg-cyan-300/15 text-cyan-200' : 'text-white/60'}`}
        >
          <SlidersHorizontal size={16} />
          {activeFilters > 0 && <span className="figure">{activeFilters}</span>}
        </Press>
      </div>
      {filtersOpen && (
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(['all', 'expense', 'income', 'transfer', 'adjustment'] as const).map((v) => (
          <Press key={v} onClick={() => setType(v)} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-xs capitalize ${type === v ? 'bg-white text-black' : 'bg-white/6 text-white/70'}`}>
            {v === 'all' ? 'All' : v}
          </Press>
        ))}
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="min-h-11 shrink-0 rounded-full border-0 bg-white/6 px-4 text-xs outline-none" aria-label="Category filter">
          <option value="all">All categories</option>
          {parents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        {activeFilters > 0 && (
          <Press
            onClick={() => {
              setType('all')
              setCat('all')
              setShowFilters(false)
            }}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-xs text-cyan-200"
          >
            Clear
          </Press>
        )}
      </div>
      )}
      {groups.length === 0 && (
        <Tile>
          <Empty>No entries match.</Empty>
        </Tile>
      )}
      {groups.map((g, i) => {
        const spent = g.items.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0)
        return (
          <Tile key={g.date} delay={Math.min(i, 8) * 0.03} tilt={false} className="!p-3">
            <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-1">
              <button type="button" onClick={() => onDay(g.date)} className="text-sm font-semibold hover:text-cyan-200">
                {fmtDay(g.date)}
              </button>
              <span className="flex items-center gap-2">
                {spent > 0 && <span className="figure text-xs text-muted">{money(spent)} spent</span>}
                <Press onClick={() => openEditor(null, 'expense', g.date)} className="grid h-11 w-11 place-items-center rounded-full bg-white/[.06] text-white/70" aria-label={`Add on ${fmtDay(g.date)}`}>
                  <Plus size={18} />
                </Press>
              </span>
            </div>
            {g.items.map((t) => (
              <TxRow key={t.id} t={t} cat={idx.get(t.categoryId ?? '')} acc={accIdx.get(t.accountId)} toAcc={accIdx.get(t.toAccountId ?? '')} onOpen={() => openEditor(t)} onDelete={() => deleteTx(t.id)} />
            ))}
          </Tile>
        )
      })}
      {list.length > 0 && <p className="pb-2 text-center text-xs text-faint">Swipe a row left to delete. Tap to edit.</p>}
    </div>
  )
}
