import { m as motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Repeat, Trash2 } from 'lucide-react'
import type { Account, Category, Transaction } from '../lib/types'
import { money } from '../lib/format'

export function TxRow({ t, cat, acc, toAcc, onOpen, onDelete }: { t: Transaction; cat?: Category; acc?: Account; toAcc?: Account; onOpen: () => void; onDelete: () => void }) {
  const x = useMotionValue(0)
  const reveal = useTransform(x, [-110, -30, 0], [1, 0.3, 0])
  const squish = useTransform(x, [-160, 0], [0.96, 1])
  const end = (_: unknown, i: PanInfo) => {
    if (i.offset.x < -110 || i.velocity.x < -800) onDelete()
  }
  const icon = t.type === 'transfer' ? '🔄' : t.type === 'adjustment' ? '⚖️' : cat?.icon ?? '❔'
  const title = t.note || (t.type === 'transfer' ? 'Transfer' : t.type === 'adjustment' ? 'Balance adjustment' : cat?.name ?? 'Entry')
  const sub = t.type === 'transfer' ? `${acc?.name ?? '?'} → ${toAcc?.name ?? '?'}` : t.type === 'adjustment' ? `${acc?.name ?? ''} · not counted in stats` : t.note ? `${cat?.name ?? 'Uncategorized'} · ${acc?.name ?? ''}` : acc?.name ?? ''
  const color = t.type === 'income' ? 'text-emerald-300' : t.type === 'transfer' ? 'text-cyan-300' : t.type === 'adjustment' ? 'text-amber-200' : 'text-white'
  const amt = t.type === 'income' ? money(t.amount, true) : t.type === 'expense' ? money(-t.amount) : t.type === 'adjustment' ? money(t.amount, true) : money(t.amount)
  return (
    <div className="relative">
      <motion.div style={{ opacity: reveal }} className="absolute inset-y-1 right-1 flex items-center rounded-2xl bg-rose-500/25 px-5 text-rose-200">
        <Trash2 size={18} />
      </motion.div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.6, right: 0.05 }}
        onDragEnd={end}
        style={{ x, scaleY: squish }}
        whileTap={{ scale: 0.985 }}
        onClick={onOpen}
        className="relative flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-white/[.04]"
      >
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: `${cat?.color ?? '#64748b'}22`, boxShadow: `inset 0 0 0 1px ${cat?.color ?? '#64748b'}44` }}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate font-medium">
            <span className="truncate">{title}</span>
            {t.recurringId && <Repeat size={12} className="shrink-0 text-cyan-300" />}
          </div>
          <div className="truncate text-xs text-muted">
            {sub}
            {t.time ? ` · ${t.time}` : ''}
          </div>
        </div>
        <div className={`figure shrink-0 text-right text-[15px] ${color}`}>{amt}</div>
      </motion.div>
    </div>
  )
}
