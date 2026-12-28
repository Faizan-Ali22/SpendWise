import type { AppData, BudgetLine, Category, MonthlyPlan, Transaction } from './types'

export const catIndex = (cats: Category[]) => new Map(cats.map((c) => [c.id, c]))

export const rootId = (id: string | undefined, idx: Map<string, Category>) => {
  if (!id) return 'uncategorized'
  const c = idx.get(id)
  return c?.parentId ?? id
}

/** does a transaction category belong to one of `ids` (parents include children) */
export const inCats = (id: string | undefined, ids: string[], idx: Map<string, Category>) => {
  if (!id) return false
  if (ids.includes(id)) return true
  const p = idx.get(id)?.parentId
  return !!p && ids.includes(p)
}

export const inRange = (t: Transaction, start: string, end: string) => t.date >= start && t.date <= end

export function totals(txs: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export function balances(data: AppData, upTo?: string) {
  const b = new Map<string, number>(data.accounts.map((a) => [a.id, 0]))
  const add = (id: string | undefined, n: number) => {
    if (!id) return
    b.set(id, (b.get(id) ?? 0) + n)
  }
  for (const t of data.transactions) {
    if (upTo && t.date > upTo) continue
    if (t.type === 'income') add(t.accountId, t.amount)
    else if (t.type === 'expense') add(t.accountId, -t.amount)
    else if (t.type === 'transfer') {
      add(t.accountId, -t.amount)
      add(t.toAccountId, t.amount)
    } else add(t.accountId, t.amount)
  }
  let spendable = 0
  let total = 0
  for (const a of data.accounts) {
    if (a.archived) continue
    const v = b.get(a.id) ?? 0
    total += v
    if (a.spendable) spendable += v
  }
  return { byAccount: b, spendable, total }
}

export interface Slice {
  id: string
  name: string
  icon: string
  color: string
  value: number
}

export function byCategory(txs: Transaction[], cats: Category[], kind: 'expense' | 'income', parent?: string): Slice[] {
  const idx = catIndex(cats)
  const m = new Map<string, number>()
  for (const t of txs) {
    if (t.type !== kind) continue
    let key: string
    if (parent) {
      if (rootId(t.categoryId, idx) !== parent) continue
      key = t.categoryId ?? 'uncategorized'
    } else key = rootId(t.categoryId, idx)
    m.set(key, (m.get(key) ?? 0) + t.amount)
  }
  return [...m.entries()]
    .map(([id, value]) => {
      const c = idx.get(id)
      return { id, value, name: c?.name ?? 'Uncategorized', icon: c?.icon ?? '❔', color: c?.color ?? '#64748b' }
    })
    .sort((a, b) => b.value - a.value)
}

export function lineSpending(lines: BudgetLine[], txs: Transaction[], cats: Category[]) {
  const idx = catIndex(cats)
  const spent = new Map<string, number>(lines.map((l) => [l.id, 0]))
  const catchAll = lines.find((l) => l.catchAll)
  for (const t of txs) {
    if (t.type !== 'expense') continue
    const hit = lines.find((l) => !l.catchAll && inCats(t.categoryId, l.categoryIds, idx))
    const target = hit ?? catchAll
    if (target) spent.set(target.id, (spent.get(target.id) ?? 0) + t.amount)
  }
  return spent
}

/** expense per day for a date range */
export function dailySpend(txs: Transaction[], start: string, days: number, addDays: (d: string, n: number) => string) {
  const out: { date: string; value: number }[] = []
  const m = new Map<string, number>()
  for (const t of txs) if (t.type === 'expense') m.set(t.date, (m.get(t.date) ?? 0) + t.amount)
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i)
    out.push({ date: d, value: m.get(d) ?? 0 })
  }
  return out
}

export const sortTx = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? '') || b.createdAt - a.createdAt

/** note suggestions learned from history: note -> most recent tx */
export function noteMemory(txs: Transaction[]) {
  const m = new Map<string, { tx: Transaction; count: number }>()
  for (const t of [...txs].sort(sortTx)) {
    if (!t.note || t.type === 'adjustment') continue
    const k = t.note.trim().toLowerCase()
    const e = m.get(k)
    if (e) e.count++
    else m.set(k, { tx: t, count: 1 })
  }
  return [...m.values()].sort((a, b) => b.count - a.count)
}

export interface EntryDay {
  date: string
  /** what this day added to the category */
  total: number
  /** the category's total up to and including this day */
  running: number
  items: Transaction[]
}

/**
 * The entries behind one Stats slice, oldest day first, each day with its total and the running
 * total so far. Matches the slice the same way `byCategory` builds it: by top-level category, or
 * by the entry's own category when looking inside `parent`.
 */
export function sliceEntries(txs: Transaction[], cats: Category[], kind: 'expense' | 'income', sliceId: string, parent?: string): EntryDay[] {
  const idx = catIndex(cats)
  const hits = txs
    .filter((t) => {
      if (t.type !== kind) return false
      if (!parent) return rootId(t.categoryId, idx) === sliceId
      return rootId(t.categoryId, idx) === parent && (t.categoryId ?? 'uncategorized') === sliceId
    })
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || a.createdAt - b.createdAt)
  const out: EntryDay[] = []
  let running = 0
  for (const t of hits) {
    running += t.amount
    const last = out[out.length - 1]
    if (last && last.date === t.date) {
      last.items.push(t)
      last.total += t.amount
      last.running = running
    } else out.push({ date: t.date, total: t.amount, running, items: [t] })
  }
  return out
}

/**
 * The monthly plan as a sum: salary - ticked expenses = left in hand; left in hand - savings goal = after savings.
 * Planned amounts of the active plan only: what was really spent doesn't change it.
 */
export function planSum(plan: MonthlyPlan) {
  const amount = (l: MonthlyPlan['lines'][number]) => l[plan.active]
  const lines = plan.lines.filter((l) => !l.savings).map((l) => ({ id: l.id, label: l.label, amount: amount(l), on: !l.skip }))
  const aside = lines.reduce((s, l) => s + (l.on ? l.amount : 0), 0)
  const savings = plan.lines.filter((l) => l.savings).reduce((s, l) => s + amount(l), 0)
  const left = plan.salary - aside
  return { lines, aside, left, savings, afterSavings: left - savings }
}
