import { m as motion } from 'framer-motion'
import { Repeat } from 'lucide-react'
import type { EntryDay } from '../lib/calc'
import type { Account, Category, Transaction } from '../lib/types'
import { fmtDay, fmtShort } from '../lib/dates'
import { money, pct, plural } from '../lib/format'
import { RunningTotal } from './charts'

/**
 * The entries behind one category in Stats: a few figures, a chart of how the total grew, then
 * every entry by day (oldest first) with the day's amount and the total so far.
 */
export function SliceEntries({
  id,
  days,
  color,
  kind,
  start,
  end,
  cats,
  accounts,
  onOpen,
}: {
  id?: string
  days: EntryDay[]
  color: string
  kind: 'expense' | 'income'
  start: string
  end: string
  cats: Map<string, Category>
  accounts: Map<string, Account>
  onOpen: (t: Transaction) => void
}) {
  const total = days.length ? days[days.length - 1].running : 0
  const count = days.reduce((n, d) => n + d.items.length, 0)
  const biggest = days.reduce<EntryDay | null>((b, d) => (!b || d.total > b.total ? d : b), null)
  if (!days.length) return null

  return (
    <div id={id} className="mx-1 mb-2 mt-1 rounded-3xl border border-white/[.07] bg-white/[.03] p-3" style={{ boxShadow: `inset 0 1px 0 rgba(255,255,255,.06), 0 18px 40px -28px ${color}` }}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Fig label="Entries" value={String(count)} />
        <Fig label="Days" value={String(days.length)} />
        <Fig label={kind === 'expense' ? 'Biggest day' : 'Best day'} value={biggest ? money(biggest.total) : ''} sub={biggest ? fmtShort(biggest.date) : ''} />
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-baseline justify-between text-xs">
          <span className="font-semibold uppercase tracking-[.12em] text-faint">How it added up</span>
          <span className="figure text-sm" style={{ color }}>{money(total)}</span>
        </div>
        <RunningTotal days={days} start={start} end={end} color={color} />
      </div>

      <ol className="relative mt-4" aria-label={`${plural(count, 'entry', 'entries')} by day`}>
        <span aria-hidden="true" className="absolute bottom-3 left-[7px] top-3 w-px" style={{ background: `linear-gradient(${color}88, ${color}11)` }} />
        {days.map((d) => (
          <li key={d.date} className="relative pb-3 pl-7 last:pb-0">
            <span aria-hidden="true" className="absolute left-[2px] top-[5px] h-3 w-3 rounded-full" style={{ background: color, boxShadow: `0 0 0 3px #07111c, 0 0 12px ${color}` }} />
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{fmtDay(d.date)}</span>
              <span className="figure whitespace-nowrap text-sm">{money(d.total)}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/8">
                <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${total ? (d.total / total) * 100 : 0}%` }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
              </div>
              <span className="whitespace-nowrap text-xs text-faint">
                {`${pct(total ? d.total / total : 0)} · so far ${money(d.running)}`}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {d.items.map((t) => {
                const acc = accounts.get(t.accountId)
                const cat = cats.get(t.categoryId ?? '')
                return (
                  <motion.button
                    type="button"
                    key={t.id}
                    onClick={() => onOpen(t)}
                    whileTap={{ scale: 0.98 }}
                    className="flex min-h-11 w-full items-center gap-3 rounded-2xl bg-white/[.04] px-3 py-2 text-left hover:bg-white/[.07]"
                  >
                    <span className="w-11 shrink-0 text-xs tabular-nums text-muted">{t.time ?? ''}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm">
                        <span className="truncate">{t.note || cat?.name || 'Entry'}</span>
                        {t.recurringId && <Repeat size={12} className="shrink-0 text-cyan-300" aria-label="Repeating" />}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: acc?.color ?? '#64748b' }} />
                        <span className="truncate">{acc?.name ?? 'Unknown account'}</span>
                      </span>
                    </span>
                    <span className={`figure shrink-0 text-sm ${kind === 'income' ? 'text-emerald-300' : ''}`}>{money(t.amount)}</span>
                  </motion.button>
                )
              })}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-center text-xs text-faint">Tap an entry to see or change it.</p>
    </div>
  )
}

function Fig({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white/[.04] px-1 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className="figure truncate text-[clamp(13px,3.6vw,16px)]">{value}</div>
      {sub && <div className="text-xs text-faint">{sub}</div>}
    </div>
  )
}
