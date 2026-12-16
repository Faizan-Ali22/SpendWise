import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { money, uid } from '../../lib/format'
import type { MonthlyPlan, PlanLine } from '../../lib/types'
import { Press, Sheet } from '../../components/ui'
import { CatPicker } from './CatPicker'

export function PlanEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useData()
  const { setPlan, toast } = useActions()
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
