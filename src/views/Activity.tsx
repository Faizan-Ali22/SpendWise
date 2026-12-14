import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { inCats, inRange, sortTx, totals } from '../lib/calc'
import { fmtDay, monthEnd, monthStart } from '../lib/dates'
import { money } from '../lib/format'
import type { TxType } from '../lib/types'
import { Empty, Press, Tile } from '../components/ui'
import { TxRow } from '../components/TxRow'
import { MonthSwitch } from '../components/MonthSwitch'

export function Activity() {
  const { data, deleteTx } = useStore()
  const { openEditor, focusMonth, setFocusMonth } = useUI()
  const [q, setQ] = useState('')
  const [type, setType] = useState<TxType | 'all'>('all')
  const [cat, setCat] = useState<string>('all')
  const idx = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const accIdx = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return data.transactions
      .filter((t) => inRange(t, monthStart(focusMonth), monthEnd(focusMonth)))
      .filter((t) => type === 'all' || t.type === type)
      .filter((t) => cat === 'all' || inCats(t.categoryId, [cat], idx))
      .filter((t) => !s || t.note.toLowerCase().includes(s) || (idx.get(t.categoryId ?? '')?.name.toLowerCase().includes(s) ?? false) || String(t.amount).includes(s))
      .sort(sortTx)
  }, [data.transactions, focusMonth, type, cat, q, idx])

  const groups = useMemo(() => {
    const g: { date: string; items: typeof list }[] = []
    for (const t of list) {
      const last = g[g.length - 1]
      if (last && last.date === t.date) last.items.push(t)
      else g.push({ date: t.date, items: [t] })
    }
    return g
  }, [list])
  const tt = totals(list)
  const parents = data.categories.filter((c) => !c.parentId)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthSwitch value={focusMonth} onChange={setFocusMonth} />
        <div className="flex gap-4 text-sm">
          <span>
            <span className="text-muted">In </span>
            <span className="figure text-emerald-300">{money(tt.income)}</span>
          </span>
          <span>
            <span className="text-muted">Out </span>
            <span className="figure">{money(tt.expense)}</span>
          </span>
        </div>
      </div>
      <div className="glass flex items-center gap-2 rounded-2xl px-4 py-1">
        <Search size={16} className="text-white/40" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes, categories, amounts" className="w-full bg-transparent py-2.5 outline-none placeholder:text-white/35" />
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(['all', 'expense', 'income', 'transfer', 'adjustment'] as const).map((v) => (
          <Press key={v} onClick={() => setType(v)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs capitalize ${type === v ? 'bg-white text-black' : 'bg-white/6 text-white/70'}`}>
            {v === 'all' ? 'All' : v}
          </Press>
        ))}
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="shrink-0 rounded-full border-0 bg-white/6 px-3 py-1.5 text-xs outline-none" aria-label="Category filter">
          <option value="all">All categories</option>
          {parents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>
      {groups.length === 0 && (
        <Tile>
          <Empty>No entries match.</Empty>
        </Tile>
      )}
      {groups.map((g, i) => {
        const spent = g.items.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0)
        return (
          <Tile key={g.date} delay={Math.min(i, 8) * 0.03} tilt={false} className="!p-3">
            <div className="flex items-center justify-between px-2 pb-1 pt-1">
              <span className="text-sm font-semibold">{fmtDay(g.date)}</span>
              {spent > 0 && <span className="figure text-xs text-muted">{money(spent)} spent</span>}
            </div>
            {g.items.map((t) => (
              <TxRow key={t.id} t={t} cat={idx.get(t.categoryId ?? '')} acc={accIdx.get(t.accountId)} toAcc={accIdx.get(t.toAccountId ?? '')} onOpen={() => openEditor(t)} onDelete={() => deleteTx(t.id)} />
            ))}
          </Tile>
        )
      })}
      {list.length > 0 && <p className="pb-2 text-center text-xs text-faint">Swipe a row left to delete. Tap to edit.</p>}
    </div>
  )
}
