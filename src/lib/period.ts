import type { AppData, PeriodBudget } from './types'
import { diffDays, today } from './dates'
import { inRange, lineSpending } from './calc'

export function activePeriod(data: AppData): PeriodBudget | undefined {
  const t = today()
  const list = [...data.periodBudgets].sort((a, b) => a.start.localeCompare(b.start))
  return list.find((p) => p.start <= t && p.end >= t) ?? list.filter((p) => p.start > t)[0] ?? list[list.length - 1]
}

export function periodStats(p: PeriodBudget, data: AppData) {
  const t = today()
  const txs = data.transactions.filter((x) => inRange(x, p.start, p.end))
  const total = p.lines.reduce((s, l) => s + l.amount, 0)
  const spent = txs.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0)
  const perLine = lineSpending(p.lines, txs, data.categories)
  const span = diffDays(p.start, p.end) + 1
  const state = t < p.start ? 'upcoming' : t > p.end ? 'ended' : 'live'
  const daysLeft = state === 'live' ? diffDays(t, p.end) + 1 : state === 'upcoming' ? span : 0
  const remaining = total - spent
  const spentBeforeToday = txs.filter((x) => x.type === 'expense' && x.date < t).reduce((s, x) => s + x.amount, 0)
  const todaySpent = txs.filter((x) => x.type === 'expense' && x.date === t).reduce((s, x) => s + x.amount, 0)
  // allowance for today is fixed at the start of the day, so spending today doesn't move the goalposts
  const fixedLines = p.lines.filter((l) => l.fixed)
  const reserved = fixedLines.reduce((s, l) => s + Math.max(0, l.amount - (perLine.get(l.id) ?? 0)), 0)
  const flexTotal = total - fixedLines.reduce((s, l) => s + l.amount, 0)
  const flexSpent = spent - fixedLines.reduce((s, l) => s + Math.min(l.amount, perLine.get(l.id) ?? 0), 0)
  const flexSpentBefore = (() => {
    const before = lineSpending(p.lines, txs.filter((x) => x.date < t), data.categories)
    return spentBeforeToday - fixedLines.reduce((s, l) => s + Math.min(l.amount, before.get(l.id) ?? 0), 0)
  })()
  const todayFlexSpent = flexSpent - flexSpentBefore
  const todayAllowance = state === 'live' ? (flexTotal - flexSpentBefore) / daysLeft : 0
  const perDay = daysLeft > 0 ? (remaining - reserved) / daysLeft : 0
  return { total, spent, remaining, reserved, perLine, span, daysLeft, perDay, todaySpent, todayFlexSpent, todayAllowance, state, txs }
}
