import { useEffect, useRef, useState } from 'react'
import { Download, FileUp, Plus, Repeat, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { useStore } from '../lib/store'
import { balances } from '../lib/calc'
import { WEEKDAYS, fmtDay, nowTime, toISO, today } from '../lib/dates'
import { money, uid } from '../lib/format'
import { download, toCSV, validate } from '../lib/io'
import { askToKeep, lastBackup, storageState, type Persistence } from '../lib/device'
import { upcoming } from '../lib/recurring'
import type { Account, AppData, Category, Recurring } from '../lib/types'
import { Press, Segmented, Sheet, Tile } from '../components/ui'
import { SyncTile } from '../components/SyncTile'

const COLORS = ['#3b82f6', '#22d3ee', '#34d399', '#f472b6', '#fb923c', '#facc15', '#a78bfa', '#f87171']

function AccountSheet({ acc, onClose }: { acc: Account | null; onClose: () => void }) {
  const { data, saveAccount, saveTx, toast } = useStore()
  const bal = balances(data).byAccount.get(acc?.id ?? '') ?? 0
  const [a, setA] = useState<Account>(() => acc ?? { id: uid(), name: '', kind: 'bank', color: COLORS[data.accounts.length % COLORS.length], spendable: true })
  const [actual, setActual] = useState('')
  const [why, setWhy] = useState('')
  return (
    <Sheet open onClose={onClose} title={acc ? a.name || 'Account' : 'New account'}>
      <div className="space-y-3">
        <input className="field" placeholder="Name (e.g. UBL, SadaPay, Cash)" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} />
        <select className="field" value={a.kind} onChange={(e) => setA({ ...a, kind: e.target.value as Account['kind'] })}>
          <option value="bank">Bank account</option>
          <option value="wallet">Mobile wallet</option>
          <option value="cash">Cash</option>
          <option value="savings">Savings</option>
        </select>
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setA({ ...a, color: c })} className="h-8 w-8 rounded-full" style={{ background: c, outline: a.color === c ? '2px solid white' : 'none', outlineOffset: 2 }} aria-label={c} />
          ))}
        </div>
        <label className="flex items-center justify-between rounded-2xl bg-white/[.04] px-4 py-3 text-sm">
          <span>
            Count as spendable
            <span className="block text-xs text-muted">Turn off for savings you keep aside</span>
          </span>
          <input type="checkbox" checked={a.spendable} onChange={(e) => setA({ ...a, spendable: e.target.checked })} className="h-5 w-5" />
        </label>
        {acc && (
          <div className="rounded-2xl bg-white/[.04] p-3">
            <div className="mb-2 text-sm">
              Balance in SpendWise: <span className="figure">{money(bal)}</span>
            </div>
            <div className="flex gap-2">
              <input className="field !py-2" inputMode="decimal" placeholder="Actual balance now" value={actual} onChange={(e) => setActual(e.target.value.replace(/[^0-9.-]/g, ''))} />
              <Press
                onClick={() => {
                  const target = Number(actual)
                  if (actual === '' || !Number.isFinite(target)) return toast('Enter the real balance')
                  const diff = Math.round((target - bal) * 100) / 100
                  if (diff === 0) return toast('Already matches')
                  saveTx({ id: uid(), type: 'adjustment', amount: diff, accountId: acc.id, date: today(), time: nowTime(), note: why.trim() || `Balance adjustment to match actual ${money(target)}`, createdAt: Date.now() })
                  toast(`Adjusted by ${money(diff, true)}`)
                  setActual('')
                }}
                className="shrink-0 rounded-2xl bg-white px-4 text-sm font-semibold text-black"
              >
                Match
              </Press>
            </div>
            <input className="field mt-2 !py-2 text-sm" placeholder="Reason (optional)" value={why} onChange={(e) => setWhy(e.target.value)} />
            <p className="mt-2 text-[11px] text-faint">Adds a labeled adjustment. It changes the balance but not your income or spending totals.</p>
          </div>
        )}
        <div className="flex gap-2">
          {acc && (
            <Press
              onClick={() => {
                saveAccount({ ...a, archived: !a.archived })
                onClose()
              }}
              className="rounded-2xl bg-white/8 px-4 text-sm"
            >
              {a.archived ? 'Unhide' : 'Hide'}
            </Press>
          )}
          <Press
            onClick={() => {
              if (!a.name.trim()) return toast('Give it a name')
              saveAccount({ ...a, name: a.name.trim() })
              onClose()
            }}
            className="h-12 flex-1 rounded-2xl bg-white font-bold text-black"
          >
            Save
          </Press>
        </div>
      </div>
    </Sheet>
  )
}

