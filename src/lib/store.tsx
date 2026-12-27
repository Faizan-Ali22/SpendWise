import { createContext, useContext, useMemo, type ReactNode } from 'react'
import type { Account, AppData, Category, MonthlyPlan, PeriodBudget, Recurring, SetAside, Transaction } from './types'
import { mergeBackup } from './io'
import { removeCategory } from './categories'
import { ToastProvider, useToast, type ShowToast } from './toasts'
import { useSyncedData, type SyncState } from './sync-engine'

export type { SyncState } from './sync-engine'
export { useToast, useToastList } from './toasts'

export interface Actions {
  saveTx: (t: Transaction) => void
  deleteTx: (id: string) => void
  /** make this file the data everywhere (other synced devices too) */
  replaceAll: (d: AppData) => void
  /** add what the file has and this device doesn't; returns how many entries were added */
  mergeImport: (d: AppData) => number
  saveAccount: (a: Account) => void
  saveCategory: (c: Category) => void
  /** moveTo is needed when entries, repeating entries or budget lines use it */
  deleteCategory: (id: string, moveTo?: string) => void
  saveRecurring: (r: Recurring) => void
  deleteRecurring: (id: string) => void
  savePeriod: (p: PeriodBudget) => void
  deletePeriod: (id: string) => void
  saveSetAside: (x: SetAside) => void
  deleteSetAside: (id: string) => void
  setPlan: (p: MonthlyPlan) => void
  /** clear this device (other devices keep their data) */
  eraseDevice: () => void
  toast: ShowToast
}

export interface SyncControls extends SyncState {
  startSync: (code: string, fresh: boolean) => Promise<boolean>
  stopSync: () => void
  syncNow: () => void
}

// Separate contexts so each part of the app re-renders only for what it shows:
// a sync check or a toast no longer redraws every tab.
const DataCtx = createContext<AppData | null>(null)
const ActionsCtx = createContext<Actions | null>(null)
const SyncCtx = createContext<SyncControls | null>(null)

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

function DataProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const { data, setData, current, withPosts, deadMarks, sync, startSync, stopSync, runSync, eraseDevice } = useSyncedData(toast)

  const actions = useMemo<Actions>(
    () => ({
      toast,
      eraseDevice,
      saveTx: (t) => setData((d) => ({ ...d, transactions: upsert(d.transactions, t) })),
      deleteTx: (id) =>
        setData((d) => {
          const gone = d.transactions.find((t) => t.id === id)
          if (gone) toast('Deleted', () => setData((dd) => ({ ...dd, transactions: [...dd.transactions, gone] })))
          return { ...d, transactions: d.transactions.filter((t) => t.id !== id) }
        }),
      replaceAll: (nd) => setData(withPosts(nd)),
      mergeImport: (file) => {
        const { data: nd, added } = mergeBackup(current(), file, deadMarks())
        setData(withPosts(nd))
        return added
      },
      saveAccount: (a) => setData((d) => ({ ...d, accounts: upsert(d.accounts, a) })),
      saveCategory: (c) => setData((d) => ({ ...d, categories: upsert(d.categories, c) })),
      deleteCategory: (id, moveTo) => setData((d) => removeCategory(d, id, moveTo)),
      saveRecurring: (r) => setData((d) => withPosts({ ...d, recurring: upsert(d.recurring, r) })),
      deleteRecurring: (id) => setData((d) => ({ ...d, recurring: d.recurring.filter((r) => r.id !== id) })),
      savePeriod: (p) => setData((d) => ({ ...d, periodBudgets: upsert(d.periodBudgets, p) })),
      deletePeriod: (id) => setData((d) => ({ ...d, periodBudgets: d.periodBudgets.filter((p) => p.id !== id) })),
      saveSetAside: (x) => setData((d) => ({ ...d, setAside: upsert(d.setAside, x) })),
      deleteSetAside: (id) => setData((d) => ({ ...d, setAside: d.setAside.filter((x) => x.id !== id) })),
      setPlan: (p) => setData((d) => ({ ...d, plan: p })),
    }),
    [toast, eraseDevice, setData, withPosts, current, deadMarks],
  )
  const controls = useMemo<SyncControls>(() => ({ ...sync, startSync, stopSync, syncNow: () => void runSync() }), [sync, startSync, stopSync, runSync])

  return (
    <ActionsCtx.Provider value={actions}>
      <SyncCtx.Provider value={controls}>
        <DataCtx.Provider value={data}>{children}</DataCtx.Provider>
      </SyncCtx.Provider>
    </ActionsCtx.Provider>
  )
}

export function StoreProvider({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <DataProvider>{children}</DataProvider>
    </ToastProvider>
  )
}

function need<T>(v: T | null): T {
  if (!v) throw new Error('StoreProvider missing')
  return v
}

/** all entries, accounts, categories and budgets */
export const useData = () => need(useContext(DataCtx))
/** everything that changes data, plus toast; stable, so it never causes a redraw by itself */
export const useActions = () => need(useContext(ActionsCtx))
/** sync status and controls */
export const useSync = () => need(useContext(SyncCtx))
