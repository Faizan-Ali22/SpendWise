import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useActions } from '../../lib/store'
import { money, uid } from '../../lib/format'
import type { SetAside } from '../../lib/types'
import { Press, Sheet } from '../../components/ui'

/** add or change one expense on the set-aside list. Nothing here is logged as spent */
export function SetAsideSheet({ open, onClose, initial, left }: { open: boolean; onClose: () => void; initial: SetAside | null; left: number }) {
  const { saveSetAside, deleteSetAside, toast } = useActions()
  const [label, setLabel] = useState(initial?.label ?? '')
  const [amt, setAmt] = useState(initial ? String(initial.amount) : '')
  const [err, setErr] = useState<string | null>(null)
  const value = Number(amt)
  const ok = Number.isFinite(value) && value > 0
  // what the sum would say with this amount in it
  const after = left + (initial?.amount ?? 0) - (ok ? value : 0)

  const save = () => {
    if (!label.trim()) return setErr('Say what it is for')
    if (!ok) return setErr('Enter an amount')
    saveSetAside({ id: initial?.id ?? uid(), label: label.trim(), amount: Math.round(value * 100) / 100, createdAt: initial?.createdAt ?? Date.now() })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={initial ? 'Change set-aside expense' : 'Set aside an expense'}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="block text-xs text-muted">
          What is it for?
          <input
            className="field mt-1 text-base text-white"
            value={label}
            placeholder="e.g. Shoes"
            onChange={(e) => {
              setLabel(e.target.value)
              setErr(null)
            }}
          />
        </label>
        <label className="block text-xs text-muted">
          How much?
          <input
            className="field mt-1 text-base text-white"
            inputMode="decimal"
            value={amt}
            placeholder="0"
            onChange={(e) => {
              setAmt(e.target.value.replace(/[^0-9.]/g, ''))
              setErr(null)
            }}
          />
        </label>
        <div className="flex justify-between rounded-xl bg-white/6 px-3 py-2 text-sm">
          <span className="text-muted">Left in hand after this</span>
          <span className={`figure ${after < 0 ? 'text-rose-300' : ''}`}>{money(after)}</span>
        </div>
        <p className="text-xs text-faint">This only keeps the money aside. It isn't logged as spent until you tap Paid.</p>
        {err && (
          <div role="alert" className="rounded-2xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-[13px] text-rose-100">
            {err}
          </div>
        )}
        <div className="flex gap-2">
          {initial && (
            <Press
              onClick={() => {
                deleteSetAside(initial.id)
                toast(`${initial.label} taken off the list`, () => saveSetAside(initial))
                onClose()
              }}
              className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"
              aria-label="Take off the list"
            >
              <Trash2 size={18} />
            </Press>
          )}
          <Press type="submit" className="h-12 flex-1 rounded-2xl bg-white font-bold text-black">
            {initial ? 'Save' : 'Set aside'}
          </Press>
        </div>
      </form>
    </Sheet>
  )
}