function RecurringSheet({ r, onClose }: { r: Recurring | null; onClose: () => void }) {
  const { data, saveRecurring, deleteRecurring, toast } = useStore()
  const exp = data.categories.find((c) => c.kind === 'expense' && !data.categories.some((k) => k.parentId === c.id))
  const [x, setX] = useState<Recurring>(
    () => r ?? { id: uid(), type: 'expense', amount: 0, categoryId: exp?.id ?? '', accountId: data.accounts[0]?.id ?? '', note: '', freq: 'monthly', dayOfMonth: 1, weekday: 0, startDate: today(), active: true },
  )
  const leafs = data.categories.filter((c) => c.kind === x.type && !data.categories.some((k) => k.parentId === c.id))
  const name = (c: Category) => {
    const p = data.categories.find((k) => k.id === c.parentId)
    return `${c.icon} ${p ? `${p.name} › ` : ''}${c.name}`
  }
  return (
    <Sheet open onClose={onClose} title={r ? 'Edit repeating entry' : 'New repeating entry'}>
      <div className="space-y-3">
        <Segmented
          id="rtype"
          value={x.type}
          onChange={(v) => setX({ ...x, type: v, categoryId: data.categories.find((c) => c.kind === v)?.id ?? '' })}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        <input className="field" placeholder="Name (e.g. Mobile package)" value={x.note} onChange={(e) => setX({ ...x, note: e.target.value })} />
        <input className="field" inputMode="decimal" placeholder="Amount" value={x.amount || ''} onChange={(e) => setX({ ...x, amount: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 })} />
        <select className="field" value={x.categoryId} onChange={(e) => setX({ ...x, categoryId: e.target.value })}>
          {leafs.map((c) => (
            <option key={c.id} value={c.id}>
              {name(c)}
            </option>
          ))}
        </select>
        <select className="field" value={x.accountId} onChange={(e) => setX({ ...x, accountId: e.target.value })}>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select className="field" value={x.freq} onChange={(e) => setX({ ...x, freq: e.target.value as Recurring['freq'] })}>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
          </select>
          {x.freq === 'weekly' ? (
            <select className="field" value={x.weekday ?? 0} onChange={(e) => setX({ ...x, weekday: Number(e.target.value) })}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  on {d}
                </option>
              ))}
            </select>
          ) : (
            <select className="field" value={x.dayOfMonth ?? 1} onChange={(e) => setX({ ...x, dayOfMonth: Number(e.target.value) })}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  on day {d}
                </option>
              ))}
            </select>
          )}
        </div>
        <label className="block text-xs text-muted">
          Starts
          <input type="date" className="field mt-1" value={x.startDate} onChange={(e) => setX({ ...x, startDate: e.target.value, lastPosted: undefined })} />
        </label>
        <label className="flex items-center justify-between rounded-2xl bg-white/[.04] px-4 py-3 text-sm">
          Active
          <input type="checkbox" checked={x.active} onChange={(e) => setX({ ...x, active: e.target.checked })} className="h-5 w-5" />
        </label>
        <p className="text-[11px] text-faint">SpendWise adds it automatically on the day, when you open the app. You can edit or delete the entry it adds.</p>
        <div className="flex gap-2">
          {r && (
            <Press
              onClick={() => {
                deleteRecurring(r.id)
                onClose()
              }}
              className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"
              aria-label="Delete"
            >
              <Trash2 size={18} />
            </Press>
          )}
          <Press
            onClick={() => {
              if (!x.note.trim() || x.amount <= 0) return toast('Add a name and amount')
              saveRecurring({ ...x, note: x.note.trim() })
              toast('Saved')
              onClose()
            }}
            className="h-12 flex-1 rounded-2xl bg-white font-bold text-black"
          >
            Save
          </Press>
        </div>
      </div>
    </Sheet>
  )
}

function CategorySheet({ onClose }: { onClose: () => void }) {
  const { data, saveCategory, deleteCategory, toast } = useStore()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🏷️')
  const [kind, setKind] = useState<'expense' | 'income'>('expense')
  const [parent, setParent] = useState('')
  const parents = data.categories.filter((c) => c.kind === kind && !c.parentId)
  const used = new Set(data.transactions.map((t) => t.categoryId))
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
                  {!used.has(c.id) && !data.categories.some((k) => k.parentId === c.id) && (
                    <button type="button" onClick={() => deleteCategory(c.id)} className="text-rose-300/80" aria-label={`Delete ${c.name}`}>
                      <Trash2 size={14} />
                    </button>
                  )}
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
        <p className="text-[11px] text-faint">Categories in use can't be deleted, so old entries keep their names.</p>
      </div>
    </Sheet>
  )
}

