import { Trash2 } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { useUI } from '../../lib/ui-context'
import { money } from '../../lib/format'
import { Press, Tile } from '../../components/ui'

/**
 * Expenses put on the set-aside list while it stood at the top of the tab (28 Dec 2026). New ones go in the monthly plan.
 * Shown only while some are left, because the daily amount keeps money for them.
 */
export function SetAsideList() {
  const { setAside } = useData()
  const { saveSetAside, deleteSetAside, toast } = useActions()
  const { openEditor } = useUI()
  if (!setAside.length) return null
  return (
    <Tile tilt={false}>
      <div className="tile-label">Set aside, not paid yet</div>
      <p className="mb-2 mt-1 text-xs text-faint">Your daily amount already leaves this money out.</p>
      <ul className="text-sm">
        {setAside.map((x) => (
          <li key={x.id} className="flex min-h-12 items-center gap-2 border-t border-white/8">
            <span className="min-w-0 flex-1 truncate">{x.label}</span>
            <span className="figure shrink-0">{money(x.amount)}</span>
            <Press
              onClick={() => openEditor(null, 'expense', undefined, { amount: x.amount, note: x.label, onSaved: () => deleteSetAside(x.id) })}
              className="min-h-11 shrink-0 rounded-full bg-white/8 px-3.5 text-xs font-semibold"
              aria-label={`Paid ${x.label}`}
            >
              Paid
            </Press>
            <Press
              onClick={() => {
                deleteSetAside(x.id)
                toast(`${x.label} taken off the list`, () => saveSetAside(x))
              }}
              className="grid h-11 w-11 shrink-0 place-items-center text-rose-300"
              aria-label={`Take ${x.label} off the list`}
            >
              <Trash2 size={16} />
            </Press>
          </li>
        ))}
      </ul>
    </Tile>
  )
}
