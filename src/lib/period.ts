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

/** expenses still on the old set-aside list */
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
  const coming = eff.live ? setAsideSum(data) + comingRepeats(p, data).reduce((s, x) => s + x.r.amount, 0) : 0
  const planned = (() => {
    if (!eff.live) return 0
    const covered = coveredByBill(p, data)
    const paidToday = txs.filter((x) => x.type === 'expense' && x.date === t && (x.planned || x.recurringId) && !covered(x.categoryId))
    return coming + paidToday.reduce((s, x) => s + x.amount, 0)
  })()
  const todayAllowance = state === 'live' ? (flexTotal - flexSpentBefore - planned) / daysLeft : 0
  const perDay = daysLeft > 0 ? (remaining - reserved) / daysLeft : 0
  return {
    /** money in a balance-following budget that is already spoken for: unpaid bills, coming repeats, the old set-aside list */
    kept: reserved + coming,
    total, spent, remaining, reserved, perLine, span, daysLeft, perDay, todaySpent, todayFlexSpent, todayAllowance, state, txs,
    lines, live: eff.live, owned: eff.owned, buffer: bufferOf(p),
  }
}
