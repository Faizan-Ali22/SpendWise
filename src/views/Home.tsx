import { useMemo, useState } from 'react'
import { m as motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, CalendarClock, ChevronRight, Download, Flame, ShieldAlert, Sparkles, Wallet } from 'lucide-react'
import { useActions, useData, useSync } from '../lib/store'
import { useUI } from '../lib/ui-context'
import { balances, byCategory, inRange, noteMemory, sortTx, totals } from '../lib/calc'
import { activePeriod, bufferOf, DEFAULT_BUFFER, periodStats } from '../lib/period'
import { addDays, daysInMonth, fmtDay, fmtMonth, fmtShort, monthEnd, monthKey, monthStart, today } from '../lib/dates'
import { money, pct, uid } from '../lib/format'
import { upcoming } from '../lib/recurring'
import { backupDue, lastBackup } from '../lib/device'
import { download } from '../lib/io'
import { Bar, Empty, Press, Ring, Tile } from '../components/ui'
import { TxRow } from '../components/TxRow'

export function Home() {
  const data = useData()
  const sync = useSync()
  const { saveTx, deleteTx, toast } = useActions()
  const [backedUp, setBackedUp] = useState(false)
  const remindBackup = !backedUp && backupDue(data.transactions.length, !!sync.code, lastBackup())
  const { openEditor, go } = useUI()
  const t = today()
  const mk = monthKey(t)
  const idx = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const accIdx = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])

  const bal = useMemo(() => balances(data), [data])
  const monthTx = useMemo(() => data.transactions.filter((x) => inRange(x, monthStart(mk), monthEnd(mk))), [data.transactions, mk])
  const mt = totals(monthTx)
  const top = byCategory(monthTx, data.categories, 'expense').slice(0, 4)
  const topMax = Math.max(1, ...top.map((x) => x.value))
  const recent = useMemo(() => [...data.transactions].sort(sortTx).slice(0, 6), [data.transactions])
  const period = activePeriod(data)
  const ps = period ? periodStats(period, data) : null
  const todaySpend = data.transactions.filter((x) => x.date === t && x.type === 'expense').reduce((s, x) => s + x.amount, 0)
  const quick = useMemo(() => noteMemory(data.transactions).filter((m) => m.tx.type === 'expense' && m.count > 1).slice(0, 4), [data.transactions])

  const day = Number(t.slice(8))
  const pace = day > 0 ? (mt.expense / day) * daysInMonth(mk) : 0
  const salary = data.plan.salary

  const next = useMemo(
    () =>
      data.recurring
        .filter((r) => r.active)
        .flatMap((r) => upcoming(r, addDays(t, 1), 2).map((d) => ({ r, d })))
        .filter((x) => x.d <= addDays(t, 31))
        .sort((a, b) => a.d.localeCompare(b.d))
        .slice(0, 3),
    [data.recurring, t],
  )

  const quickAdd = (note: string) => {
    const m = quick.find((q) => q.tx.note === note)
    if (!m) return
    const x = { ...m.tx, id: uid(), date: t, time: new Date().toTimeString().slice(0, 5), createdAt: Date.now(), recurringId: undefined }
    saveTx(x)
    toast(`Added ${note}: ${money(x.amount)}`, () => deleteTx(x.id))
  }

  const minEmergency = period ? bufferOf(period) : DEFAULT_BUFFER
  const underMin = minEmergency > 0 && data.transactions.length > 0 && bal.total < minEmergency

  const allowLeft = ps ? ps.todayAllowance - ps.todayFlexSpent : 0
  const fixedLines = period ? period.lines.filter((l) => l.fixed) : []
  const keptFor = fixedLines.length === 1 ? fixedLines[0].label.replace(/\s*\(.*?\)/g, '').trim() || 'bills' : 'bills'

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {underMin && (
        <div role="alert" className="col-span-2 flex items-start gap-3 rounded-3xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 md:col-span-4">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-300" />
          <div className="text-sm leading-snug">
            <div className="font-semibold text-amber-100">You're under your minimum emergency</div>
            <div className="text-amber-100/75">
              You have {money(bal.total)} and your rule is to keep at least {money(minEmergency)}. Hold off on anything that isn't essential.
            </div>
          </div>
        </div>
      )}
      {remindBackup && (
        <div role="status" className="col-span-2 flex items-center gap-3 rounded-3xl border border-sky-300/25 bg-sky-400/10 px-4 py-3 md:col-span-4">
          <Download size={20} className="shrink-0 text-sky-300" />
          <div className="flex-1 text-sm leading-snug">
            <div className="font-semibold text-sky-100">Back up your entries</div>
            <div className="text-sky-100/75">They're only on this device, and a browser can clear them. A backup file keeps a copy.</div>
          </div>
          <Press
            onClick={() => {
              download(data)
              setBackedUp(true)
              toast('Backup saved')
            }}
            className="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black"
          >
            Back up
          </Press>
        </div>
      )}
      {/* Balance hero */}
      <Tile liquid className="col-span-2 md:row-span-2 md:p-7" delay={0}>
        <div className="flex items-center justify-between">
          <span className="tile-label flex items-center gap-1.5">
            <Wallet size={13} /> Spendable now
          </span>
          <span className="rounded-full bg-white/8 px-2.5 py-1 text-[11px] text-muted">{fmtDay(t)}</span>
        </div>
        <motion.div key={bal.spendable} initial={{ scale: 0.92, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className={`figure mt-3 whitespace-nowrap text-[clamp(2.25rem,12.5vw,3rem)] md:text-[clamp(2.75rem,5vw,3.75rem)] ${bal.spendable < 0 ? 'text-rose-300' : ''}`}>
          {money(bal.spendable)}
        </motion.div>
        <div className="mt-1 text-sm text-muted">Everything you own: {money(bal.total)}</div>
        <div className="mt-5 grid gap-2">
          {data.accounts
            .filter((a) => !a.archived)
            .map((a) => {
              const v = bal.byAccount.get(a.id) ?? 0
              return (
                <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-white/[.04] px-3 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color, boxShadow: `0 0 12px ${a.color}` }} />
                  <span className="flex-1 text-sm">{a.name}</span>
                  {!a.spendable && <span className="rounded-full bg-cyan-400/10 px-2 py-0.5 text-[10px] text-cyan-200">kept aside</span>}
                  <span className={`figure text-sm ${v < 0 ? 'text-rose-300' : ''}`}>{money(v)}</span>
                </div>
              )
            })}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Press onClick={() => openEditor(null, 'expense')} className="liquid flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-semibold">
            <ArrowUpRight size={18} className="text-rose-300" /> Expense
          </Press>
          <Press onClick={() => openEditor(null, 'income')} className="liquid flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-semibold">
            <ArrowDownLeft size={18} className="text-emerald-300" /> Income
          </Press>
          <Press onClick={() => openEditor(null, 'transfer')} className="liquid flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-semibold">
            <span className="text-base leading-none text-cyan-300">⇄</span> Transfer
          </Press>
        </div>
      </Tile>

      {/* Budget-until tile */}
      <Tile className="col-span-2" delay={0.05} onClick={() => go('budget')}>
        {ps && period ? (
          <div className="flex items-center gap-3 sm:gap-4">
            <Ring value={ps.total > 0 ? Math.max(0, ps.remaining) / ps.total : 0} size={window.innerWidth < 400 ? 80 : 104} stroke={window.innerWidth < 400 ? 8 : 10}>
              <div>
                <div className="figure text-lg leading-tight">{ps.daysLeft}</div>
                <div className="text-[10px] text-muted">{ps.daysLeft === 1 ? 'day left' : 'days left'}</div>
              </div>
            </Ring>
            <div className="min-w-0 flex-1">
              <div className="tile-label">{period.name}</div>
              <div className={`figure mt-1 whitespace-nowrap text-[clamp(1.5rem,7.5vw,1.875rem)] ${ps.remaining < 0 ? 'text-rose-300' : ''}`}>{money(ps.remaining)}</div>
              <div className="text-xs text-muted">
                left of {money(ps.total)} · {fmtShort(period.start)} to {fmtShort(period.end)}
              </div>
              {ps.state === 'live' && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-xs">
                  <Flame size={12} className={allowLeft < 0 ? 'text-rose-300' : 'text-amber-300'} />
                  {allowLeft >= 0 ? `${money(allowLeft)} free to spend today` : `${money(-allowLeft)} over today's limit`}
                </div>
              )}
              {ps.state === 'live' && (
                <div className="mt-1.5 truncate text-[11px] text-muted">
                  {money(ps.todayAllowance)} a day{ps.reserved > 0 ? ` · ${money(ps.reserved)} kept for ${keptFor}` : ''}
                </div>
              )}
            </div>
            <ChevronRight className="text-white/30" />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Sparkles className="text-cyan-300" />
            <div className="flex-1">
              <div className="font-semibold">Set a budget until payday</div>
              <div className="text-xs text-muted">See how much you can spend each day.</div>
            </div>
            <ChevronRight className="text-white/30" />
          </div>
        )}
      </Tile>

      {/* Today */}
      <Tile delay={0.1}>
        <div className="tile-label">Today</div>
        <div className="figure mt-2 text-2xl">{money(todaySpend)}</div>
        <div className="text-xs text-muted">spent</div>
        {quick.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {quick.map((q) => (
              <Press key={q.tx.id} onClick={() => quickAdd(q.tx.note)} className="inline-flex min-h-11 items-center rounded-full bg-white/8 px-3.5 text-xs" title={`Add ${q.tx.note} for ${money(q.tx.amount)}`}>
                + {q.tx.note.length > 14 ? q.tx.note.slice(0, 13) + '…' : q.tx.note}
              </Press>
            ))}
          </div>
        )}
      </Tile>

      {/* Month */}
      <Tile delay={0.15} onClick={() => go('stats')}>
        <div className="tile-label">{fmtMonth(mk).split(' ')[0]}</div>
        <div className="mt-2 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">In</span>
            <span className="figure text-emerald-300">{money(mt.income)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Out</span>
            <span className="figure">{money(mt.expense)}</span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-1.5">
            <span className="text-muted">Net</span>
            <span className={`figure ${mt.net < 0 ? 'text-rose-300' : 'text-cyan-200'}`}>{money(mt.net, true)}</span>
          </div>
        </div>
      </Tile>

      {/* Top categories */}
      <Tile className="col-span-2" delay={0.2} onClick={() => go('stats')}>
        <div className="mb-3 flex items-center justify-between">
          <span className="tile-label">Where it went this month</span>
          <ChevronRight size={16} className="text-white/30" />
        </div>
        {top.length ? (
          <div className="space-y-3">
            {top.map((c) => (
              <div key={c.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>
                    {c.icon} {c.name}
                  </span>
                  <span className="figure">
                    {money(c.value)} <span className="text-xs text-faint">{mt.expense ? pct(c.value / mt.expense) : ''}</span>
                  </span>
                </div>
                <Bar value={c.value / topMax} color={`linear-gradient(90deg, ${c.color}aa, ${c.color})`} />
              </div>
            ))}
          </div>
        ) : (
          <Empty>No spending yet this month.</Empty>
        )}
      </Tile>

      {/* Insight */}
      <Tile className="col-span-2 md:col-span-1" delay={0.25}>
        <div className="tile-label flex items-center gap-1.5">
          <Sparkles size={12} /> Pace
        </div>
        <div className="figure mt-2 text-2xl">{money(pace)}</div>
        <div className="text-xs text-muted">this month at today's pace</div>
        {salary > 0 && (
          <>
            <Bar className="mt-3" value={pace / salary} />
            <div className="mt-1.5 text-xs text-muted">{pace > salary ? `${money(pace - salary)} more than your salary` : `${pct(pace / salary)} of your ${money(salary)} salary`}</div>
          </>
        )}
      </Tile>

      {/* Upcoming */}
      <Tile className="col-span-2 md:col-span-1" delay={0.3} onClick={() => go('settings')}>
        <div className="tile-label flex items-center gap-1.5">
          <CalendarClock size={12} /> Coming up
        </div>
        {next.length ? (
          <div className="mt-2 space-y-2">
            {next.map(({ r, d }) => (
              <div key={r.id + d} className="flex items-center justify-between text-sm">
                <span className="truncate">
                  {idx.get(r.categoryId)?.icon} {r.note}
                  <span className="block text-[11px] text-muted">{fmtDay(d)}</span>
                </span>
                <span className="figure">{money(r.amount)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 text-sm text-muted">No repeating bills set.</div>
        )}
      </Tile>

      {/* Recent */}
      <Tile className="col-span-2 md:col-span-4" delay={0.35} tilt={false}>
        <div className="mb-1 flex items-center justify-between">
          <span className="tile-label">Recent</span>
          <Press onClick={() => go('activity')} className="text-xs text-cyan-200">
            See all
          </Press>
        </div>
        {recent.length ? (
          <div className="-mx-2">
            {recent.map((x) => (
              <TxRow key={x.id} t={x} cat={idx.get(x.categoryId ?? '')} acc={accIdx.get(x.accountId)} toAcc={accIdx.get(x.toAccountId ?? '')} onOpen={() => openEditor(x)} onDelete={() => deleteTx(x.id)} />
            ))}
          </div>
        ) : (
          <Empty>Nothing logged yet. Tap + to add your first expense, or import a backup in Settings.</Empty>
        )}
      </Tile>
    </div>
  )
}