export function Settings() {
  const { data, replaceAll, mergeImport, eraseDevice, sync, toast } = useStore()
  const bal = balances(data)
  const [acc, setAcc] = useState<Account | null | undefined>(undefined)
  const [rec, setRec] = useState<Recurring | null | undefined>(undefined)
  const [cats, setCats] = useState(false)
  const [paste, setPaste] = useState(false)
  const [text, setText] = useState('')
  const [kept, setKept] = useState<Persistence>('unknown')
  const [backupAt, setBackupAt] = useState(lastBackup)
  useEffect(() => {
    void storageState().then(setKept)
  }, [])
  /** a backup file waiting for you to choose: add what's missing, or replace everything */
  const [pending, setPending] = useState<AppData | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const catName = (id: string) => data.categories.find((c) => c.id === id)

  const doImport = (raw: string) => {
    try {
      const d = validate(JSON.parse(raw))
      setPaste(false)
      setText('')
      // with sync on, an import reaches every device, so always ask how
      if (data.transactions.length > 0 || sync.code) return setPending(d)
      replaceAll(d)
      toast(`Imported ${d.transactions.length} entries`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not read that file')
    }
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      <Tile tilt={false}>
        <div className="mb-3 flex items-center justify-between">
          <span className="tile-label">Accounts</span>
          <Press onClick={() => setAcc(null)} className="liquid flex items-center gap-1 rounded-full px-3 py-1.5 text-xs">
            <Plus size={13} /> Add
          </Press>
        </div>
        <div className="space-y-1">
          {data.accounts.map((a) => (
            <Press key={a.id} onClick={() => setAcc(a)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-white/[.04] ${a.archived ? 'opacity-40' : ''}`} whileHover={{ scale: 1.01 }}>
              <span className="h-3 w-3 rounded-full" style={{ background: a.color }} />
              <span className="flex-1">
                {a.name}
                <span className="block text-[11px] text-muted">
                  {a.kind}
                  {a.spendable ? '' : ' · kept aside'}
                </span>
              </span>
              <span className="figure">{money(bal.byAccount.get(a.id) ?? 0)}</span>
            </Press>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-faint">Tap an account to rename it or match its balance to your real one.</p>
      </Tile>

      <Tile tilt={false} delay={0.05}>
        <div className="mb-3 flex items-center justify-between">
          <span className="tile-label flex items-center gap-1.5">
            <Repeat size={12} /> Repeating
          </span>
          <Press onClick={() => setRec(null)} className="liquid flex items-center gap-1 rounded-full px-3 py-1.5 text-xs">
            <Plus size={13} /> Add
          </Press>
        </div>
        {data.recurring.length ? (
          <div className="space-y-1">
            {data.recurring.map((r) => {
              const nx = upcoming(r, today(), 1)[0]
              return (
                <Press key={r.id} onClick={() => setRec(r)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-white/[.04] ${r.active ? '' : 'opacity-40'}`} whileHover={{ scale: 1.01 }}>
                  <span className="text-xl">{catName(r.categoryId)?.icon ?? '🔁'}</span>
                  <span className="flex-1">
                    {r.note}
                    <span className="block text-[11px] text-muted">
                      {r.freq === 'weekly' ? `Every ${WEEKDAYS[r.weekday ?? 0]}` : `Monthly on day ${r.dayOfMonth}`}
                      {nx && r.active ? ` · next ${fmtDay(nx)}` : ''}
                    </span>
                  </span>
                  <span className="figure">{money(r.amount)}</span>
                </Press>
              )
            })}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted">No repeating bills yet.</p>
        )}
      </Tile>

      <SyncTile delay={0.08} />

      <Tile tilt={false} delay={0.1}>
        <div className="tile-label mb-3">Your data</div>
        <div className="grid grid-cols-2 gap-2">
          <Press
            onClick={() => {
              download(data)
              setBackupAt(Date.now())
            }}
            className="liquid flex flex-col items-center gap-1.5 rounded-2xl py-4 text-xs font-semibold">
            <Download size={18} /> Back up (JSON)
          </Press>
          <Press onClick={() => file.current?.click()} className="liquid flex flex-col items-center gap-1.5 rounded-2xl py-4 text-xs font-semibold">
            <Upload size={18} /> Import file
          </Press>
          <Press onClick={() => setPaste(true)} className="liquid flex flex-col items-center gap-1.5 rounded-2xl py-4 text-xs font-semibold">
            <FileUp size={18} /> Paste backup
          </Press>
          <Press onClick={() => toCSV(data)} className="liquid flex flex-col items-center gap-1.5 rounded-2xl py-4 text-xs font-semibold">
            <Download size={18} /> Export CSV
          </Press>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) doImport(await f.text())
            e.target.value = ''
          }}
        />
        <Press onClick={() => setCats(true)} className="mt-2 w-full rounded-2xl bg-white/6 py-3 text-sm">
          Manage categories
        </Press>
        <Press
          onClick={() => {
            if (confirm('Erase everything on this device? Sync is turned off here first, so your other devices keep their entries.')) {
              eraseDevice()
              toast('Erased')
            }
          }}
          className="mt-2 w-full rounded-2xl bg-rose-500/10 py-3 text-sm text-rose-300"
        >
          Erase all data on this device
        </Press>
      </Tile>

      <Tile tilt={false} delay={0.15}>
        <div className="flex gap-3">
          <ShieldCheck className="shrink-0 text-emerald-300" />
          <div className="text-sm text-muted">
            <p className="mb-2 font-semibold text-white">Private by design</p>
            <p>{sync.code ? 'Your entries are kept in this browser and, locked with your sync code, in the sync copy. Without the code nobody can read them.' : 'Everything you enter stays in this browser on this device. Nothing is sent anywhere unless you turn on sync.'} Back up now and then, because clearing your browser data clears SpendWise on that device.</p>
            <p className="mt-2">
              {data.transactions.length} entries · {data.accounts.length} accounts · last backup {backupAt ? fmtDay(toISO(new Date(backupAt))) : 'never'}
            </p>
            {kept === 'kept' && <p className="mt-2 text-emerald-200/80">This browser has agreed to keep your data until you clear it.</p>}
            {kept === 'may-clear' && (
              <p className="mt-2">
                This browser may clear your data if you don't open SpendWise for a while. Adding it to your Home Screen helps.{' '}
                <button type="button" className="underline" onClick={() => void askToKeep(true).then(setKept)}>
                  Ask to keep it
                </button>
              </p>
            )}
          </div>
        </div>
      </Tile>

      {acc !== undefined && <AccountSheet acc={acc} onClose={() => setAcc(undefined)} />}
      {rec !== undefined && <RecurringSheet r={rec} onClose={() => setRec(undefined)} />}
      {cats && <CategorySheet onClose={() => setCats(false)} />}
      <Sheet open={!!pending} onClose={() => setPending(null)} title="Import backup">
        {pending && (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              This file has {pending.transactions.length} entries. You have {data.transactions.length} here.
            </p>
            <Press
              onClick={() => {
                const added = mergeImport(pending)
                setPending(null)
                toast(added ? `Added ${added} ${added === 1 ? 'entry' : 'entries'} from the file` : 'Nothing new in that file')
              }}
              className="w-full rounded-2xl bg-white px-4 py-3 text-left text-black"
            >
              <span className="block font-bold">Add missing entries</span>
              <span className="block text-xs text-black/60">Adds what the file has that isn't here. Nothing here is changed or removed{sync.code ? ', on any device' : ''}.</span>
            </Press>
            <Press
              onClick={() => {
                if (sync.code && !confirm('Replace everything on all your synced devices with this file?')) return
                replaceAll(pending)
                setPending(null)
                toast(`Imported ${pending.transactions.length} entries`)
              }}
              className="w-full rounded-2xl bg-rose-500/10 px-4 py-3 text-left text-rose-200"
            >
              <span className="block font-bold">Replace everything</span>
              <span className="block text-xs text-rose-200/70">
                {sync.code
                  ? 'Sync is on, so your other devices change too: entries added or edited since this backup are deleted or undone on all of them.'
                  : 'Everything on this device becomes the file. Entries added or edited since this backup are removed or undone.'}
              </span>
            </Press>
          </div>
        )}
      </Sheet>
      <Sheet open={paste} onClose={() => setPaste(false)} title="Paste backup">
        <textarea className="field h-48 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the contents of a SpendWise .json file" />
        <Press onClick={() => doImport(text)} className="mt-3 h-12 w-full rounded-2xl bg-white font-bold text-black">
          Import
        </Press>
      </Sheet>
    </div>
  )
}
