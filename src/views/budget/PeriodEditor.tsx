import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { bufferOf, DEFAULT_BUFFER, followsBalance, periodStats } from '../../lib/period'
import { addDays, today } from '../../lib/dates'
import { money, uid } from '../../lib/format'
import type { BudgetLine, PeriodBudget } from '../../lib/types'
import { Press, Segmented, Sheet } from '../../components/ui'
import { CatPicker } from './CatPicker'

export function PeriodEditor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: PeriodBudget | null }) {
  const data = useData()
  const { savePeriod, deletePeriod, toast } = useActions()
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
                    {money(preview.remaining)} · {money(Math.max(0, preview.todayAllowance))}/day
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
