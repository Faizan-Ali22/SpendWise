import { useMemo, useState } from 'react'
import { AlertTriangle, Check, ChevronRight, History, Lightbulb, ShieldAlert, TrendingUp } from 'lucide-react'
import { useData } from '../lib/store'
import { balances } from '../lib/calc'
import { fmtLong, today } from '../lib/dates'
import { money, num } from '../lib/format'
import { EMERGENCY_MONTHS, emergencyStatus, grownBy, growth, isStale, monthlyPace, neededFor } from '../lib/invest'
import { GUIDE, type Option } from '../lib/invest-guide'
import { TIPS, tipIndex } from '../lib/invest-tips'
import { Bar, Press, Segmented, Tile } from '../components/ui'
import { OptionSheet, SourceList } from './invest/OptionSheet'
import { RiskBadge, ShariahBadge } from './invest/badges'

const YEARS = [1, 3, 5] as const
type Years = (typeof YEARS)[number]

export default function Invest() {
  const data = useData()
  const t = today()
  const pace = useMemo(() => monthlyPace(data.transactions, t), [data.transactions, t])
  const owned = useMemo(() => balances(data).total, [data])
  const em = emergencyStatus(owned, pace?.expense ?? 0)
  const stale = isStale(GUIDE.asOf, t)

  const suggested = pace && pace.leftOver >= 100 ? Math.floor(pace.leftOver / 100) * 100 : 1000
  const [amountText, setAmountText] = useState('')
  const amount = amountText === '' ? suggested : Number(amountText)
  const [years, setYears] = useState<Years>(3)
  const [filter, setFilter] = useState<'all' | 'shariah'>('all')
  const [open, setOpen] = useState<Option | null>(null)
  const [tipStep, setTipStep] = useState(0)
  const tip = TIPS[(tipIndex(t) + tipStep) % TIPS.length]

  const rows = GUIDE.rates.map((r) => ({ ...r, g: growth(amount, r.pct, years, GUIDE.inflationPct) }))
  const best = Math.max(1, ...rows.map((r) => r.g.value))
  const past = GUIDE.past
  const pastRows = past.rows.map((r) => ({ ...r, value: grownBy(past.amount, r.pct) }))
  const pastBest = Math.max(1, ...pastRows.map((r) => r.value))
  const tenYear = past.rows.find((r) => r.id === 'mif')
  const options = GUIDE.options.filter((o) => filter === 'all' || o.shariah !== 'no')

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      <Tile tilt={false} className="md:col-span-2">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-300/15 text-amber-200" aria-hidden>
            <Lightbulb size={20} />
          </span>
          <div className="min-w-0 flex-1" aria-live="polite">
            <div className="tile-label">{tipStep === 0 ? 'Tip of the day' : 'Another tip'}</div>
            <div className="mt-0.5 font-semibold">{tip.title}</div>
            <p className="mt-1 text-sm text-white/85">{tip.text}</p>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Press onClick={() => setTipStep((n) => n + 1)} className="liquid min-h-11 rounded-full px-4 text-sm font-semibold">
            Next tip
          </Press>
        </div>
      </Tile>

      <Tile tilt={false} className="md:col-span-2" liquid>
        <p className="text-sm leading-relaxed text-white/85">
          Legal, regulated ways to grow money in Pakistan, with sources. This is general information, not personal advice. Figures were read on {fmtLong(GUIDE.asOf)}.
        </p>
        {stale && (
          <p role="note" className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
            These figures are over 3 months old. Check the sources for today&apos;s rates.
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {GUIDE.facts.map((f) => (
            <div key={f.label} className="rounded-2xl bg-white/[.05] px-3 py-2.5">
              <div className="tile-label">{f.label}</div>
              <div className="figure mt-0.5 text-2xl">{f.value}</div>
              <div className="text-xs text-muted">{f.note}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">Money needs to earn more than inflation just to keep its value.</p>
      </Tile>

      <Tile tilt={false} delay={0.04}>
        <div className="tile-label mb-2">Your month</div>
        {pace ? (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-muted">In</div>
                <div className="figure whitespace-nowrap text-[clamp(.9rem,4vw,1.15rem)] text-emerald-300">{money(pace.income)}</div>
              </div>
              <div>
                <div className="text-xs text-muted">Out</div>
                <div className="figure whitespace-nowrap text-[clamp(.9rem,4vw,1.15rem)]">{money(pace.expense)}</div>
              </div>
              <div>
                <div className="text-xs text-muted">Left over</div>
                <div className={`figure whitespace-nowrap text-[clamp(.9rem,4vw,1.15rem)] ${pace.leftOver < 0 ? 'text-rose-300' : 'text-cyan-200'}`}>{money(pace.leftOver, true)}</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">A month at your pace over the last {pace.days} days. Worked out on this device from your entries.</p>
            <div className="mt-4">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                <span>Emergency money</span>
                <span className="figure whitespace-nowrap">
                  {money(Math.max(0, em.have))} <span className="text-muted">of {money(em.target)}</span>
                </span>
              </div>
              <Bar value={em.share} color="linear-gradient(90deg,#10b981,#22d3ee)" />
              <p className="mt-1.5 text-xs text-muted">
                {em.met ? `You have ${EMERGENCY_MONTHS} months of spending set aside.` : `Aim: ${EMERGENCY_MONTHS} months of spending, counting everything you own in SpendWise.`}
              </p>
            </div>
          </>
        ) : (
          <p className="py-4 text-sm text-muted">Add two weeks of entries to see your monthly pace and your emergency money target.</p>
        )}
      </Tile>

      <Tile tilt={false} delay={0.08}>
        <div className="tile-label mb-2">What it could grow to</div>
        <label className="block text-sm" htmlFor="inv-amt">
          Each month
        </label>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-muted">Rs</span>
          <input
            id="inv-amt"
            className="field min-h-11 flex-1"
            inputMode="numeric"
            value={amountText}
            placeholder={num(suggested)}
            onChange={(e) => setAmountText(e.target.value.replace(/[^\d]/g, '').slice(0, 9))}
          />
        </div>
        <Segmented id="inv-years" className="mt-3" value={String(years)} onChange={(v) => setYears(Number(v) as Years)} options={YEARS.map((y) => ({ value: String(y), label: y === 1 ? '1 year' : `${y} years` }))} />
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">
                  {r.label} <span className="text-xs text-muted">{r.pct ? `${r.pct}%` : '0%'}</span>
                </span>
                <span className="figure whitespace-nowrap">{money(r.g.value)}</span>
              </div>
              <Bar value={r.g.value / best} color={r.pct ? 'linear-gradient(90deg,#3b82f6,#22d3ee)' : 'linear-gradient(90deg,#64748b,#94a3b8)'} />
              <div className="mt-1 text-xs text-muted">
                Worth about {money(r.g.todayValue)} in today&apos;s prices{r.g.profit > 0 ? `, profit ${money(r.g.profit)} before tax` : ''}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          You put in {money(rows[0].g.paidIn)}. This assumes today&apos;s rates and {GUIDE.inflationPct}% inflation stay the same, which they won&apos;t exactly. Shares have no fixed rate, so they aren&apos;t shown.
        </p>
      </Tile>

      <Tile tilt={false} delay={0.1}>
        <div className="mb-2 flex items-center gap-2">
          <History size={18} className="text-cyan-200" aria-hidden />
          <h2 className="tile-label">If you had started back then</h2>
        </div>
        <p className="text-sm text-muted">What {money(past.amount)} put in once became by {fmtLong(past.asOf)}, before tax.</p>
        <div className="mt-3 space-y-3">
          {pastRows.map((r) => (
            <div key={r.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0">
                  {r.name} <span className="text-xs text-muted">{r.years} years</span>
                </span>
                <span className="figure whitespace-nowrap">{money(r.value)}</span>
              </div>
              <Bar value={r.value / pastBest} color={r.id === 'mcf' ? 'linear-gradient(90deg,#10b981,#22d3ee)' : 'linear-gradient(90deg,#8b5cf6,#ec4899)'} />
              <div className="mt-1 text-xs text-muted">
                {r.kind}, about {r.perYear}% a year
              </div>
            </div>
          ))}
        </div>
        {tenYear && (
          <p className="mt-3 text-sm">
            To have {money(past.target)} today from the share fund, you&apos;d have needed about {money(Math.round(neededFor(past.target, tenYear.pct) / 1000) * 1000)} in December 2016.
          </p>
        )}
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/85">
          {past.lessons.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="mt-3">
          <SourceList sources={[...new Set(past.rows.flatMap((r) => r.sources))]} />
        </div>
      </Tile>

      <Tile tilt={false} delay={0.11}>
        <div className="mb-2 flex items-center gap-2">
          <TrendingUp size={18} className="text-emerald-300" aria-hidden />
          <h2 className="tile-label">What today means for the years ahead</h2>
        </div>
        <p className="text-sm text-white/85">{GUIDE.ahead.now}</p>
        <ul className="mt-3 space-y-3">
          {GUIDE.ahead.lines.map((l) => (
            <li key={l.title}>
              <div className="text-sm font-semibold">{l.title}</div>
              <div className="text-sm text-muted">{l.text}</div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">This is how things usually work, not a forecast.</p>
        <div className="mt-3">
          <SourceList sources={GUIDE.ahead.sources} />
        </div>
      </Tile>

      <Tile tilt={false} delay={0.12} className="md:col-span-2">
        <div className="tile-label mb-3">A simple order</div>
        <ol className="grid gap-3 md:grid-cols-3">
          {GUIDE.steps.map((s, i) => {
            const done = i === 1 && em.met
            return (
              <li key={s.title} className="flex gap-3">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? 'bg-emerald-400 text-black' : 'bg-white/10'}`} aria-hidden>
                  {done ? <Check size={16} /> : i + 1}
                </span>
                <div>
                  <div className="text-sm font-semibold">
                    {s.title}
                    {done && <span className="sr-only"> (done)</span>}
                  </div>
                  <div className="text-sm text-muted">{s.text}</div>
                </div>
              </li>
            )
          })}
        </ol>
      </Tile>

      <div className="md:col-span-2">
        <div className="mb-2 mt-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="tile-label">Options</h2>
          <Segmented
            id="inv-filter"
            className="w-56"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'shariah', label: 'Shariah' },
            ]}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {options.map((o, i) => (
            <Tile key={o.id} delay={0.04 * i} onClick={() => setOpen(o)} aria-label={`${o.name}: details`} className="!p-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{o.name}</div>
                  <div className="text-sm text-muted">{o.line}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <RiskBadge risk={o.risk} />
                    <ShariahBadge shariah={o.shariah} />
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-white/50" aria-hidden />
              </div>
            </Tile>
          ))}
        </div>
      </div>

      <Tile tilt={false} className="md:col-span-2">
        <div className="mb-2 flex items-center gap-2">
          <ShieldAlert size={18} className="text-rose-300" aria-hidden />
          <h2 className="tile-label">Scams to avoid</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-white/85">
          {GUIDE.scams.flags.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-semibold">{GUIDE.scams.check}</p>
        <div className="mt-3">
          <SourceList sources={GUIDE.scams.sources} />
        </div>
      </Tile>

      <Tile tilt={false} className="md:col-span-2">
        <h2 className="tile-label mb-2">Sources for the figures above</h2>
        <SourceList sources={[...GUIDE.facts.map((f) => f.source), ...GUIDE.more]} />
        <p className="mt-3 text-xs text-muted">
          Past returns don&apos;t promise future ones. Rates and tax rules change; check the source before you put money in. This tab reads your entries on this device only.
        </p>
      </Tile>

      <OptionSheet option={open} onClose={() => setOpen(null)} />
    </div>
  )
}
