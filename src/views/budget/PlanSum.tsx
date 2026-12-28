import { Check, Pencil } from 'lucide-react'
import { useActions } from '../../lib/store'
import { planSum } from '../../lib/calc'
import { money } from '../../lib/format'
import type { MonthlyPlan } from '../../lib/types'
import { Bar, Empty, Press } from '../../components/ui'

/** the monthly plan as one sum: salary, minus each expense set aside, is what's left in hand */
export function PlanSum({ plan, spent, spentTotal, onEdit }: { plan: MonthlyPlan; spent: Map<string, number>; spentTotal: number; onEdit: () => void }) {
  const { setPlan } = useActions()
  const s = planSum(plan)
  const short = s.left < 0
  const toggle = (id: string) => setPlan({ ...plan, lines: plan.lines.map((l) => (l.id === id ? { ...l, skip: l.skip ? undefined : true } : l)) })

  if (plan.salary === 0 && s.lines.every((l) => l.amount === 0) && s.savings === 0) return <Empty>Tap Edit to enter your salary and the expenses you plan for.</Empty>

  return (
    <div className="text-sm">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="font-semibold">Monthly salary</span>
        <span className="figure shrink-0 text-base">{money(plan.salary)}</span>
      </div>
      <p className="mb-1 text-xs text-faint">Ticked expenses are set aside. Untick one to see what you'd have without it.</p>
      <ul>
        {s.lines.map((l) => {
          const used = spent.get(l.id) ?? 0
          return (
            <li key={l.id} className="border-t border-white/8">
              <button type="button" role="checkbox" aria-checked={l.on} aria-label={`Set aside ${l.label}, ${money(l.amount)}`} onClick={() => toggle(l.id)} className="flex min-h-12 w-full items-start gap-3 py-2.5 text-left">
                <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${l.on ? 'border-cyan-300 bg-cyan-300 text-black' : 'border-white/35'}`}>
                  {l.on && <Check size={14} strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={`truncate ${l.on ? '' : 'text-white/60'}`}>{l.label}</span>
                    <span className={`figure shrink-0 ${l.on ? '' : 'text-white/60 line-through'}`}>{l.on ? money(-l.amount) : money(l.amount)}</span>
                  </span>
                  {(l.amount > 0 || used > 0) && (
                    <>
                      <span className={`mb-1.5 block text-xs ${used > l.amount ? 'text-rose-300' : 'text-faint'}`}>
                        {used > l.amount ? `${money(used)} spent, ${money(used - l.amount)} over the plan` : `${money(used)} spent, ${money(l.amount - used)} to go`}
                      </span>
                      <Bar value={l.amount ? used / l.amount : 2} className="!h-1.5" />
                    </>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <Press onClick={onEdit} className="my-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 text-sm text-white/80">
        <Pencil size={14} className="text-cyan-300" /> Add or change expenses
      </Press>
      <div className="border-t border-white/25 pt-2">
        <div className="flex min-h-9 items-center justify-between gap-3 text-muted">
          <span>Set aside in total</span>
          <span className="figure shrink-0">{money(-s.aside)}</span>
        </div>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <span className="text-base font-semibold">{short ? 'Short by' : 'Left in hand'}</span>
          <span className={`figure shrink-0 text-[clamp(1.5rem,7.5vw,1.875rem)] ${short ? 'text-rose-300' : 'text-cyan-200'}`}>{money(Math.abs(s.left))}</span>
        </div>
        {s.savings > 0 && (
          <>
            <div className="flex min-h-9 items-center justify-between gap-3 text-muted">
              <span>Savings goal</span>
              <span className="figure shrink-0">{money(-s.savings)}</span>
            </div>
            <div className="flex min-h-9 items-center justify-between gap-3">
              <span>Left after savings</span>
              <span className={`figure shrink-0 ${s.afterSavings < 0 ? 'text-rose-300' : ''}`}>{money(s.afterSavings)}</span>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-faint">Spent in the month shown: {money(spentTotal)}. The sum above uses your planned amounts, not what you spent.</p>
    </div>
  )
}
