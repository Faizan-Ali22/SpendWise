import type { AppData, BudgetLine, PeriodBudget } from './types'
import { diffDays, today } from './dates'
import { balances, catIndex, inCats, inRange, lineSpending } from './calc'
import { scheduledIn } from './recurring'

export const DEFAULT_BUFFER = 500

export function activePeriod(data: AppData): PeriodBudget | undefined {
  const t = today()
  const list = [...data.periodBudgets].sort((a, b) => a.start.localeCompare(b.start))
  return list.find((p) => p.start <= t && p.end >= t) ?? list.filter((p) => p.start > t)[0] ?? list[list.length - 1]
}

export const followsBalance = (p: PeriodBudget) => !p.fixedTotal
export const bufferOf = (p: PeriodBudget) => (typeof p.buffer === 'number' && p.buffer >= 0 ? p.buffer : DEFAULT_BUFFER)

/** everything on your own set-aside list */
export const setAsideSum = (data: AppData) => data.setAside.reduce((s, x) => s + x.amount, 0)

/** true when a fixed bill in the budget already keeps money for this category */
function coveredByBill(p: PeriodBudget, data: AppData) {
  const idx = catIndex(data.categories)
  const catchAll = p.lines.find((l) => l.catchAll)
  return (categoryId?: string) => !!(p.lines.find((l) => !l.catchAll && inCats(categoryId, l.categoryIds, idx)) ?? catchAll)?.fixed
}

/** repeating expenses still to come before the budget ends, without those a fixed bill already covers */
export function comingRepeats(p: PeriodBudget, data: AppData) {
  const covered = coveredByBill(p, data)
  return scheduledIn(data.recurring, p.start, p.end, today()).filter(({ r }) => r.type === 'expense' && !covered(r.categoryId))
}

/**
 * Line amounts to use right now. In a balance-based budget the whole budget is
 * (everything you own now + what was already spent in the period - safety buffer).
 * Bills and lines marked "keep" stay as set; the rest share what is left in the
 * same proportion as their set amounts. Money on the set-aside list is taken out first.
 */
export function effectiveLines(p: PeriodBudget, data: AppData, spent: number) {
  const t = today()
  const live = followsBalance(p) && p.start <= t && p.end >= t
  if (!live) return { lines: p.lines, live: false, total: p.lines.reduce((s, l) => s + l.amount, 0), owned: 0 }
  const owned = balances(data).total
  const total = owned + spent - bufferOf(p)
  const held = p.lines.filter((l) => l.fixed || l.keep)
  const scaled = p.lines.filter((l) => !l.fixed && !l.keep)
  const heldSum = held.reduce((s, l) => s + l.amount, 0)
  const base = scaled.reduce((s, l) => s + l.amount, 0)
  const room = Math.max(0, total - heldSum - setAsideSum(data))
  const share = (l: BudgetLine) => (base > 0 ? (l.amount / base) * room : room / scaled.length)
  // round to whole rupees and give the rounding remainder to the largest line
  const out = p.lines.map((l) => (l.fixed || l.keep ? l : { ...l, amount: Math.round(share(l)) }))
  const diff = Math.round(room) - out.filter((l) => !l.fixed && !l.keep).reduce((s, l) => s + l.amount, 0)
  if (diff && scaled.length) {
    const big = out.filter((l) => !l.fixed && !l.keep).sort((a, b) => b.amount - a.amount)[0]
    big.amount += diff
  }
  return { lines: out, live: true, total, owned }
}

