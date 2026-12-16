import { m as motion } from 'framer-motion'
import { useState } from 'react'
import type { Slice } from '../lib/calc'
import { money, pct } from '../lib/format'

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
  const max = Math.max(1, budgetPerDay ?? 0, ...data.map((d) => d.value))
  const [sel, setSel] = useState<number | null>(null)
  const s = sel !== null ? data[sel] : null
  return (
    <div>
      <div className="mb-2 h-5 text-xs text-muted">{s ? `${Number(s.date.slice(8))}: ${money(s.value)}` : 'Tap a bar'}</div>
      <div className="relative flex items-end gap-[3px]" style={{ height }}>
        {budgetPerDay ? (
          <div className="absolute inset-x-0 border-t border-dashed border-amber-300/50" style={{ bottom: (budgetPerDay / max) * height }}>
            <span className="absolute -top-4 right-0 text-[10px] text-amber-200/80">daily limit</span>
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
              animate={{ height: Math.max(3, (d.value / max) * height) }}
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
              aria-label={`${d.date}: ${money(d.value)}`}
            />
          )
        })}
      </div>
    </div>
  )
}
