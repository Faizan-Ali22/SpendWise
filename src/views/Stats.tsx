import { useMemo, useState } from 'react'
import { AnimatePresence, m as motion } from 'framer-motion'
import { ArrowLeft, ChevronDown, TrendingDown, TrendingUp } from 'lucide-react'
import { useData } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { byCategory, dailySpend, inRange, sliceEntries, totals } from '../lib/calc'
import { addDays, daysInMonth, monthEnd, monthStart, shiftMonth, today } from '../lib/dates'
import { money, pct } from '../lib/format'
import { Bar, Empty, Press, Segmented, Tile } from '../components/ui'
import { Donut, DayBars } from '../components/charts'
import { MonthSwitch } from '../components/MonthSwitch'
import { SliceEntries } from '../components/SliceEntries'

export function Stats() {
  const data = useData()
  const { focusMonth: m, setFocusMonth, openEditor } = useUI()
  const [kind, setKind] = useState<'expense' | 'income'>('expense')
  const [drill, setDrill] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)

  const txs = useMemo(() => data.transactions.filter((t) => inRange(t, monthStart(m), monthEnd(m))), [data.transactions, m])
  const prevM = shiftMonth(m, -1)
  const prev = useMemo(() => data.transactions.filter((t) => inRange(t, monthStart(prevM), monthEnd(prevM))), [data.transactions, prevM])
  const tt = totals(txs)
  const slices = byCategory(txs, data.categories, kind, drill ?? undefined)
  const prevSlices = new Map(byCategory(prev, data.categories, kind, drill ?? undefined).map((s) => [s.id, s.value]))
  const sum = slices.reduce((s, x) => s + x.value, 0)
  const days = dailySpend(txs, monthStart(m), daysInMonth(m), addDays)
  const hasKids = (id: string) => data.categories.some((c) => c.parentId === id)
  const drillCat = data.categories.find((c) => c.id === drill)
  const t = today()
  const elapsed = m === t.slice(0, 7) ? Number(t.slice(8)) : m < t.slice(0, 7) ? daysInMonth(m) : 0
  const plan = data.plan
  const salaryShare = plan.salary > 0 ? tt.expense / plan.salary : 0
  const catIdx = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const accIdx = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])
  // a sub category, or a category with none, opens its entries; a category with sub categories opens those instead
  const opensEntries = (id: string) => !!drill || !hasKids(id)
  const open = picked && opensEntries(picked) ? picked : null
  const entryDays = open ? sliceEntries(txs, data.categories, kind, open, drill ?? undefined) : []
  const lastEntry = entryDays.length ? entryDays[entryDays.length - 1].date : monthStart(m)
  const thisMonth = t.slice(0, 7)
  // the chart runs to today in the current month (or the last entry if it's later), else to the month's end
  const chartEnd = m === thisMonth ? (lastEntry > t ? lastEntry : t) : monthEnd(m)

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
        <MonthSwitch
          value={m}
          onChange={(v) => {
            setFocusMonth(v)
            setPicked(null)
          }}
        />
        <Segmented
          id="statkind"
          className="w-56"
          value={kind}
          onChange={(v) => {
            setKind(v)
            setDrill(null)
            setPicked(null)
          }}
          options={[
            { value: 'expense', label: 'Spending' },
            { value: 'income', label: 'Income' },
          ]}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3 md:col-span-2">
        <Tile className="!p-3 sm:!p-4">
          <div className="tile-label">In</div>
          <div className="figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)] text-emerald-300 md:text-2xl">{money(tt.income)}</div>
        </Tile>
        <Tile className="!p-3 sm:!p-4" delay={0.05}>
          <div className="tile-label">Out</div>
          <div className="figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)] md:text-2xl">{money(tt.expense)}</div>
        </Tile>
        <Tile className="!p-3 sm:!p-4" delay={0.1}>
          <div className="tile-label">Saved</div>
          <div className={`figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)] md:text-2xl ${tt.net < 0 ? 'text-rose-300' : 'text-cyan-200'}`}>{money(tt.net, true)}</div>
          {tt.income > 0 && <div className="text-xs text-muted">{pct(tt.net / tt.income)} of income</div>}
        </Tile>
      </div>

      <Tile delay={0.1} tilt={false}>
        <div className="mb-2 flex items-center justify-between">
          <AnimatePresence mode="wait">
            {drill ? (
              <motion.div key="d" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <Press onClick={() => (setDrill(null), setPicked(null))} className="flex items-center gap-1 text-sm text-cyan-200">
                  <ArrowLeft size={14} /> {drillCat?.icon} {drillCat?.name}
                </Press>
              </motion.div>
            ) : (
              <motion.span key="t" className="tile-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                By category
              </motion.span>
            )}
          </AnimatePresence>
          {kind === 'expense' && plan.salary > 0 && !drill && <span className="text-xs text-muted">{pct(salaryShare)} of salary</span>}
        </div>
        {slices.length ? (
          <>
            <Donut data={slices} picked={picked} onPick={setPicked} />
            <div className="mt-4 space-y-1">
              {slices.map((s) => {
                const before = prevSlices.get(s.id) ?? 0
                const delta = s.value - before
                const canDrill = !drill && hasKids(s.id)
                const expanded = open === s.id
                return (
                  <div key={s.id}>
                    <Press
                      onClick={() => (canDrill ? (setDrill(s.id), setPicked(null)) : setPicked(picked === s.id ? null : s.id))}
                      className={`w-full rounded-2xl px-3 py-2.5 text-left ${picked === s.id ? 'bg-white/8' : ''}`}
                      whileHover={{ scale: 1.01 }}
                      aria-expanded={canDrill ? undefined : expanded}
                      aria-controls={canDrill ? undefined : `entries-${s.id}`}
                    >
                      <div className="mb-1.5 flex items-center gap-2 text-sm">
                        <span>{s.icon}</span>
                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                        <span className="figure whitespace-nowrap">{money(s.value)}</span>
                        <span className="w-10 shrink-0 text-right text-xs text-faint">{pct(s.value / sum)}</span>
                      </div>
                      <Bar value={s.value / slices[0].value} color={`linear-gradient(90deg, ${s.color}99, ${s.color})`} />
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                        {before > 0 && Math.abs(delta) >= 1 ? (
                          <span className={`flex items-center gap-1 whitespace-nowrap ${(delta > 0) === (kind === 'expense') ? 'text-rose-300' : 'text-emerald-300'}`}>
                            {delta > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                            {money(Math.abs(delta))} {delta > 0 ? 'more' : 'less'}
                          </span>
                        ) : <span />}
                        {canDrill ? (
                          <span className="whitespace-nowrap text-xs text-faint">Tap for breakdown</span>
                        ) : (
                          <span className={`flex items-center gap-1 whitespace-nowrap text-xs ${expanded ? 'text-cyan-200' : 'text-faint'}`}>
                            {expanded ? 'Hide entries' : 'See entries'}
                            <ChevronDown size={12} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                          </span>
                        )}
                      </div>
                    </Press>
                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          key="entries"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                          className="overflow-hidden"
                        >
                          <SliceEntries
                            id={`entries-${s.id}`}
                            days={entryDays}
                            color={s.color}
                            kind={kind}
                            start={monthStart(m)}
                            end={chartEnd}
                            cats={catIdx}
                            accounts={accIdx}
                            onOpen={(tx) => openEditor(tx)}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
            <p className="mt-2 text-center text-xs text-faint">"More" and "less" compare with the month before. Transfers and balance adjustments are left out.</p>
          </>
        ) : (
          <Empty>No {kind === 'expense' ? 'spending' : 'income'} this month.</Empty>
        )}
      </Tile>

      <div className="grid content-start gap-3 md:gap-4">
        <Tile delay={0.15} tilt={false}>
          <div className="tile-label mb-2">Spending per day</div>
          <DayBars data={days} todayIso={t} />
          {elapsed > 0 && (
            <div className="mt-3 flex justify-between text-sm">
              <span className="text-muted">Daily average</span>
              <span className="figure">{money(tt.expense / elapsed)}</span>
            </div>
          )}
        </Tile>
        {kind === 'expense' && (
          <Tile delay={0.2}>
            <div className="tile-label mb-3">Fixed vs everyday</div>
            {(() => {
              const fixedIds = ['family', 'subs']
              const all = byCategory(txs, data.categories, 'expense')
              const fixed = all.filter((s) => fixedIds.includes(s.id)).reduce((a, b) => a + b.value, 0)
              const oneoff = all.filter((s) => s.id === 'oneoff').reduce((a, b) => a + b.value, 0)
              const daily = tt.expense - fixed - oneoff
              const rows = [
                { l: 'Bills, family & subscriptions', v: fixed, c: '#60a5fa' },
                { l: 'Everyday (food, commute, misc)', v: daily, c: '#fb923c' },
                { l: 'One-off purchases & fees', v: oneoff, c: '#facc15' },
              ]
              return (
                <div className="space-y-3">
                  {rows.map((r) => (
                    <div key={r.l}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-muted">{r.l}</span>
                        <span className="figure">{money(r.v)}</span>
                      </div>
                      <Bar value={tt.expense ? r.v / tt.expense : 0} color={r.c} />
                    </div>
                  ))}
                </div>
              )
            })()}
          </Tile>
        )}
      </div>
    </div>
  )
}