export function periodStats(p: PeriodBudget, data: AppData) {
  const t = today()
  const txs = data.transactions.filter((x) => inRange(x, p.start, p.end))
  const spent = txs.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0)
  const eff = effectiveLines(p, data, spent)
  const lines = eff.lines
  const total = eff.total
  const perLine = lineSpending(lines, txs, data.categories)
  const span = diffDays(p.start, p.end) + 1
  const state = t < p.start ? 'upcoming' : t > p.end ? 'ended' : 'live'
  const daysLeft = state === 'live' ? diffDays(t, p.end) + 1 : state === 'upcoming' ? span : 0
  const remaining = total - spent
  const spentBeforeToday = txs.filter((x) => x.type === 'expense' && x.date < t).reduce((s, x) => s + x.amount, 0)
  const todaySpent = txs.filter((x) => x.type === 'expense' && x.date === t).reduce((s, x) => s + x.amount, 0)
  // allowance for today is fixed at the start of the day, so spending today doesn't move the goalposts
  const fixedLines = lines.filter((l) => l.fixed)
  const reserved = fixedLines.reduce((s, l) => s + Math.max(0, l.amount - (perLine.get(l.id) ?? 0)), 0)
  const flexTotal = total - fixedLines.reduce((s, l) => s + l.amount, 0)
  const flexSpent = spent - fixedLines.reduce((s, l) => s + Math.min(l.amount, perLine.get(l.id) ?? 0), 0)
  const flexSpentBefore = (() => {
    const before = lineSpending(lines, txs.filter((x) => x.date < t), data.categories)
    return spentBeforeToday - fixedLines.reduce((s, l) => s + Math.min(l.amount, before.get(l.id) ?? 0), 0)
  })()
  const todayFlexSpent = flexSpent - flexSpentBefore
  // Money already spoken for isn't for everyday spending. What was paid from it today still counts here,
  // so paying a set-aside expense doesn't raise today's amount (from tomorrow it's in flexSpentBefore).
  const planned = (() => {
    if (!eff.live) return 0
    const covered = coveredByBill(p, data)
    const paidToday = txs.filter((x) => x.type === 'expense' && x.date === t && (x.planned || x.recurringId) && !covered(x.categoryId))
    return setAsideSum(data) + comingRepeats(p, data).reduce((s, x) => s + x.r.amount, 0) + paidToday.reduce((s, x) => s + x.amount, 0)
  })()
  const todayAllowance = state === 'live' ? (flexTotal - flexSpentBefore - planned) / daysLeft : 0
  const perDay = daysLeft > 0 ? (remaining - reserved) / daysLeft : 0
  return {
    total, spent, remaining, reserved, perLine, span, daysLeft, perDay, todaySpent, todayFlexSpent, todayAllowance, state, txs,
    lines, live: eff.live, owned: eff.owned, buffer: bufferOf(p),
  }
}

export interface HandItem {
  id: string
  label: string
  amount: number
  /** bill = unpaid part of a fixed bill in the budget, repeat = repeating expense to come, own = you added it */
  from: 'bill' | 'repeat' | 'own'
  date?: string
}

/**
 * The sum at the top of the Budget tab:
 * money now - everything set aside = left in hand; left in hand - minimum emergency = free to spend.
 * Each expense is taken out once: a paid bill or posted repeat has already left the balance, so it drops off the list.
 */
export function handStats(data: AppData) {
  const t = today()
  const period = activePeriod(data)
  const now = balances(data).total
  const items: HandItem[] = []
  if (period && period.start <= t && period.end >= t) {
    const ps = periodStats(period, data)
    for (const l of ps.lines) {
      const due = l.fixed ? l.amount - (ps.perLine.get(l.id) ?? 0) : 0
      if (due > 0) items.push({ id: l.id, label: l.label, amount: due, from: 'bill' })
    }
    for (const { r, date } of comingRepeats(period, data)) items.push({ id: `${r.id}-${date}`, label: r.note, amount: r.amount, from: 'repeat', date })
  }
  for (const x of data.setAside) items.push({ id: x.id, label: x.label, amount: x.amount, from: 'own' })
  const aside = items.reduce((s, x) => s + x.amount, 0)
  const emergency = period ? bufferOf(period) : DEFAULT_BUFFER
  const left = now - aside
  return { now, items, aside, left, emergency, free: left - emergency }
}
