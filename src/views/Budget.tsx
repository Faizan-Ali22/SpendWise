import { useMemo, useState } from 'react'
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { dailySpend, inRange, lineSpending, totals } from '../lib/calc'
import { activePeriod, bufferOf, DEFAULT_BUFFER, followsBalance, periodStats } from '../lib/period'
import { addDays, diffDays, fmtShort, monthEnd, monthStart, today } from '../lib/dates'
import { money, pct, uid } from '../lib/format'
import type { BudgetLine, MonthlyPlan, PeriodBudget, PlanLine } from '../lib/types'
import { Bar, Empty, Press, Ring, Segmented, Sheet, Tile } from '../components/ui'
import { DayBars } from '../components/charts'
import { MonthSwitch } from '../components/MonthSwitch'

function CatPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data } = useStore()
  return (
    <div className="flex flex-wrap gap-1.5">
      {data.categories
        .filter((c) => c.kind === 'expense')
        .map((c) => {
          const on = value.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(on ? value.filter((x) => x !== c.id) : [...value, c.id])}
              className={`rounded-full px-2.5 py-1 text-[11px] ${on ? 'bg-white text-black' : 'bg-white/6 text-white/60'} ${c.parentId ? 'italic' : ''}`}
            >
              {c.icon} {c.name}
            </button>
          )
        })}
    </div>
  )
}

function PeriodEditor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: PeriodBudget | null }) {
  const { data, savePeriod, deletePeriod, toast } = useStore()
  const t = today()
  const [p, setP] = useState<PeriodBudget>(() =>
    initial ? structuredClone(initial) : { id: uid(), name: 'Until payday', start: t, end: addDays(t, 14), lines: [{ id: uid(), label: 'Everything', categoryIds: [], catchAll: true, amount: 0 }] },
  )
  const setLine = (id: string, patch: Partial<BudgetLine>) => setP({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) })
  const total = p.lines.reduce((s, l) => s + l.amount, 0)
  const follow = followsBalance(p)
  const preview = periodStats(p, data)
  const runningNow = p.start <= t && p.end >= t
  return (
    <Sheet open={open} onClose={onClose} title={initial ? 'Edit budget' : 'New budget'}>
      <div className="space-y-3">
        <input className="field" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="Name" />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-muted">
            From
            <input type="date" className="field mt-1" value={p.start} onChange={(e) => setP({ ...p, start: e.target.value })} />
          </label>
          <label className="text-xs text-muted">
            To
            <input type="date" className="field mt-1" value={p.end} onChange={(e) => setP({ ...p, end: e.target.value })} />
          </label>
        </div>
        <div className="rounded-2xl bg-white/[.04] p-3">
          <div className="mb-2 text-xs text-muted">How much is the budget?</div>
          <Segmented
            id="budget-mode"
            value={follow ? 'live' : 'fixed'}
            onChange={(v) => setP({ ...p, fixedTotal: v === 'fixed' ? true : undefined, buffer: v === 'live' ? bufferOf(p) : p.buffer })}
            options={[
              { value: 'live', label: 'What I have left' },
              { value: 'fixed', label: 'Fixed amount' },
            ]}
          />
          {follow ? (
            <div className="mt-3 space-y-2">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>Minimum emergency</span>
                <input
                  className="field !w-28 !py-2 text-right"
                  inputMode="numeric"
                  value={p.buffer ?? DEFAULT_BUFFER}
                  onChange={(e) => setP({ ...p, buffer: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })}
                />
              </label>
              <p className="text-[11px] leading-relaxed text-faint">
                Money you never go below. The budget is everything you own minus this, and it updates by itself whenever you add an entry or change a balance. You get a warning before an entry takes you under it. Bills stay kept aside. The other lines grow or shrink in the same proportion as the amounts you set, unless you tick Keep this amount.
              </p>
              {runningNow && (
                <div className="flex justify-between rounded-xl bg-white/6 px-3 py-2 text-sm">
                  <span className="text-muted">Left right now</span>
                  <span className="figure">
                    {money(preview.remaining)} · {money(Math.max(0, preview.perDay))}/day
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-faint">The budget is the total of the lines below and stays the same.</p>
          )}
        </div>
        {p.lines.map((l) => (
          <div key={l.id} className="rounded-2xl bg-white/[.04] p-3">
            <div className="mb-2 flex gap-2">
              <input className="field !py-2" value={l.label} onChange={(e) => setLine(l.id, { label: e.target.value })} />
              <input className="field !w-28 !py-2 text-right" inputMode="numeric" value={l.amount || ''} placeholder="0" onChange={(e) => setLine(l.id, { amount: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 })} />
              <button type="button" className="px-1 text-rose-300" onClick={() => setP({ ...p, lines: p.lines.filter((x) => x.id !== l.id) })} aria-label="Remove line">
                <Trash2 size={16} />
              </button>
            </div>
            <div className="mb-2 flex gap-3 text-xs text-muted">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!l.fixed} onChange={(e) => setLine(l.id, { fixed: e.target.checked })} /> Fixed bill (keep aside)
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!l.catchAll} onChange={(e) => setLine(l.id, { catchAll: e.target.checked, categoryIds: e.target.checked ? [] : l.categoryIds })} /> Everything else
              </label>
              {follow && !l.fixed && (
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={!!l.keep} onChange={(e) => setLine(l.id, { keep: e.target.checked })} /> Keep this amount
                </label>
              )}
            </div>
            {follow && runningNow && !l.fixed && !l.keep && (
              <div className="mb-2 text-[11px] text-cyan-200/80">Right now: {money(preview.lines.find((x) => x.id === l.id)?.amount ?? 0)}</div>
            )}
            {!l.catchAll && <CatPicker value={l.categoryIds} onChange={(v) => setLine(l.id, { categoryIds: v })} />}
          </div>
        ))}
        <Press onClick={() => setP({ ...p, lines: [...p.lines, { id: uid(), label: 'New line', categoryIds: [], amount: 0 }] })} className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 py-3 text-sm text-muted">
          <Plus size={16} /> Add line
        </Press>
        <div className="flex justify-between px-1 text-sm">
          <span className="text-muted">{follow && runningNow ? 'Budget right now' : 'Total'}</span>
          <span className="figure">{money(follow && runningNow ? preview.total : total)}</span>
        </div>
        <div className="flex gap-2">
          {initial && (
            <Press
              onClick={() => {
                deletePeriod(initial.id)
                onClose()
              }}
              className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"
              aria-label="Delete budget"
            >
              <Trash2 size={18} />
            </Press>
          )}
          <Press
            onClick={() => {
              if (p.end < p.start) return toast('End date is before start date')
              savePeriod(p)
              toast('Budget saved')
              onClose()
            }}
            className="h-12 flex-1 rounded-2xl bg-white font-bold text-black"
          >
            Save
          </Press>
        </div>
      </div>
    </Sheet>
  )
}

function PlanEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setPlan, toast } = useStore()
  const [p, setP] = useState<MonthlyPlan>(data.plan)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setP(structuredClone(data.plan))
  }
  const setLine = (id: string, patch: Partial<PlanLine>) => setP({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) })
  const n = (s: string) => Number(s.replace(/[^0-9.]/g, '')) || 0
  const sumA = p.lines.reduce((s, l) => s + l.a, 0)
  const sumB = p.lines.reduce((s, l) => s + l.b, 0)
  return (
    <Sheet open={open} onClose={onClose} title="Monthly plan">
      <div className="space-y-3">
        <label className="block text-xs text-muted">
          Monthly salary
          <input className="field mt-1" inputMode="numeric" value={p.salary || ''} onChange={(e) => setP({ ...p, salary: n(e.target.value) })} />
        </label>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,5rem)_minmax(0,5rem)_1.25rem] items-center gap-2 text-xs">
          <span />
          <input className="field !px-2 !py-1.5 text-center" value={p.nameA} onChange={(e) => setP({ ...p, nameA: e.target.value })} />
          <input className="field !px-2 !py-1.5 text-center" value={p.nameB} onChange={(e) => setP({ ...p, nameB: e.target.value })} />
          <span />
          {p.lines.map((l) => (
            <div key={l.id} className="contents">
              <input className="field !py-2 text-sm" value={l.label} onChange={(e) => setLine(l.id, { label: e.target.value })} />
              <input className="field !px-2 !py-2 text-right text-sm" inputMode="numeric" value={l.a || ''} placeholder="0" onChange={(e) => setLine(l.id, { a: n(e.target.value) })} />
              <input className="field !px-2 !py-2 text-right text-sm" inputMode="numeric" value={l.b || ''} placeholder="0" onChange={(e) => setLine(l.id, { b: n(e.target.value) })} />
              <button type="button" className="text-rose-300" onClick={() => setP({ ...p, lines: p.lines.filter((x) => x.id !== l.id) })} aria-label="Remove">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <span className="text-muted">Total</span>
          <span className={`figure text-center ${sumA > p.salary ? 'text-rose-300' : ''}`}>{money(sumA)}</span>
          <span className={`figure text-center ${sumB > p.salary ? 'text-rose-300' : ''}`}>{money(sumB)}</span>
          <span />
        </div>
        <Press onClick={() => setP({ ...p, lines: [...p.lines, { id: uid(), label: 'New line', categoryIds: [], a: 0, b: 0 }] })} className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 py-3 text-sm text-muted">
          <Plus size={16} /> Add line
        </Press>
        <details className="rounded-2xl bg-white/[.04] p-3 text-sm">
          <summary className="cursor-pointer text-muted">Which categories count toward each line</summary>
          <div className="mt-3 space-y-3">
            {p.lines.map((l) => (
              <div key={l.id}>
                <div className="mb-1 flex items-center gap-3 text-xs">
                  <span className="font-semibold">{l.label}</span>
                  <label className="flex items-center gap-1 text-muted">
                    <input type="checkbox" checked={!!l.catchAll} onChange={(e) => setLine(l.id, { catchAll: e.target.checked, savings: false })} /> everything else
                  </label>
                  <label className="flex items-center gap-1 text-muted">
                    <input type="checkbox" checked={!!l.savings} onChange={(e) => setLine(l.id, { savings: e.target.checked, catchAll: false, categoryIds: [] })} /> savings goal
                  </label>
                </div>
                {!l.catchAll && !l.savings && <CatPicker value={l.categoryIds} onChange={(v) => setLine(l.id, { categoryIds: v })} />}
              </div>
            ))}
          </div>
        </details>
        <Press
          onClick={() => {
            setPlan(p)
            toast('Plan saved')
            onClose()
          }}
          className="h-12 w-full rounded-2xl bg-white font-bold text-black"
        >
          Save
        </Press>
      </div>
    </Sheet>
  )
}

export function Budget() {
  const { data, setPlan } = useStore()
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
  const planTotal = plan.lines.reduce((s, l) => s + l[key], 0)

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      {/* period budget */}
      <div className="space-y-3">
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
                <Ring value={ps.total ? Math.max(0, ps.remaining) / ps.total : 0} size={window.innerWidth < 400 ? 104 : 120} stroke={window.innerWidth < 400 ? 10 : 12}>
                  <div>
                    <div className="figure whitespace-nowrap text-[clamp(.95rem,4.4vw,1.25rem)]">{money(ps.remaining)}</div>
                    <div className="text-[10px] text-muted">left</div>
                  </div>
                </Ring>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{period.name}</span>
                    <Pencil size={12} className="text-white/40" />
                  </div>
                  <div className="text-xs text-muted">
                    {fmtShort(period.start)} to {fmtShort(period.end)} · {ps.state === 'live' ? `${ps.daysLeft} days left` : ps.state}
                  </div>
                  <div className="text-sm">
                    Spent <span className="figure">{money(ps.spent)}</span> of {money(ps.total)}
                  </div>
                  {ps.live && <div className="text-[11px] text-muted">Follows what you have left · minimum emergency {money(ps.buffer)}</div>}
                  {ps.state === 'live' && (
                    <div className="rounded-xl bg-white/8 px-2.5 py-1.5 text-xs">
                      <span className="figure text-base text-cyan-200">{money(Math.max(0, ps.perDay))}</span> a day for everyday spending
                      {ps.reserved > 0 && <span className="text-muted"> ({money(ps.reserved)} kept for bills)</span>}
                    </div>
                  )}
                </div>
              </div>
            </Tile>
            <Tile delay={0.05}>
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
                      {s > l.amount && <div className="mt-1 text-[11px] text-rose-300">{money(s - l.amount)} over</div>}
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
          <div className="mb-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="tile-label">Salary</div>
              <div className="figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)]">{money(plan.salary)}</div>
            </div>
            <div>
              <div className="tile-label">Planned</div>
              <div className={`figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)] ${planTotal > plan.salary ? 'text-rose-300' : ''}`}>{money(planTotal)}</div>
            </div>
            <div>
              <div className="tile-label">Spent</div>
              <div className="figure mt-1 whitespace-nowrap text-[clamp(.8rem,3.8vw,1.125rem)]">{money(mt.expense)}</div>
            </div>
          </div>
          {plan.salary === 0 && planTotal === 0 ? (
            <Empty>Tap Edit to enter your salary and plan.</Empty>
          ) : (
            <div className="space-y-3.5">
              {plan.lines.map((l) => {
                const target = l[key]
                const s = l.savings ? Math.max(0, mt.net) : planSpent.get(l.id) ?? 0
                return (
                  <div key={l.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">
                        {l.savings ? '🏦 ' : ''}
                        {l.label}
                        <span className="ml-1.5 text-[11px] text-faint">{plan.salary ? pct(target / plan.salary) : ''}</span>
                      </span>
                      <span className="shrink-0">
                        <span className="figure">{money(s)}</span>
                        <span className="text-faint"> / {money(target)}</span>
                      </span>
                    </div>
                    <Bar value={target ? s / target : s > 0 ? 2 : 0} color={l.savings ? 'linear-gradient(90deg,#34d399,#22d3ee)' : undefined} />
                  </div>
                )
              })}
            </div>
          )}
          <p className="mt-4 text-[11px] text-faint">Savings shows what's left this month (income minus spending). Transfers and adjustments are left out.</p>
        </Tile>
      </div>

      <PeriodEditor key={editP === undefined ? 'closed' : editP?.id ?? 'new'} open={editP !== undefined} onClose={() => setEditP(undefined)} initial={editP ?? null} />
      <PlanEditor open={planOpen} onClose={() => setPlanOpen(false)} />
    </div>
  )
}
