import { useState } from 'react'
import { useActions, useData } from '../lib/store'
import { uid } from '../lib/format'
import type { Category } from '../lib/types'
import { COLORS } from '../views/settings/colors'
import { emojiRow, suggestEmoji } from '../lib/emoji'
import { Press, Sheet } from './ui'

/** Small sheet opened from the New entry category grid. Makes one category of the entry's kind and hands its id back. */
export function NewCategorySheet({ kind, onClose, onCreated }: { kind: 'expense' | 'income'; onClose: () => void; onCreated: (c: Category) => void }) {
  const data = useData()
  const { saveCategory } = useActions()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🏷️')
  // once you pick or type an emoji yourself, the name stops choosing it
  const [ownIcon, setOwnIcon] = useState(false)
  const [parent, setParent] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const parents = data.categories.filter((c) => c.kind === kind && !c.parentId)
  const quick = emojiRow(name)

  const add = () => {
    const n = name.trim()
    if (!n) return setErr('Give it a name first.')
    const clash = data.categories.find((c) => c.kind === kind && (c.parentId ?? '') === parent && c.name.toLowerCase() === n.toLowerCase())
    if (clash) return setErr(`You already have ${clash.name}. Pick it from the list instead.`)
    const pc = data.categories.find((c) => c.id === parent)
    const c: Category = { id: uid(), name: n, icon: icon.trim() || '🏷️', kind, color: pc?.color ?? COLORS[data.categories.length % COLORS.length], parentId: parent || undefined }
    saveCategory(c)
    onCreated(c)
  }

  return (
    <Sheet open onClose={onClose} title={kind === 'income' ? 'New income category' : 'New expense category'}>
      <div className="space-y-3 pb-1">
        <div className="flex gap-2">
          <input
            className="field !w-16 shrink-0 text-center text-lg"
            value={icon}
            onChange={(e) => {
              setIcon(e.target.value)
              setOwnIcon(true)
            }}
            aria-label="Emoji"
          />
          <input
            className="field"
            placeholder="Name (e.g. Gifts)"
            value={name}
            autoFocus
            onChange={(e) => {
              setName(e.target.value)
              setErr(null)
              if (!ownIcon) setIcon(suggestEmoji(e.target.value)[0] ?? '🏷️')
            }}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Suggested emoji">
          {quick.map((q) => (
            <Press
              key={q}
              onClick={() => {
                setIcon(q)
                setOwnIcon(true)
              }}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg ${icon === q ? 'bg-white/20' : 'bg-white/5'}`}
              aria-label={`Use ${q}`}
              aria-pressed={icon === q}
            >
              {q}
            </Press>
          ))}
        </div>
        <p className="-mt-1 text-xs text-muted">{ownIcon ? 'Your pick stays.' : 'The emoji follows the name you type. Tap another to choose your own.'}</p>
        {parents.length > 0 && (
          <select className="field" value={parent} onChange={(e) => setParent(e.target.value)} aria-label="Where it goes">
            <option value="">Its own category</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                Inside {p.icon} {p.name}
              </option>
            ))}
          </select>
        )}
        {err && (
          <div role="alert" className="rounded-2xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-[13px] leading-snug text-rose-100">
            {err}
          </div>
        )}
        <Press onClick={add} className="h-12 w-full rounded-2xl bg-white font-semibold text-black">
          Add and use it
        </Press>
      </div>
    </Sheet>
  )
}
