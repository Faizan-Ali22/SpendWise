import { useMemo, useRef } from 'react'
import { m as motion, type PanInfo } from 'framer-motion'
import { ChevronRight, Repeat } from 'lucide-react'
import { useData } from '../lib/store'
import { catIndex, rootId, totals } from '../lib/calc'
import { addDays, fmtRange, monthEnd, monthKey, monthStart, shiftMonth, today, WD_SHORT, weekday } from '../lib/dates'
import { compact, money } from '../lib/format'
import { scheduledIn } from '../lib/recurring'
import type { Transaction } from '../lib/types'
import type { Range } from './DaySheet'

/** "Wednesday 3 December" for screen readers, instead of reading out 2026-12-03 */
const spokenDay = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
import { Tile } from './ui'

const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** first Sunday on or before the 1st, and how many cells the month needs */
function gridOf(month: string) {
  const first = monthStart(month)
  const start = addDays(first, -weekday(first))
  const last = monthEnd(month)
  const end = addDays(last, 6 - weekday(last))
  return { start, end }
}

interface DayAgg {
  income: number
  expense: number
  colors: string[]
}

export function CalendarGrid({ month, onMonth, onDay }: { month: string; onMonth: (m: string) => void; onDay: (d: string) => void }) {
  const data = useData()
  const t = today()
  const { start, end } = gridOf(month)
  const idx = useMemo(() => catIndex(data.categories), [data.categories])

  const days = useMemo(() => {
    const out: string[] = []
    for (let d = start; d <= end; d = addDays(d, 1)) out.push(d)
    return out
  }, [start, end])

  const agg = useMemo(() => {
    const m = new Map<string, DayAgg & { byCat: Map<string, number> }>()
    for (const x of data.transactions) {
      if (x.date < start || x.date > end) continue
      if (x.type !== 'income' && x.type !== 'expense') continue
      let a = m.get(x.date)
      if (!a) m.set(x.date, (a = { income: 0, expense: 0, colors: [], byCat: new Map() }))
      if (x.type === 'income') a.income += x.amount
      else a.expense += x.amount
      const root = rootId(x.categoryId, idx)
      a.byCat.set(root, (a.byCat.get(root) ?? 0) + x.amount)
    }
    for (const a of m.values()) a.colors = [...a.byCat.entries()].sort((p, q) => q[1] - p[1]).map(([id]) => idx.get(id)?.color ?? '#64748b')
    return m
  }, [data.transactions, start, end, idx])

  const planned = useMemo(() => new Set(scheduledIn(data.recurring, start, end, t).map((p) => p.date)), [data.recurring, start, end, t])
  const maxSpend = useMemo(() => {
    let mx = 0
    for (const [d, a] of agg) if (monthKey(d) === month) mx = Math.max(mx, a.expense)
    return mx
  }, [agg, month])

  // swipe sideways to change month; a swipe must not also count as a tap on a day
  const dragged = useRef(false)
  const prev = useRef(month)
  const dir = month > prev.current ? 1 : month < prev.current ? -1 : 0
  prev.current = month
  const end_ = (_: unknown, i: PanInfo) => {
    if (i.offset.x < -60 || i.velocity.x < -500) onMonth(shiftMonth(month, 1))
    else if (i.offset.x > 60 || i.velocity.x > 500) onMonth(shiftMonth(month, -1))
    setTimeout(() => (dragged.current = false), 60)
  }

  return (
    <Tile tilt={false} className="!p-2 sm:!p-3">
      <div className="grid grid-cols-7 gap-1 pb-1.5">
        {WD_SHORT.map((w, i) => (
          <div key={w} className={`text-center text-xs font-semibold ${i === 0 ? 'text-rose-300/70' : i === 6 ? 'text-cyan-300/70' : 'text-muted'}`}>
            {w}
          </div>
        ))}
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        dragSnapToOrigin
        onDragStart={() => (dragged.current = true)}
        onDragEnd={end_}
      >
        <motion.div key={month} initial={dir ? { opacity: 0, x: dir * 36 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }} className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const a = agg.get(d)
            const inMonth = monthKey(d) === month
            const isToday = d === t
            const heat = inMonth && a && a.expense > 0 && maxSpend > 0 ? 0.06 + 0.26 * (a.expense / maxSpend) : 0
            const dots = a?.colors ?? []
            const shown = dots.length > 3 ? dots.slice(0, 2) : dots
            const label = `${spokenDay(d)}${isToday ? ', today' : ''}${a ? `, in ${money(a.income)}, out ${money(a.expense)}` : ', nothing logged'}`
            return (
              <motion.button
                key={d}
                type="button"
                aria-label={label}
                aria-current={isToday ? 'date' : undefined}
                whileTap={{ scale: 0.92 }}
                onClick={() => !dragged.current && onDay(d)}
                className={`cal-cell relative flex min-w-0 flex-col rounded-xl p-1 text-left transition-colors sm:p-1.5 ${inMonth ? 'bg-white/[.035] hover:bg-white/[.08]' : 'opacity-35'} ${isToday ? 'ring-[1.5px] ring-cyan-300/80' : ''}`}
                style={heat ? { background: `linear-gradient(180deg, rgba(251,113,133,${heat * 0.55}), rgba(251,113,133,${heat}))` } : undefined}
              >
                <div className="flex items-center justify-between gap-0.5">
                  <span className={`cal-num grid place-items-center rounded-full font-semibold ${isToday ? 'bg-cyan-300 text-black' : ''}`}>{Number(d.slice(8))}</span>
                  <span className="flex shrink-0 items-center gap-[2px]">
                    {shown.map((c, i) => (
                      <span key={i} className="h-[5px] w-[5px] rounded-full" style={{ background: c }} />
                    ))}
                    {dots.length > 3 && <span className="text-[8px] leading-none text-white/60">+{dots.length - 2}</span>}
                  </span>
                </div>
                <span className="flex-1" />
                {planned.has(d) && <Repeat size={10} className="absolute bottom-1 left-1 text-cyan-300 sm:bottom-1.5 sm:left-1.5" aria-hidden />}
                {a && a.income > 0 && <span className="cal-fig text-emerald-300">{compact(a.income)}</span>}
                {a && a.expense > 0 && <span className="cal-fig text-rose-200">{compact(a.expense)}</span>}
              </motion.button>
            )
          })}
        </motion.div>
      </motion.div>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-1 pt-2.5 text-xs text-muted">
        <span>
          <span className="text-emerald-300">●</span> in
        </span>
        <span>
          <span className="text-rose-300">●</span> out, deeper red = more spent
        </span>
        <span className="flex items-center gap-1">
          <Repeat size={10} className="text-cyan-300" /> repeating bill due
        </span>
      </div>
    </Tile>
  )
}

