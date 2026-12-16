import type { Transaction } from './types'
import { addDays, diffDays } from './dates'

/** days in an average month */
export const MONTH_DAYS = 365 / 12
/** months of spending the emergency fund aims for */
export const EMERGENCY_MONTHS = 3

export interface Pace {
  /** days the figures cover (up to `window`) */
  days: number
  income: number
  expense: number
  /** income minus spending, per month; negative when spending more than comes in */
  leftOver: number
}

/**
 * Average monthly income and spending over the last `window` days up to `today`, or since the
 * first entry when there is less history. Transfers and adjustments don't count. Null when the
 * entries cover less than two weeks, because a few days say little about a month.
 */
export function monthlyPace(txs: Transaction[], today: string, window = 90): Pace | null {
  let from = addDays(today, -(window - 1))
  const first = txs.reduce<string | null>((m, t) => (t.date <= today && (!m || t.date < m) ? t.date : m), null)
  if (!first) return null
  if (first > from) from = first
  const days = diffDays(from, today) + 1
  if (days < 14) return null
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.date < from || t.date > today) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  const k = MONTH_DAYS / days
  return { days, income: income * k, expense: expense * k, leftOver: (income - expense) * k }
}

export interface Growth {
  paidIn: number
  value: number
  profit: number
  /** `value` in today's prices, after the given yearly inflation */
  todayValue: number
}

/**
 * Putting `monthly` in at the end of every month for `years` at `ratePct` a year, with profit
 * added monthly. Before tax. A projection at today's rate, not a promise: rates change.
 */
export function growth(monthly: number, ratePct: number, years: number, inflationPct: number): Growth {
  const p = Number.isFinite(monthly) && monthly > 0 ? monthly : 0
  const n = Math.round(years * 12)
  const r = ratePct / 100 / 12
  const value = r === 0 ? p * n : (p * ((1 + r) ** n - 1)) / r
  const paidIn = p * n
  const todayValue = value / (1 + inflationPct / 100) ** years
  return { paidIn, value, profit: value - paidIn, todayValue }
}

/** how far what you own goes toward three months of spending */
export function emergencyStatus(owned: number, monthlySpend: number, months = EMERGENCY_MONTHS) {
  const target = Math.max(0, monthlySpend) * months
  const share = target > 0 ? Math.min(1, Math.max(0, owned) / target) : 0
  return { target, have: owned, share, met: target > 0 && owned >= target }
}

/** the guide's figures are older than `maxDays` */
export const isStale = (asOf: string, today: string, maxDays = 90) => diffDays(asOf, today) > maxDays

/** what `amount` became after a total change of `pct` percent (157.9 = it grew 2.579 times) */
export function grownBy(amount: number, pct: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(pct)) return 0
  return Math.max(0, amount * (1 + pct / 100))
}

/** what had to be put in back then to have `target` now, after a total change of `pct` percent */
export function neededFor(target: number, pct: number): number {
  const f = 1 + pct / 100
  if (!Number.isFinite(target) || !Number.isFinite(f) || f <= 0) return 0
  return target / f
}
