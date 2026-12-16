import { emptyData } from '../lib/defaults'
import type { AppData, Recurring, Transaction } from '../lib/types'

/** made-up numbers only: this repository is public */
export const tx = (over: Partial<Transaction> & { id: string }): Transaction => ({
  type: 'expense',
  date: '2026-01-10',
  amount: 100,
  categoryId: 'food-meals',
  accountId: 'main',
  note: 'test',
  createdAt: 1,
  ...over,
})

export const rule = (over: Partial<Recurring> & { id: string }): Recurring => ({
  type: 'expense',
  amount: 1000,
  categoryId: 'bills',
  accountId: 'main',
  note: 'Internet',
  freq: 'monthly',
  dayOfMonth: 5,
  startDate: '2026-01-01',
  active: true,
  ...over,
})

export const data = (over: Partial<AppData> = {}): AppData => ({ ...emptyData(), ...over })

export const at = (iso: string) => new Date(`${iso}T12:00:00`).getTime()
