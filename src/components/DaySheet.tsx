import { useMemo, useRef } from 'react'
import { Plus, Repeat } from 'lucide-react'
import { useActions, useData } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { sortTx, totals } from '../lib/calc'
import { addDays, diffDays, fmtDay, fmtLong, fmtRange, today } from '../lib/dates'
import { money } from '../lib/format'
import { scheduledIn } from '../lib/recurring'
import { Press, Sheet } from './ui'
import { TxRow } from './TxRow'

export interface Range {
  start: string
  end: string
}

/** Everything on one day (or one week), live from the store, with a way to add on any day */
export function DaySheet({ range, onClose }: { range: Range | null; onClose: () => void }) {
  const data = useData()
  const { deleteTx } = useActions()
  const { openEditor } = useUI()
  // keep showing the last day while the pop-up slides away
  const last = useRef<Range | null>(range)
  if (range) last.current = range
  const r = last.current ?? { start: today(), end: today() }
  const single = r.start === r.end
  const idx = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const accIdx = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])

  const list = useMemo(() => data.transactions.filter((t) => t.date >= r.start && t.date <= r.end).sort(sortTx), [data.transactions, r.start, r.end])
  const planned = useMemo(() => scheduledIn(data.recurring, r.start, r.end, today()), [data.recurring, r.start, r.end])
  const days = useMemo(() => {
    const n = diffDays(r.start, r.end)
    return Array.from({ length: n + 1 }, (_, i) => addDays(r.start, i))
  }, [r.start, r.end])
  const tt = totals(list)
  const add = (date: string) => openEditor(null, 'expense', date)

  return (
    <Sheet
      open={!!range}
      onClose={onClose}
      title={single ? fmtLong(r.start) : fmtRange(r.start, r.end)}
      footer={
        single ? (
          <Press
            onClick={() => add(r.start)}
            className="ed-btn flex w-full items-center justify-center gap-2 rounded-2xl text-base font-bold text-black"
            style={{ background: 'linear-gradient(135deg,#7dd3fc,#67e8f9)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.7), 0 14px 30px -12px rgba(103,232,249,.7)' }}
          >
            <Plus size={20} strokeWidth={2.6} /> Add on {fmtDay(r.start) === 'Today' ? 'today' : fmtDay(r.start).replace(/^\w+, /, '')}
          </Press>
        ) : undefined
      }
    >
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        <Fig label="Income" value={money(tt.income)} className="text-emerald-300" />
        <Fig label="Expenses" value={money(tt.expense)} className="text-rose-300" />
        <Fig label="Total" value={money(tt.net, true)} className={tt.net < 0 ? 'text-rose-300' : tt.net > 0 ? 'text-emerald-300' : ''} />
      </div>

      {days.map((d) => {
        const items = list.filter((t) => t.date === d)
        const plan = planned.filter((p) => p.date === d)
        return (
          <div key={d} className={single ? '' : 'mb-2 border-t border-white/[.06] pt-2 first:border-t-0 first:pt-0'}>
            {!single && (
              <div className="flex items-center justify-between px-1 py-1">
                <span className={`text-sm font-semibold ${d === today() ? 'text-cyan-300' : ''}`}>{fmtDay(d)}</span>
                <Press onClick={() => add(d)} className="liquid grid h-11 w-11 place-items-center rounded-full" aria-label={`Add on ${fmtDay(d)}`}>
                  <Plus size={16} />
                </Press>
              </div>
            )}
            {items.map((t) => (
              <TxRow key={t.id} t={t} cat={idx.get(t.categoryId ?? '')} acc={accIdx.get(t.accountId)} toAcc={accIdx.get(t.toAccountId ?? '')} onOpen={() => openEditor(t)} onDelete={() => deleteTx(t.id)} />
            ))}
            {plan.map(({ r: p }) => {
              const c = idx.get(p.categoryId)
              return (
                <div key={p.id + d} className="flex items-center gap-3 rounded-2xl border border-dashed border-cyan-300/25 px-2 py-2.5 opacity-80">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/5 text-xl">{c?.icon ?? '🔁'}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-medium">
                      <span className="truncate">{p.note || c?.name}</span>
                      <Repeat size={12} className="shrink-0 text-cyan-300" />
                    </div>
                    <div className="truncate text-xs text-muted">Repeats, will be added on this day</div>
                  </div>
                  <div className={`figure shrink-0 text-[15px] ${p.type === 'income' ? 'text-emerald-300' : 'text-white/70'}`}>{p.type === 'income' ? money(p.amount, true) : money(-p.amount)}</div>
                </div>
              )
            })}
            {!items.length && !plan.length && <p className={`px-1 text-sm text-faint ${single ? 'py-6 text-center' : 'pb-1'}`}>{single ? 'Nothing on this day yet.' : 'Nothing'}</p>}
          </div>
        )
      })}
      {list.length > 0 && <p className="pb-1 pt-2 text-center text-xs text-faint">Tap an entry to change it. Swipe left to delete.</p>}
    </Sheet>
  )
}

function Fig({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-2xl bg-white/[.04] px-1 py-2">
      <div className="text-[11px] text-muted">{label}</div>
      <div className={`figure truncate text-[clamp(13px,3.6vw,16px)] ${className}`}>{value}</div>
    </div>
  )
}