/** one tappable line for a week, month or year */
function PeriodRow({ title, sub, txs, max, current, onClick }: { title: string; sub?: string; txs: Transaction[]; max: number; current?: boolean; onClick: () => void }) {
  const tt = totals(txs)
  const empty = !tt.income && !tt.expense
  return (
    <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={onClick} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-white/[.05] ${current ? 'bg-cyan-300/[.07] ring-1 ring-cyan-300/30' : ''}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className={`truncate font-semibold ${empty ? 'text-white/45' : ''}`}>
            {title}
            {sub && <span className="ml-1.5 text-xs font-normal text-cyan-300">{sub}</span>}
          </span>
          <span className={`figure shrink-0 ${empty ? 'text-white/30' : 'text-rose-200'}`}>{money(tt.expense)}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.06]">
          <motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${max ? (tt.expense / max) * 100 : 0}%` }} transition={{ type: 'spring', stiffness: 140, damping: 22 }} style={{ background: 'linear-gradient(90deg,#67e8f9,#fb7185)' }} />
        </div>
        {!empty && (
          <div className="mt-1.5 flex justify-between text-xs text-muted">
            <span>
              In <span className="figure text-emerald-300">{money(tt.income)}</span>
            </span>
            <span>
              Total <span className={`figure ${tt.net < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>{money(tt.net, true)}</span>
            </span>
          </div>
        )}
      </div>
      <ChevronRight size={16} className="shrink-0 text-white/30" />
    </motion.button>
  )
}

function expenseOf(txs: Transaction[]) {
  let s = 0
  for (const x of txs) if (x.type === 'expense') s += x.amount
  return s
}

export function WeeksList({ month, onWeek }: { month: string; onWeek: (r: Range) => void }) {
  const data = useData()
  const t = today()
  const { start, end } = gridOf(month)
  const weeks = useMemo(() => {
    const out: { r: Range; txs: Transaction[] }[] = []
    for (let s = start; s <= end; s = addDays(s, 7)) {
      const e = addDays(s, 6)
      out.push({ r: { start: s, end: e }, txs: data.transactions.filter((x) => x.date >= s && x.date <= e) })
    }
    return out.reverse()
  }, [data.transactions, start, end])
  const max = Math.max(0, ...weeks.map((w) => expenseOf(w.txs)))
  return (
    <Tile tilt={false} className="!p-2">
      {weeks.map((w) => (
        <PeriodRow key={w.r.start} title={fmtRange(w.r.start, w.r.end)} sub={t >= w.r.start && t <= w.r.end ? 'this week' : undefined} txs={w.txs} max={max} current={t >= w.r.start && t <= w.r.end} onClick={() => onWeek(w.r)} />
      ))}
    </Tile>
  )
}

export function MonthsList({ year, onMonth }: { year: string; onMonth: (m: string) => void }) {
  const data = useData()
  const cur = monthKey(today())
  const months = useMemo(() => {
    const out = Array.from({ length: 12 }, (_, i) => {
      const key = `${year}-${String(i + 1).padStart(2, '0')}`
      return { key, txs: data.transactions.filter((x) => x.date.startsWith(key)) }
    })
    return out.reverse()
  }, [data.transactions, year])
  const max = Math.max(0, ...months.map((m) => expenseOf(m.txs)))
  return (
    <Tile tilt={false} className="!p-2">
      {months.map((m) => (
        <PeriodRow key={m.key} title={LONG_MONTHS[Number(m.key.slice(5)) - 1]} sub={m.key === cur ? 'this month' : undefined} txs={m.txs} max={max} current={m.key === cur} onClick={() => onMonth(m.key)} />
      ))}
    </Tile>
  )
}

export function YearsList({ onYear }: { onYear: (y: string) => void }) {
  const data = useData()
  const cur = today().slice(0, 4)
  const years = useMemo(() => {
    const set = new Set<string>([cur])
    for (const x of data.transactions) set.add(x.date.slice(0, 4))
    return [...set].sort().reverse().map((y) => ({ y, txs: data.transactions.filter((x) => x.date.startsWith(y)) }))
  }, [data.transactions, cur])
  const max = Math.max(0, ...years.map((y) => expenseOf(y.txs)))
  return (
    <Tile tilt={false} className="!p-2">
      {years.map((y) => (
        <PeriodRow key={y.y} title={y.y} sub={y.y === cur ? 'this year' : undefined} txs={y.txs} max={max} current={y.y === cur} onClick={() => onYear(y.y)} />
      ))}
    </Tile>
  )
}

