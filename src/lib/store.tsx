import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Account, AppData, Category, MonthlyPlan, PeriodBudget, Recurring, Transaction } from './types'
import { emptyData } from './defaults'
import { dueDates } from './recurring'
import { today } from './dates'
import { uid } from './format'
import { validate } from './io'
import { loadMeta, merge, pull, push, saveMeta, sameData, stampChanges, type Envelope, type SyncMeta } from './sync'

const KEY = 'spendwise:v1'

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return validate(JSON.parse(raw))
  } catch {
    /* corrupted storage falls back to empty */
  }
  return emptyData()
}

/** post any recurring entries that have come due */
function postRecurring(d: AppData): { data: AppData; posted: Transaction[] } {
  const t = today()
  const posted: Transaction[] = []
  const recurring = d.recurring.map((r) => {
    const have = new Set(d.transactions.map((x) => x.id))
    const dates = dueDates(r, t).filter((date) => !have.has(`r-${r.id}-${date}`))
    if (!dates.length) return r
    for (const date of dates)
      posted.push({
        // same id on every device, so two synced devices never post the same bill twice
        id: `r-${r.id}-${date}`,
        type: r.type,
        date,
        amount: r.amount,
        categoryId: r.categoryId,
        accountId: r.accountId,
        note: r.note,
        recurringId: r.id,
        createdAt: Date.now(),
      })
    return { ...r, lastPosted: dates[dates.length - 1] }
  })
  if (!posted.length) return { data: d, posted }
  return { data: { ...d, recurring, transactions: [...d.transactions, ...posted] }, posted }
}

interface Toast {
  id: string
  text: string
  undo?: () => void
}

export interface SyncState {
  code?: string
  status: 'off' | 'syncing' | 'ok' | 'error'
  error?: string
  lastSync?: number
}

