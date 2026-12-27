import { useMemo, useState } from 'react'
import { CalendarClock, Lock, Plus } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { useUI } from '../../lib/ui-context'
import { handStats } from '../../lib/period'
import { fmtShort } from '../../lib/dates'
import { money } from '../../lib/format'
import type { SetAside } from '../../lib/types'
import { Press, Tile } from '../../components/ui'
import { SetAsideSheet } from './SetAsideSheet'

/** the sum in plain words: money now, minus what you set aside, is what's left in hand */
export function LeftInHand() {
  const data = useData()
  const { deleteSetAside } = useActions()
  const { openEditor } = useUI()
  const [edit, setEdit] = useState<SetAside | null | undefined>(undefined)
  const h = useMemo(() => handStats(data), [data])
  const own = new Map(data.setAside.map((x) => [x.id, x]))
  const short = h.left < 0

  return (
    <>
      <Tile liquid tilt={false}>
        <div className="tile-label">{short ? 'Short by' : 'Left in hand'}</div>
        <div className={`figure mt-1 whitespace-nowrap text-[clamp(2rem,11vw,2.75rem)] ${short ? 'text-rose-300' : ''}`}>{money(Math.abs(h.left))}</div>
        <p className="text-sm text-muted">
          {h.items.length === 0 ? 'Nothing is set aside yet, so this is all your money.' : short ? 'You have set aside more than you have.' : `After setting aside ${money(h.aside)}.`}
        </p>

        <div className="mt-4 text-sm">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <span>
              Money you have now <span className="block text-xs text-faint">All your accounts together</span>
            </span>
            <span className="figure shrink-0">{money(h.now)}</span>
          </div>
          <ul>
            {h.items.map((x) => {
              const mine = x.from === 'own' ? own.get(x.id) : undefined
              return (
                <li key={`${x.from}-${x.id}`} className="flex min-h-12 items-center gap-2 border-t border-white/8">
                  {mine ? (
                    <>
                      <button type="button" onClick={() => setEdit(mine)} className="min-h-11 min-w-0 flex-1 text-left" aria-label={`Change ${mine.label}`}>
                        <span className="block truncate">{mine.label}</span>
                        <span className="block text-xs text-faint">Tap to change</span>
                      </button>
                      <Press
                        onClick={() => openEditor(null, 'expense', undefined, { amount: mine.amount, note: mine.label, onSaved: () => deleteSetAside(mine.id) })}
                        className="min-h-11 shrink-0 rounded-full bg-white/8 px-3.5 text-xs font-semibold"
                        aria-label={`Paid ${mine.label}`}
                      >
                        Paid
                      </Press>
                    </>
                  ) : (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{x.label}</span>
                      <span className="flex items-center gap-1 text-xs text-faint">
                        {x.from === 'bill' ? <Lock size={11} /> : <CalendarClock size={11} />}
                        {x.from === 'bill' ? 'Bill in your budget, not paid yet' : `Repeats on ${fmtShort(x.date!)}`}
                      </span>
                    </span>
                  )}
                  <span className="figure shrink-0 text-right">{money(-x.amount)}</span>
                </li>
              )
            })}
          </ul>
          <Press onClick={() => setEdit(null)} className="my-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 text-sm text-white/80">
            <Plus size={16} className="text-cyan-300" /> Set aside an expense
          </Press>
          <div className="flex min-h-11 items-center justify-between gap-3 border-t border-white/25 font-semibold">
            <span>Left in hand</span>
            <span className={`figure shrink-0 text-base ${short ? 'text-rose-300' : ''}`}>{money(h.left)}</span>
          </div>
          {h.emergency > 0 && (
            <>
              <div className="flex min-h-9 items-center justify-between gap-3 text-muted">
                <span>Emergency money you don't touch</span>
                <span className="figure shrink-0">{money(-h.emergency)}</span>
              </div>
              <div className="flex min-h-9 items-center justify-between gap-3 text-cyan-200">
                <span>Free to spend</span>
                <span className={`figure shrink-0 text-base ${h.free < 0 ? 'text-rose-300' : ''}`}>{money(h.free)}</span>
              </div>
            </>
          )}
        </div>
      </Tile>
      <SetAsideSheet key={edit === undefined ? 'closed' : edit?.id ?? 'new'} open={edit !== undefined} onClose={() => setEdit(undefined)} initial={edit ?? null} left={h.left} />
    </>
  )
}
