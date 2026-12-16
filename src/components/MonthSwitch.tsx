import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, m as motion } from 'framer-motion'
import { fmtMonth, shiftMonth } from '../lib/dates'
import { Press } from './ui'

export function PeriodSwitch({ label, onPrev, onNext, prevLabel, nextLabel, width = 'w-36' }: { label: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string; width?: string }) {
  return (
    <div className="liquid flex items-center gap-1 rounded-full p-1">
      <Press onClick={onPrev} className="grid h-11 w-11 place-items-center rounded-full bg-white/5" aria-label={prevLabel}>
        <ChevronLeft size={18} />
      </Press>
      <div className={`relative ${width} overflow-hidden text-center text-sm font-semibold`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={label} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>
            {label}
          </motion.div>
        </AnimatePresence>
      </div>
      <Press onClick={onNext} className="grid h-11 w-11 place-items-center rounded-full bg-white/5" aria-label={nextLabel}>
        <ChevronRight size={18} />
      </Press>
    </div>
  )
}

export function MonthSwitch({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  return <PeriodSwitch label={fmtMonth(value)} onPrev={() => onChange(shiftMonth(value, -1))} onNext={() => onChange(shiftMonth(value, 1))} prevLabel="Previous month" nextLabel="Next month" />
}

export function YearSwitch({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  return <PeriodSwitch label={value.slice(0, 4)} width="w-20" onPrev={() => onChange(shiftMonth(value, -12))} onNext={() => onChange(shiftMonth(value, 12))} prevLabel="Previous year" nextLabel="Next year" />
}