interface Store {
  data: AppData
  sync: SyncState
  startSync: (code: string, fresh: boolean) => Promise<boolean>
  stopSync: () => void
  syncNow: () => void
  eraseDevice: () => void
  saveTx: (t: Transaction) => void
  deleteTx: (id: string) => void
  replaceAll: (d: AppData) => void
  saveAccount: (a: Account) => void
  saveCategory: (c: Category) => void
  deleteCategory: (id: string) => void
  saveRecurring: (r: Recurring) => void
  deleteRecurring: (id: string) => void
  savePeriod: (p: PeriodBudget) => void
  deletePeriod: (id: string) => void
  setPlan: (p: MonthlyPlan) => void
  toasts: Toast[]
  toast: (text: string, undo?: () => void) => void
  dismiss: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load)
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((text: string, undo?: () => void) => {
    const id = uid()
    setToasts((ts) => [...ts.slice(-2), { id, text, undo }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), undo ? 5000 : 3200)
  }, [])
  const dismiss = useCallback((id: string) => setToasts((ts) => ts.filter((x) => x.id !== id)), [])

  // recurring check on open and whenever the tab regains focus (new day)
  useEffect(() => {
    const run = () =>
      setData((d) => {
        const { data: nd, posted } = postRecurring(d)
        if (posted.length) setTimeout(() => toast(`Added ${posted.length} repeating ${posted.length > 1 ? 'entries' : 'entry'}: ${[...new Set(posted.map((p) => p.note))].join(', ')}`), 400)
        return nd
      })
    run()
    const onVis = () => document.visibilityState === 'visible' && run()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [toast])

  /* ---------- sync ---------- */
  const meta = useRef<SyncMeta>(loadMeta())
  const prev = useRef<AppData>(data)
  const dataRef = useRef<AppData>(data)
  dataRef.current = data
  const fromRemote = useRef(false)
  const busy = useRef(false)
  const again = useRef(false)
  const pushTimer = useRef<number | undefined>(undefined)
  const [sync, setSync] = useState<SyncState>(() => ({ code: meta.current.code, status: meta.current.code ? 'ok' : 'off', lastSync: meta.current.lastSync }))

  const runSync = useCallback(async (): Promise<boolean> => {
    const code = meta.current.code
    if (!code) return false
    if (busy.current) {
      again.current = true
      return true
    }
    busy.current = true
    setSync((s) => ({ ...s, status: 'syncing', error: undefined }))
    try {
      for (let round = 0; round < 3; round++) {
        const snapshot = dataRef.current
        const remote = await pull(code)
        const local: Envelope = { data: snapshot, stamps: meta.current.stamps, dead: meta.current.dead }
        const merged = remote ? merge(local, remote) : local
        if (dataRef.current !== snapshot) continue // you edited while we were fetching; go again with the edit
        const changedLocal = !sameData(merged.data, snapshot)
        const changedRemote = !remote || !sameData(merged.data, remote.data) || JSON.stringify([merged.stamps, merged.dead]) !== JSON.stringify([remote.stamps, remote.dead])
        if (changedRemote) await push(code, merged)
        if (dataRef.current !== snapshot) continue
        meta.current = { ...meta.current, stamps: merged.stamps, dead: merged.dead, lastSync: Date.now() }
        saveMeta(meta.current)
        if (changedLocal) {
          fromRemote.current = true
          setData(merged.data)
        }
        break
      }
      setSync({ code, status: 'ok', lastSync: meta.current.lastSync })
      return true
    } catch (e) {
      const msg = e instanceof TypeError ? "Couldn't reach the sync server. Your entries are safe on this device." : (e as Error).message
      setSync((s) => ({ ...s, status: 'error', error: msg }))
      return false
    } finally {
      busy.current = false
      if (again.current) {
        again.current = false
        setTimeout(() => void runSync(), 300)
      }
    }
  }, [])

  // save locally, note what changed, and send changes to other devices
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      toast('Could not save on this device (storage full?)')
    }
    if (prev.current === data) return
    if (fromRemote.current) {
      fromRemote.current = false
    } else {
      meta.current = stampChanges(prev.current, data, meta.current)
      saveMeta(meta.current)
      if (meta.current.code) {
        window.clearTimeout(pushTimer.current)
        pushTimer.current = window.setTimeout(() => void runSync(), 1200)
      }
    }
    prev.current = data
  }, [data, toast, runSync])

  // pick up changes from other devices: on open, when you come back to the app, and every 45s while open
  useEffect(() => {
    void runSync()
    const onVis = () => document.visibilityState === 'visible' && void runSync()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onVis)
    const iv = window.setInterval(() => document.visibilityState === 'visible' && void runSync(), 45_000)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onVis)
      window.clearInterval(iv)
    }
  }, [runSync])

  const startSync = useCallback(
    async (code: string, fresh: boolean) => {
      const m = meta.current
      if (fresh) {
        // this device is the starting copy: mark everything on it as current
        const now = Date.now()
        const stamps = { ...m.stamps }
        const d = dataRef.current
        for (const c of ['accounts', 'categories', 'transactions', 'recurring', 'periodBudgets'] as const)
          for (const x of d[c] as { id: string }[]) stamps[`${c}:${x.id}`] = now
        stamps.plan = now
        stamps.currency = now
        meta.current = { ...m, code, stamps }
      } else {
        // joining: a device that has never been edited takes the synced copy as it is
        const pristine = !Object.keys(m.stamps).length && !Object.keys(m.dead).length
        meta.current = { ...m, code }
        if (pristine) {
          try {
            const remote = await pull(code)
            if (!remote) {
              meta.current = { ...m }
              setSync({ status: 'error', error: 'No synced data found for this code. Check it and try again.' })
              return false
            }
            meta.current = { code, stamps: remote.stamps, dead: remote.dead, lastSync: Date.now() }
            saveMeta(meta.current)
            fromRemote.current = true
            setData(remote.data)
            setSync({ code, status: 'ok', lastSync: meta.current.lastSync })
            return true
          } catch (e) {
            meta.current = { ...m }
            const msg = e instanceof TypeError ? "Couldn't reach the sync server. Check your internet and try again." : (e as Error).message
            setSync({ status: 'error', error: msg })
            return false
          }
        }
      }
      saveMeta(meta.current)
      setSync({ code, status: 'syncing' })
      const ok = await runSync()
      if (!ok && !fresh) {
        meta.current = { ...meta.current, code: undefined }
        saveMeta(meta.current)
      }
      return ok
    },
    [runSync],
  )

  const stopSync = useCallback(() => {
    meta.current = { ...meta.current, code: undefined, lastSync: undefined }
    saveMeta(meta.current)
    setSync({ status: 'off' })
  }, [])

  const upsert = <T extends { id: string }>(list: T[], item: T) =>
    list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

  const store = useMemo<Store>(
    () => ({
      data,
      sync,
      startSync,
      stopSync,
      syncNow: () => void runSync(),
      eraseDevice: () => {
        // leaves other devices untouched: sync is turned off here first, and nothing is sent
        meta.current = { stamps: {}, dead: {} }
        saveMeta(meta.current)
        setSync({ status: 'off' })
        fromRemote.current = true
        setData(emptyData())
      },
      toasts,
      toast,
      dismiss,
      saveTx: (t) => setData((d) => ({ ...d, transactions: upsert(d.transactions, t) })),
      deleteTx: (id) =>
        setData((d) => {
          const gone = d.transactions.find((t) => t.id === id)
          if (gone) toast('Deleted', () => setData((dd) => ({ ...dd, transactions: [...dd.transactions, gone] })))
          return { ...d, transactions: d.transactions.filter((t) => t.id !== id) }
        }),
      replaceAll: (nd) => {
        const { data: posted } = postRecurring(nd)
        setData(posted)
      },
      saveAccount: (a) => setData((d) => ({ ...d, accounts: upsert(d.accounts, a) })),
      saveCategory: (c) => setData((d) => ({ ...d, categories: upsert(d.categories, c) })),
      deleteCategory: (id) =>
        setData((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id && c.parentId !== id) })),
      saveRecurring: (r) => setData((d) => postRecurring({ ...d, recurring: upsert(d.recurring, r) }).data),
      deleteRecurring: (id) => setData((d) => ({ ...d, recurring: d.recurring.filter((r) => r.id !== id) })),
      savePeriod: (p) => setData((d) => ({ ...d, periodBudgets: upsert(d.periodBudgets, p) })),
      deletePeriod: (id) => setData((d) => ({ ...d, periodBudgets: d.periodBudgets.filter((p) => p.id !== id) })),
      setPlan: (p) => setData((d) => ({ ...d, plan: p })),
    }),
    [data, toasts, toast, dismiss, sync, startSync, stopSync, runSync],
  )
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
