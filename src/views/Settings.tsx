import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Download, FileUp, Plus, Repeat, ShieldCheck, Tags, Upload } from 'lucide-react'
import { useActions, useData, useSync } from '../lib/store'
import { balances } from '../lib/calc'
import { WEEKDAYS, fmtDay, toISO, today } from '../lib/dates'
import { money } from '../lib/format'
import { download, toCSV, validate } from '../lib/io'
import { askToKeep, lastBackup, storageState, type Persistence } from '../lib/device'
import { monthlyLabel, upcoming } from '../lib/recurring'
import type { Account, AppData, Recurring } from '../lib/types'
import { Press, Sheet, Tile } from '../components/ui'
import { SyncTile } from '../components/SyncTile'
import { AccountSheet } from './settings/AccountSheet'
import { RecurringSheet } from './settings/RecurringSheet'
import { CategorySheet } from './settings/CategorySheet'

export function Settings() {
  const data = useData()
  const sync = useSync()
  const { replaceAll, mergeImport, eraseDevice, toast } = useActions()
  const bal = balances(data)
  const [acc, setAcc] = useState<Account | null | undefined>(undefined)
  const [rec, setRec] = useState<Recurring | null | undefined>(undefined)
  const [cats, setCats] = useState(false)
  const [confirmErase, setConfirmErase] = useState(false)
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
          <Press onClick={() => setAcc(null)} className="liquid flex min-h-11 items-center gap-1 rounded-full px-4 text-xs">
            <Plus size={13} /> Add
          </Press>
        </div>
        <div className="space-y-1">
          {data.accounts.map((a) => (
            <Press key={a.id} onClick={() => setAcc(a)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-white/[.04] ${a.archived ? 'opacity-40' : ''}`} whileHover={{ scale: 1.01 }}>
              <span className="h-3 w-3 rounded-full" style={{ background: a.color }} />
              <span className="flex-1">
                {a.name}
                <span className="block text-xs text-muted">
                  {a.kind}
                  {a.spendable ? '' : ' · kept aside'}
                </span>
              </span>
              <span className="figure">{money(bal.byAccount.get(a.id) ?? 0)}</span>
            </Press>
          ))}
        </div>
        <p className="mt-2 text-xs text-faint">Tap an account to rename it or match its balance to your real one.</p>
      </Tile>

      <Tile tilt={false} delay={0.05}>
        <div className="mb-3 flex items-center justify-between">
          <span className="tile-label flex items-center gap-1.5">
            <Repeat size={12} /> Repeating
          </span>
          <Press onClick={() => setRec(null)} className="liquid flex min-h-11 items-center gap-1 rounded-full px-4 text-xs">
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
                    <span className="block text-xs text-muted">
                      {r.freq === 'weekly' ? `Every ${WEEKDAYS[r.weekday ?? 0]}` : monthlyLabel(r)}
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

      <Tile tilt={false} delay={0.06}>
        <Press onClick={() => setCats(true)} className="flex min-h-11 w-full items-center gap-3 text-left">
          <Tags size={18} className="shrink-0 text-cyan-300" />
          <span className="flex-1">
            <span className="block font-semibold">Categories</span>
            <span className="block text-xs text-muted">Add, rename, reorder or delete categories</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-white/40" />
        </Press>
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
      </Tile>

      <Tile tilt={false} delay={0.15}>
        <div className="flex gap-3">
          <ShieldCheck className="shrink-0 text-emerald-300" />
          <div className="text-sm text-muted">
            <p className="mb-2 font-semibold text-white">Private by design</p>
            <p>{sync.code ? 'Your entries are kept in this browser and, locked with your sync code, in the sync copy. Without the code nobody can read them.' : 'Everything you enter stays in this browser on this device. Nothing is sent anywhere unless you turn on sync.'} Back up now and then, because clearing your browser data clears SpendWise on that device.</p>
            <p className="mt-2">
              {plural(data.transactions.length, 'entry', 'entries')} · {plural(data.accounts.length, 'account', 'accounts')} · last backup {backupAt ? fmtDay(toISO(new Date(backupAt))) : 'never'}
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

      <Tile tilt={false} delay={0.2} className="border-rose-400/20">
        <div className="tile-label mb-2 text-rose-300/90">Erase this device</div>
        <p className="mb-3 text-sm text-muted">Deletes every entry, account and budget in this browser. Sync is turned off here first, so your other devices keep their entries. Back up first if you might want them back.</p>
        {confirmErase ? (
          <div className="flex gap-2">
            <Press onClick={() => setConfirmErase(false)} className="min-h-11 flex-1 rounded-2xl bg-white/8 text-sm font-semibold">
              Keep my data
            </Press>
            <Press
              onClick={() => {
                eraseDevice()
                setConfirmErase(false)
                toast('Erased')
              }}
              className="min-h-11 flex-1 rounded-2xl bg-rose-500/80 text-sm font-semibold text-white"
            >
              Erase everything
            </Press>
          </div>
        ) : (
          <Press onClick={() => setConfirmErase(true)} className="min-h-11 w-full rounded-2xl bg-rose-500/10 text-sm text-rose-300">
            Erase all data on this device
          </Press>
        )}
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

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
