import { useMemo, useState } from 'react'
import { Lock, Pencil, Plus } from 'lucide-react'
import { useActions, useData } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { dailySpend, inRange, lineSpending, totals } from '../lib/calc'
import { activePeriod, periodStats } from '../lib/period'
import { addDays, diffDays, fmtShort, monthEnd, monthStart, today } from '../lib/dates'
import { money, plural } from '../lib/format'
import type { PeriodBudget } from '../lib/types'
import { Bar, Empty, Press, Ring, ringLabel, Segmented, Tile } from '../components/ui'
import { DayBars } from '../components/charts'
import { MonthSwitch } from '../components/MonthSwitch'
import { PeriodEditor } from './budget/PeriodEditor'
import { PlanEditor } from './budget/PlanEditor'
import { PlanSum } from './budget/PlanSum'
import { SetAsideList } from './budget/SetAsideList'

export function Budget() {
  const data = useData()
  const { setPlan } = useActions()
  const { focusMonth: m, setFocusMonth } = useUI()
  const [editP, setEditP] = useState<PeriodBudget | null | undefined>(undefined)
  const [planOpen, setPlanOpen] = useState(false)
  const t = today()
  const period = activePeriod(data)
  const ps = period ? periodStats(period, data) : null
  const others = [...data.periodBudgets].filter((p) => p.id !== period?.id).sort((a, b) => b.start.localeCompare(a.start))

  const plan = data.plan
  const key = plan.active
  const monthTx = useMemo(() => data.transactions.filter((x) => inRange(x, monthStart(m), monthEnd(m))), [data.transactions, m])
  const mt = totals(monthTx)
  const spendLines = plan.lines.filter((l) => !l.savings).map((l) => ({ id: l.id, label: l.label, categoryIds: l.categoryIds, catchAll: l.catchAll, amount: l[key] }))
  const planSpent = lineSpending(spendLines, monthTx, data.categories)

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      <div className="space-y-3">
        {/* period budget */}
        <div className="flex items-center justify-between">
          <h2 className="figure text-xl">Budget until payday</h2>
          <Press onClick={() => setEditP(null)} className="liquid flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold">
            <Plus size={14} /> New
          </Press>
        </div>
        {period && ps ? (
          <>
            <Tile liquid onClick={() => setEditP(period)}>
              <div className="flex items-center gap-3 sm:gap-4">
                <Ring
                  value={ps.total > 0 ? Math.max(0, ps.remaining) / ps.total : 0}
                  time={ps.state === 'live' && ps.span > 0 ? ps.daysLeft / ps.span : undefined}
                  size={120}
                  stroke={12}
                  className="h-[104px] w-[104px] sm:h-[120px] sm:w-[120px]"
                  label={ringLabel(ps)}
                >
                  {ps.live ? (
                    <div>
                      <div className="figure text-xl leading-tight">{ps.daysLeft}</div>
                      <div className="text-xs text-muted">{ps.daysLeft === 1 ? 'day left' : 'days left'}</div>
                    </div>
                  ) : (
                    <div>
                      <div className="figure whitespace-nowrap text-[clamp(.95rem,4.4vw,1.25rem)]">{money(ps.remaining)}</div>
                      <div className="text-xs text-muted">left</div>
                    </div>
                  )}
                </Ring>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{period.name}</span>
                    <Pencil size={12} className="text-white/40" />
                  </div>
                  <div className="text-xs text-muted">
                    {fmtShort(period.start)} to {fmtShort(period.end)}
                    {!ps.live && ` · ${ps.state === 'live' ? `${plural(ps.daysLeft, 'day', 'days')} left` : ps.state}`}
                  </div>
                  {ps.state === 'live' && (
                    <div className="rounded-xl bg-white/8 px-2.5 py-1.5 text-xs">
                      You can spend <span className="figure text-base text-cyan-200">{money(Math.max(0, ps.todayAllowance))}</span> a day
                      {ps.live && <span className="block text-muted">
                        What you have now, minus {money(ps.buffer)} emergency
                        {ps.kept > 0 && ` and ${money(ps.kept)} kept for what's still to pay`}, over the days left
                      </span>}
                    </div>
                  )}
                  <div className="text-xs text-muted">
                    Spent so far: <span className="figure text-white/85">{money(ps.spent)}</span>
                    {!ps.live && ` of ${money(ps.total)}`}
                  </div>
                </div>
              </div>
            </Tile>
            <Tile delay={0.05}>
              <div className="tile-label">Your budget, part by part</div>
              <p className="mb-4 mt-1 text-xs text-faint">Spent so far / the most to spend{ps.state === 'live' ? ` until ${fmtShort(period.end)}` : ''}</p>
              <div className="space-y-3.5">
                {ps.lines.map((l) => {
                  const s = ps.perLine.get(l.id) ?? 0
                  return (
                    <div key={l.id}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5">
                          {l.fixed && <Lock size={12} className="text-cyan-300" />}
                          {l.label}
                        </span>
                        <span>
                          <span className="figure">{money(s)}</span>
                          <span className="text-faint"> / {money(l.amount)}</span>
                        </span>
                      </div>
                      <Bar value={l.amount ? s / l.amount : s > 0 ? 2 : 0} />
                      {s > l.amount && <div className="mt-1 text-xs text-rose-300">{money(s - l.amount)} over</div>}
                    </div>
                  )
                })}
              </div>
            </Tile>
            <Tile delay={0.1} tilt={false}>
              <div className="tile-label mb-2">Each day vs your daily limit</div>
              <DayBars data={dailySpend(ps.txs, period.start, ps.span, addDays)} todayIso={t} budgetPerDay={ps.state === 'live' ? Math.max(1, ps.todayAllowance) : ps.total / ps.span} height={100} />
            </Tile>
          </>
        ) : (
          <Tile>
            <Empty>No budget yet. Tap New to set one until your next payday.</Empty>
          </Tile>
        )}
        <SetAsideList />
        {others.length > 0 && (
          <div className="space-y-2">
            {others.map((p) => {
              const s = periodStats(p, data)
              return (
                <Tile key={p.id} className="!p-4" onClick={() => setEditP(p)}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {p.name} <span className="text-xs text-muted">· {fmtShort(p.start)} to {fmtShort(p.end)} ({diffDays(p.start, p.end) + 1} days)</span>
                    </span>
                    <span className={`figure ${s.remaining < 0 ? 'text-rose-300' : ''}`}>{money(s.remaining)} left</span>
                  </div>
                </Tile>
              )
            })}
          </div>
        )}
      </div>

      {/* monthly plan */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="figure text-xl">Monthly plan</h2>
          <Press onClick={() => setPlanOpen(true)} className="liquid flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold">
            <Pencil size={13} /> Edit
          </Press>
        </div>
        <p className="text-xs text-faint">Your salary, minus the expenses you set aside, is what you're left with in hand.</p>
        <div className="flex flex-wrap items-center gap-2">
          <MonthSwitch value={m} onChange={setFocusMonth} />
          <Segmented
            id="plan"
            className="min-w-48 flex-1"
            value={plan.active}
            onChange={(v) => setPlan({ ...plan, active: v })}
            options={[
              { value: 'a', label: plan.nameA },
              { value: 'b', label: plan.nameB },
            ]}
          />
        </div>
        <Tile delay={0.05}>
          <PlanSum plan={plan} spent={planSpent} spentTotal={mt.expense} onEdit={() => setPlanOpen(true)} />
        </Tile>
      </div>

      <PeriodEditor key={editP === undefined ? 'closed' : editP?.id ?? 'new'} open={editP !== undefined} onClose={() => setEditP(undefined)} initial={editP ?? null} />
      <PlanEditor open={planOpen} onClose={() => setPlanOpen(false)} />
    </div>
  )
}
