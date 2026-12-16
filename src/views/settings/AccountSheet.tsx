import { useState } from 'react'
import { useActions, useData } from '../../lib/store'
import { balances } from '../../lib/calc'
import { nowTime, today } from '../../lib/dates'
import { money, uid } from '../../lib/format'
import type { Account } from '../../lib/types'
import { Press, Sheet } from '../../components/ui'
import { COLORS } from './colors'

export function AccountSheet({ acc, onClose }: { acc: Account | null; onClose: () => void }) {
  const data = useData()
  const { saveAccount, saveTx, toast } = useActions()
  const bal = balances(data).byAccount.get(acc?.id ?? '') ?? 0
  const [a, setA] = useState<Account>(() => acc ?? { id: uid(), name: '', kind: 'bank', color: COLORS[data.accounts.length % COLORS.length], spendable: true })
  const [actual, setActual] = useState('')
  const [why, setWhy] = useState('')
  return (
    <Sheet open onClose={onClose} title={acc ? a.name || 'Account' : 'New account'}>
      <div className="space-y-3">
        <input className="field" placeholder="Name (e.g. UBL, SadaPay, Cash)" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} />
        <select className="field" value={a.kind} onChange={(e) => setA({ ...a, kind: e.target.value as Account['kind'] })}>
          <option value="bank">Bank account</option>
          <option value="wallet">Mobile wallet</option>
          <option value="cash">Cash</option>
          <option value="savings">Savings</option>
        </select>
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setA({ ...a, color: c })} className="h-8 w-8 rounded-full" style={{ background: c, outline: a.color === c ? '2px solid white' : 'none', outlineOffset: 2 }} aria-label={c} />
          ))}
        </div>
        <label className="flex items-center justify-between rounded-2xl bg-white/[.04] px-4 py-3 text-sm">
          <span>
            Count as spendable
            <span className="block text-xs text-muted">Turn off for savings you keep aside</span>
          </span>
          <input type="checkbox" checked={a.spendable} onChange={(e) => setA({ ...a, spendable: e.target.checked })} className="h-5 w-5" />
        </label>
        {acc && (
          <div className="rounded-2xl bg-white/[.04] p-3">
            <div className="mb-2 text-sm">
              Balance in SpendWise: <span className="figure">{money(bal)}</span>
            </div>
            <div className="flex gap-2">
              <input className="field !py-2" inputMode="decimal" placeholder="Actual balance now" value={actual} onChange={(e) => setActual(e.target.value.replace(/[^0-9.-]/g, ''))} />
              <Press
                onClick={() => {
                  const target = Number(actual)
                  if (actual === '' || !Number.isFinite(target)) return toast('Enter the real balance')
                  const diff = Math.round((target - bal) * 100) / 100
                  if (diff === 0) return toast('Already matches')
                  saveTx({ id: uid(), type: 'adjustment', amount: diff, accountId: acc.id, date: today(), time: nowTime(), note: why.trim() || `Balance adjustment to match actual ${money(target)}`, createdAt: Date.now() })
                  toast(`Adjusted by ${money(diff, true)}`)
                  setActual('')
                }}
                className="shrink-0 rounded-2xl bg-white px-4 text-sm font-semibold text-black"
              >
                Match
              </Press>
            </div>
            <input className="field mt-2 !py-2 text-sm" placeholder="Reason (optional)" value={why} onChange={(e) => setWhy(e.target.value)} />
            <p className="mt-2 text-[11px] text-faint">Adds a labeled adjustment. It changes the balance but not your income or spending totals.</p>
          </div>
        )}
        <div className="flex gap-2">
          {acc && (
            <Press
              onClick={() => {
                saveAccount({ ...a, archived: !a.archived })
                onClose()
              }}
              className="rounded-2xl bg-white/8 px-4 text-sm"
            >
              {a.archived ? 'Unhide' : 'Hide'}
            </Press>
          )}
          <Press
            onClick={() => {
              if (!a.name.trim()) return toast('Give it a name')
              saveAccount({ ...a, name: a.name.trim() })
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
