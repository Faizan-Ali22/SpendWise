import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { fmtMonth, shiftMonth } from '../lib/dates'
import { Press } from './ui'

export function MonthSwitch({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  return (
    <div className="liquid flex items-center gap-1 rounded-full p-1">
      <Press onClick={() => onChange(shiftMonth(value, -1))} className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="Previous month">
        <ChevronLeft size={18} />
      </Press>
      <div className="relative w-36 overflow-hidden text-center text-sm font-semibold">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={value} initial={{ y: 14, opacity: 0, filter: 'blur(4px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} exit={{ y: -14, opacity: 0, filter: 'blur(4px)' }}>
            {fmtMonth(value)}
          </motion.div>
        </AnimatePresence>
      </div>
      <Press onClick={() => onChange(shiftMonth(value, 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="Next month">
        <ChevronRight size={18} />
      </Press>
    </div>
  )
}
