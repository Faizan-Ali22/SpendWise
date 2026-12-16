import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { LAST_DAY } from '../../lib/recurring'
import { WEEKDAYS, today } from '../../lib/dates'
import { uid } from '../../lib/format'
import type { Category, Recurring } from '../../lib/types'
import { Press, Segmented, Sheet } from '../../components/ui'

export function RecurringSheet({ r, onClose }: { r: Recurring | null; onClose: () => void }) {
  const data = useData()
  const { saveRecurring, deleteRecurring, toast } = useActions()
  const exp = data.categories.find((c) => c.kind === 'expense' && !data.categories.some((k) => k.parentId === c.id))
  const [x, setX] = useState<Recurring>(
    () => r ?? { id: uid(), type: 'expense', amount: 0, categoryId: exp?.id ?? '', accountId: data.accounts[0]?.id ?? '', note: '', freq: 'monthly', dayOfMonth: 1, weekday: 0, startDate: today(), active: true },
  )
  const leafs = data.categories.filter((c) => c.kind === x.type && !data.categories.some((k) => k.parentId === c.id))
  const name = (c: Category) => {
    const p = data.categories.find((k) => k.id === c.parentId)
    return `${c.icon} ${p ? `${p.name} › ` : ''}${c.name}`
  }
  return (
    <Sheet open onClose={onClose} title={r ? 'Edit repeating entry' : 'New repeating entry'}>
      <div className="space-y-3">
        <Segmented
          id="rtype"
          value={x.type}
          onChange={(v) => setX({ ...x, type: v, categoryId: data.categories.find((c) => c.kind === v)?.id ?? '' })}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        <input className="field" placeholder="Name (e.g. Mobile package)" value={x.note} onChange={(e) => setX({ ...x, note: e.target.value })} />
        <input className="field" inputMode="decimal" placeholder="Amount" value={x.amount || ''} onChange={(e) => setX({ ...x, amount: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 })} />
        <select className="field" value={x.categoryId} onChange={(e) => setX({ ...x, categoryId: e.target.value })}>
          {leafs.map((c) => (
            <option key={c.id} value={c.id}>
              {name(c)}
            </option>
          ))}
        </select>
        <select className="field" value={x.accountId} onChange={(e) => setX({ ...x, accountId: e.target.value })}>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select className="field" value={x.freq} onChange={(e) => setX({ ...x, freq: e.target.value as Recurring['freq'] })}>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
          </select>
          {x.freq === 'weekly' ? (
            <select className="field" value={x.weekday ?? 0} onChange={(e) => setX({ ...x, weekday: Number(e.target.value) })}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  on {d}
                </option>
              ))}
            </select>
          ) : (
            <select className="field" value={x.dayOfMonth ?? 1} onChange={(e) => setX({ ...x, dayOfMonth: Number(e.target.value) })}>
              {Array.from({ length: LAST_DAY }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d === LAST_DAY ? 'on the last day' : `on day ${d}`}
                </option>
              ))}
            </select>
          )}
        </div>
        <label className="block text-xs text-muted">
          Starts
          <input type="date" className="field mt-1" value={x.startDate} onChange={(e) => setX({ ...x, startDate: e.target.value, lastPosted: undefined })} />
        </label>
        <label className="flex items-center justify-between rounded-2xl bg-white/[.04] px-4 py-3 text-sm">
          Active
          <input type="checkbox" checked={x.active} onChange={(e) => setX({ ...x, active: e.target.checked })} className="h-5 w-5" />
        </label>
        <p className="text-[11px] text-faint">SpendWise adds it automatically on the day, when you open the app. You can edit or delete the entry it adds.</p>
        <div className="flex gap-2">
          {r && (
            <Press
              onClick={() => {
                deleteRecurring(r.id)
                onClose()
              }}
              className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"
              aria-label="Delete"
            >
              <Trash2 size={18} />
            </Press>
          )}
          <Press
            onClick={() => {
              if (!x.note.trim() || x.amount <= 0) return toast('Add a name and amount')
              saveRecurring({ ...x, note: x.note.trim() })
              toast('Saved')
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
