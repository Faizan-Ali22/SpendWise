import { m as motion } from 'framer-motion'
import { useState } from 'react'
import type { Slice } from '../lib/calc'
import { money, pct } from '../lib/format'
import { diffDays, fmtShort } from '../lib/dates'

/** donut with tappable, springy slices */
export function Donut({ data, size = 210, onPick, picked }: { data: Slice[]; size?: number; onPick?: (id: string | null) => void; picked?: string | null }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const [hover, setHover] = useState<string | null>(null)
  const r = size / 2 - 16
  const c = 2 * Math.PI * r
  const active = data.find((d) => d.id === (hover ?? picked))
  let acc = 0
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth={22} />
        {total > 0 &&
          data.map((d, i) => {
            const frac = d.value / total
            const gap = data.length > 1 ? Math.min(0.006, frac / 4) : 0
            const dash = Math.max(0, frac - gap) * c
            const off = -acc * c
            acc += frac
            const on = (hover ?? picked) === d.id
            return (
              <motion.circle
                key={d.id}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={d.color}
                strokeLinecap="butt"
                strokeDasharray={`${dash} ${c}`}
                strokeDashoffset={off}
                initial={{ strokeWidth: 0, opacity: 0 }}
                animate={{ strokeWidth: on ? 30 : 22, opacity: (hover ?? picked) && !on ? 0.45 : 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20, delay: i * 0.04 }}
                style={{ cursor: onPick ? 'pointer' : 'default', filter: on ? `drop-shadow(0 0 10px ${d.color})` : undefined }}
                onPointerEnter={() => setHover(d.id)}
                onPointerLeave={() => setHover(null)}
                onClick={() => onPick?.(picked === d.id ? null : d.id)}
              />
            )
          })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-xs text-muted">{active ? `${active.icon} ${active.name}` : 'Total'}</div>
          <div className="figure text-2xl">{money(active ? active.value : total)}</div>
          {active && total > 0 && <div className="text-xs text-faint">{pct(active.value / total)}</div>}
        </div>
      </div>
    </div>
  )
}

export function DayBars({ data, height = 120, budgetPerDay, todayIso }: { data: { date: string; value: number }[]; height?: number; budgetPerDay?: number; todayIso: string }) {
  const highest = Math.max(1, budgetPerDay ?? 0, ...data.map((d) => d.value))
  // One big day (rent, a family transfer) would flatten every other bar, so the scale stops at
  // 2.5 times the daily limit (or the typical day) and taller days are cut off at the top.
  const spent = data.map((d) => d.value).filter((v) => v > 0).sort((a, b) => a - b)
  const typical = spent.length ? spent[Math.floor(spent.length / 2)] : 0
  const cap = Math.max(budgetPerDay ?? 0, typical) * 2.5
  const max = cap > 0 && highest > cap ? cap : highest
  const clipped = data.some((d) => d.value > max)
  const [sel, setSel] = useState<number | null>(null)
  const s = sel !== null ? data[sel] : null
  return (
    <div>
      <div className="mb-2 h-5 text-xs text-muted">{s ? `${dayName(s.date)}: ${money(s.value)}` : 'Tap a bar'}</div>
      <div className="relative flex items-end gap-[3px]" style={{ height }}>
        {budgetPerDay ? (
          <div className="absolute inset-x-0 border-t border-dashed border-amber-300/50" style={{ bottom: (budgetPerDay / max) * height }}>
            <span className="absolute -top-4 right-0 text-xs text-amber-200/80">daily limit</span>
          </div>
        ) : null}
        {data.map((d, i) => {
          const future = d.date > todayIso
          const over = budgetPerDay && d.value > budgetPerDay
          return (
            <motion.button
              type="button"
              key={d.date}
              onClick={() => setSel(sel === i ? null : i)}
              className="relative flex-1 rounded-t-md rounded-b-sm"
              initial={{ height: 0 }}
              animate={{ height: Math.max(3, Math.min(1, d.value / max) * height) }}
              whileTap={{ scaleX: 1.4 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20, delay: i * 0.012 }}
              style={{
                background: future
                  ? 'rgba(255,255,255,.05)'
                  : over
                    ? 'linear-gradient(180deg,#fb7185,#be123c)'
                    : d.date === todayIso
                      ? 'linear-gradient(180deg,#a5f3fc,#06b6d4)'
                      : 'linear-gradient(180deg,#93c5fd,#1d4ed8)',
                opacity: sel === null || sel === i ? 1 : 0.4,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.4)',
              }}
              aria-label={`${dayName(d.date)}: ${money(d.value)}`}
            >
              {d.value > max && <span className="absolute inset-x-0 top-0 h-1 rounded-t-md bg-white/80" aria-hidden="true" />}
            </motion.button>
          )
        })}
      </div>
      {clipped && <p className="mt-2 text-xs text-faint">Bars with a white top go past the chart. Tap one to see the amount.</p>}
    </div>
  )
}

/** "3 December" for labels people read or hear */
function dayName(iso: string) {
  return new Date(iso + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
}

/**
 * How a total grew across a date range: a step line that climbs on each day with entries and stays
 * flat in between, with a dot on each of those days.
 */
export function RunningTotal({ days, start, end, color, height = 76 }: { days: { date: string; running: number }[]; start: string; end: string; color: string; height?: number }) {
  const span = Math.max(1, diffDays(start, end) + 1)
  const top = days.length ? days[days.length - 1].running : 0
  const W = 100
  const H = 60
  const x = (iso: string) => ((diffDays(start, iso) + 0.5) / span) * W
  const y = (v: number) => H - (top > 0 ? (v / top) * (H - 6) : 0)
  let line = `M0 ${H}`
  for (const d of days) line += ` H${x(d.date).toFixed(2)} V${y(d.running).toFixed(2)}`
  line += ` H${W}`
  const area = `${line} V${H} H0 Z`
  const gid = `rt-${color.replace(/[^a-z0-9]/gi, '')}`
  return (
    <div>
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.45} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <line x1="0" x2={W} y1={H} y2={H} stroke="rgba(255,255,255,.1)" vectorEffect="non-scaling-stroke" />
          <motion.path d={area} fill={`url(#${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.15 }} />
          <motion.path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={2.25}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
          />
        </svg>
        {days.map((d, i) => (
          <motion.span
            key={d.date}
            aria-hidden="true"
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ left: `${x(d.date)}%`, top: `${(y(d.running) / H) * 100}%`, background: '#07111c', borderColor: color }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.2 + i * 0.03 }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-faint">
        <span>{fmtShort(start)}</span>
        <span>{fmtShort(end)}</span>
      </div>
    </div>
  )
}

