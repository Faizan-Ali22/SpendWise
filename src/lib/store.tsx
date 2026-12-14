import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Account, AppData, Category, MonthlyPlan, PeriodBudget, Recurring, Transaction } from './types'
import { emptyData } from './defaults'
import { dueDates } from './recurring'
import { today } from './dates'
import { uid } from './format'
import { validate } from './io'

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
    const dates = dueDates(r, t)
    if (!dates.length) return r
    for (const date of dates)
      posted.push({
        id: uid(),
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

interface Store {
  data: AppData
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

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      toast('Could not save on this device (storage full?)')
    }
  }, [data, toast])

  const upsert = <T extends { id: string }>(list: T[], item: T) =>
    list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

  const store = useMemo<Store>(
    () => ({
      data,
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
    [data, toasts, toast, dismiss],
  )
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
