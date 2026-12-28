export type TxType = 'expense' | 'income' | 'transfer' | 'adjustment'
export type CatKind = 'expense' | 'income'

export interface Account {
  id: string
  name: string
  kind: 'bank' | 'cash' | 'savings' | 'wallet'
  color: string
  /** counted in "spendable" balance (savings usually is not) */
  spendable: boolean
  archived?: boolean
}

export interface Category {
  id: string
  name: string
  kind: CatKind
  icon: string
  color: string
  parentId?: string
}

export interface Transaction {
  id: string
  type: TxType
  /** local date YYYY-MM-DD */
  date: string
  /** HH:mm */
  time?: string
  /** always positive, except adjustments which may be negative */
  amount: number
  categoryId?: string
  accountId: string
  toAccountId?: string
  note: string
  recurringId?: string
  /** paid from the set-aside list, so it was already out of the daily allowance */
  planned?: boolean
  createdAt: number
}

/** money put aside for an expense you haven't paid yet. Not an entry: it never counts as spent */
export interface SetAside {
  id: string
  label: string
  /** always positive */
  amount: number
  createdAt: number
}

export interface Recurring {
  id: string
  type: 'expense' | 'income'
  amount: number
  categoryId: string
  accountId: string
  note: string
  freq: 'weekly' | 'monthly'
  /** 0 = Sunday, for weekly */
  weekday?: number
  /** 1-31, for monthly; a month without that day uses its last day, so 31 means "last day of the month" */
  dayOfMonth?: number
  startDate: string
  endDate?: string
  /** last occurrence date that was posted */
  lastPosted?: string
  active: boolean
}

export interface BudgetLine {
  id: string
  label: string
  /** categories (parents include their children). Empty + catchAll = everything else */
  categoryIds: string[]
  catchAll?: boolean
  /** fixed bills: reserved up front and not part of the daily allowance */
  fixed?: boolean
  /** when the budget follows the balance: keep this amount as set instead of scaling it */
  keep?: boolean
  amount: number
}

/** A budget for a custom date range, e.g. "until payday" */
export interface PeriodBudget {
  id: string
  name: string
  start: string
  end: string
  lines: BudgetLine[]
  /** true = the old fixed total from the lines. Unset = follow the live balance while the period is running */
  fixedTotal?: boolean
  /** safety money left out of a balance-based budget (default 500) */
  buffer?: number
}

export interface PlanLine {
  id: string
  label: string
  categoryIds: string[]
  catchAll?: boolean
  /** savings target lines are not spending */
  savings?: boolean
  /** unticked in the plan: not set aside, so it isn't taken off the salary */
  skip?: boolean
  a: number
  b: number
}

export interface MonthlyPlan {
  salary: number
  active: 'a' | 'b'
  nameA: string
  nameB: string
  lines: PlanLine[]
}

export interface AppData {
  app: 'spendwise'
  version: 1
  currency: string
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  recurring: Recurring[]
  periodBudgets: PeriodBudget[]
  setAside: SetAside[]
  plan: MonthlyPlan
}
