import { useStore } from '../../lib/store'

export function CatPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data } = useStore()
  return (
    <div className="flex flex-wrap gap-1.5">
      {data.categories
        .filter((c) => c.kind === 'expense')
        .map((c) => {
          const on = value.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(on ? value.filter((x) => x !== c.id) : [...value, c.id])}
              className={`rounded-full px-2.5 py-1 text-[11px] ${on ? 'bg-white text-black' : 'bg-white/6 text-white/60'} ${c.parentId ? 'italic' : ''}`}
            >
              {c.icon} {c.name}
            </button>
          )
        })}
    </div>
  )
}
