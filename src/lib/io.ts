import type { AppData } from './types'
import { emptyData } from './defaults'
import { today } from './dates'
import { noteBackup } from './device'
import { saveFile } from './save-file'

export function validate(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Not a SpendWise file')
  const d = raw as Partial<AppData>
  if (d.app !== 'spendwise' || !Array.isArray(d.transactions)) throw new Error('Not a SpendWise backup file')
  const base = emptyData()
  return {
    ...base,
    ...d,
    accounts: Array.isArray(d.accounts) && d.accounts.length ? d.accounts : base.accounts,
    categories: Array.isArray(d.categories) && d.categories.length ? d.categories : base.categories,
    recurring: Array.isArray(d.recurring) ? d.recurring : [],
    periodBudgets: Array.isArray(d.periodBudgets) ? d.periodBudgets : [],
    // missing in data saved before the set-aside list existed
    setAside: Array.isArray(d.setAside) ? d.setAside.filter((x) => x && typeof x.id === 'string' && Number.isFinite(x.amount)) : [],
    plan: d.plan ?? base.plan,
    transactions: d.transactions.filter((t) => t && typeof t.amount === 'number' && typeof t.date === 'string'),
  } as AppData
}

/** hands you a backup file; false if you closed the share sheet, which doesn't count as a backup */
export async function download(data: AppData): Promise<boolean> {
  const saved = await saveFile(`spendwise-backup-${today()}.json`, JSON.stringify(data, null, 2), 'application/json')
  if (saved) noteBackup()
  return saved
}

export function toCSV(data: AppData) {
  const cat = new Map(data.categories.map((c) => [c.id, c.name]))
  const acc = new Map(data.accounts.map((a) => [a.id, a.name]))
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = [['Date', 'Time', 'Type', 'Amount', 'Category', 'Account', 'To Account', 'Note']]
  for (const t of [...data.transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([t.date, t.time ?? '', t.type, String(t.amount), cat.get(t.categoryId ?? '') ?? '', acc.get(t.accountId) ?? '', acc.get(t.toAccountId ?? '') ?? '', t.note])
  }
  void saveFile(`spendwise-${today()}.csv`, rows.map((r) => r.map(esc).join(',')).join('\n'), 'text/csv')
}

type Stamps = Record<string, number>
const MERGED = ['accounts', 'categories', 'transactions', 'recurring', 'periodBudgets', 'setAside'] as const

/**
 * Add what a backup file has that this device doesn't, and change nothing else.
 * Items that exist here keep their current version, and items you deleted here
 * (listed in `dead`, the sync deletion list) are not brought back.
 * Safe while sync is on: nothing is removed, so no device loses entries.
 */
export function mergeBackup(current: AppData, file: AppData, dead: Stamps = {}): { data: AppData; added: number } {
  const out = { ...current } as AppData
  let added = 0
  for (const c of MERGED) {
    const have = new Set((current[c] as { id: string }[]).map((x) => x.id))
    const extra = (file[c] as { id: string }[]).filter((x) => !have.has(x.id) && dead[`${c}:${x.id}`] === undefined)
    if (c === 'transactions') added = extra.length
    if (extra.length) (out as unknown as Record<string, unknown>)[c] = [...(current[c] as { id: string }[]), ...extra]
  }
  return { data: out, added }
}
