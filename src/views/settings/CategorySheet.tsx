import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useActions, useData } from '../../lib/store'
import { uid } from '../../lib/format'
import { categoryUse, isUsed, moveTargets } from '../../lib/categories'
import type { Category } from '../../lib/types'
import { Press, Segmented, Sheet } from '../../components/ui'
import { COLORS } from './colors'

export function CategorySheet({ onClose }: { onClose: () => void }) {
  const data = useData()
  const { saveCategory, deleteCategory, toast } = useActions()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🏷️')
  const [kind, setKind] = useState<'expense' | 'income'>('expense')
  const [parent, setParent] = useState('')
  const parents = data.categories.filter((c) => c.kind === kind && !c.parentId)
  const [doomed, setDoomed] = useState<Category | null>(null)
  return (
    <Sheet open onClose={onClose} title="Categories">
      <div className="space-y-3">
        <Segmented
          id="ckind"
          value={kind}
          onChange={(v) => setKind(v)}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {parents.map((p) => (
            <div key={p.id}>
              {[p, ...data.categories.filter((c) => c.parentId === p.id)].map((c) => (
                <div key={c.id} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${c.parentId ? 'ml-6 text-white/75' : 'font-medium'}`}>
                  <span>
                    {c.icon} {c.name}
                  </span>
                  <button type="button" onClick={() => setDoomed(c)} className="text-rose-300/80" aria-label={`Delete ${c.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-white/[.04] p-3">
          <div className="mb-2 text-xs text-muted">Add a category</div>
          <div className="flex gap-2">
            <input className="field !w-16 text-center" value={icon} onChange={(e) => setIcon(e.target.value)} aria-label="Emoji" />
            <input className="field" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <select className="field mt-2" value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">Top level</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                Inside {p.name}
              </option>
            ))}
          </select>
          <Press
            onClick={() => {
              if (!name.trim()) return toast('Name it first')
              const pc = data.categories.find((c) => c.id === parent)
              saveCategory({ id: uid(), name: name.trim(), icon: icon || '🏷️', kind, color: pc?.color ?? COLORS[Math.floor(Math.random() * COLORS.length)], parentId: parent || undefined })
              setName('')
              toast('Category added')
            }}
            className="mt-2 h-11 w-full rounded-2xl bg-white font-semibold text-black"
          >
            Add
          </Press>
        </div>
        <p className="text-[11px] text-faint">Deleting a category in use moves its entries, repeating entries and budget lines to another category first.</p>
      </div>
      {doomed && (
        <DeleteCategory
          key={doomed.id}
          cat={doomed}
          onClose={() => setDoomed(null)}
          onDelete={(moveTo) => {
            deleteCategory(doomed.id, moveTo)
            setDoomed(null)
            toast(`${doomed.name} deleted`)
          }}
        />
      )}
    </Sheet>
  )
}

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`
}

function DeleteCategory({ cat, onClose, onDelete }: { cat: Category; onClose: () => void; onDelete: (moveTo?: string) => void }) {
  const data = useData()
  const use = categoryUse(data, cat.id)
  const used = isUsed(use)
  const targets = moveTargets(data, cat.id)
  const [to, setTo] = useState('')
  const target = targets.find((c) => c.id === to)
  const parts = [
    use.entries && plural(use.entries, 'entry', 'entries'),
    use.repeating && plural(use.repeating, 'repeating entry', 'repeating entries'),
    use.budgetLines && plural(use.budgetLines, 'budget line'),
  ].filter(Boolean)
  return (
    <Sheet open onClose={onClose} title={`Delete ${cat.name}?`}>
      <div className="space-y-3 text-sm">
        {used ? (
          <>
            <p className="text-white/80">It's used by {parts.join(', ')}. Pick where they go, so nothing is left without a category.</p>
            <select className="field" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Move them to">
              <option value="">Move them to…</option>
              {targets.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.parentId ? `${data.categories.find((p) => p.id === c.parentId)?.name ?? ''} › ` : ''}
                  {c.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="text-white/80">Nothing uses it, so it can go straight away.</p>
        )}
        {use.subcategories > 0 && (
          <p className="text-[11px] text-muted">
            Its {plural(use.subcategories, 'subcategory', 'subcategories')} {target && !target.parentId ? `move inside ${target.name}` : 'become top-level categories'}.
          </p>
        )}
        <div className="flex gap-2">
          <Press onClick={onClose} className="h-11 flex-1 rounded-2xl bg-white/[.08] font-medium">
            Cancel
          </Press>
          <Press
            onClick={() => onDelete(to || undefined)}
            disabled={used && !target}
            className="h-11 flex-1 rounded-2xl bg-rose-500/90 font-semibold text-white disabled:opacity-40"
          >
            {used ? 'Move and delete' : 'Delete'}
          </Press>
        </div>
      </div>
    </Sheet>
  )
}
