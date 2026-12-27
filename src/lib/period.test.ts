import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { activePeriod, effectiveLines, handStats, periodStats } from './period'
import { data, rule, tx } from '../test/fixtures'
import type { PeriodBudget } from './types'

// made-up numbers only
const budget = (over: Partial<PeriodBudget> = {}): PeriodBudget => ({
  id: 'p',
  name: 'Until payday',
  start: '2026-01-01',
  end: '2026-01-10',
  buffer: 500,
  lines: [
    { id: 'rent', label: 'Rent', categoryIds: ['bills'], fixed: true, amount: 2000 },
    { id: 'food', label: 'Food', categoryIds: ['food'], amount: 3000 },
    { id: 'rest', label: 'Everything else', categoryIds: [], catchAll: true, amount: 1000 },
  ],
  ...over,
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-01-06T10:00:00'))
})
afterEach(() => vi.useRealTimers())

describe('activePeriod', () => {
  it('picks the budget running today, else the next one, else the last one', () => {
    const past = budget({ id: 'past', start: '2025-12-01', end: '2025-12-31' })
    const now = budget({ id: 'now' })
    const next = budget({ id: 'next', start: '2026-02-01', end: '2026-02-28' })
    expect(activePeriod(data({ periodBudgets: [past, next, now] }))?.id).toBe('now')
    expect(activePeriod(data({ periodBudgets: [past, next] }))?.id).toBe('next')
    expect(activePeriod(data({ periodBudgets: [past] }))?.id).toBe('past')
  })
})

describe('effectiveLines (budget that follows your balance)', () => {
  // 10,000 income on 1 Jan, 1,000 spent on food so far: you own 9,000 now
  const d = data({
    transactions: [
      tx({ id: 'pay', type: 'income', amount: 10000, categoryId: 'salary', date: '2026-01-01' }),
      tx({ id: 'f1', amount: 1000, categoryId: 'food-meals', date: '2026-01-02' }),
    ],
  })

  it('is what you own plus what you already spent, minus the minimum emergency amount', () => {
    const eff = effectiveLines(budget(), d, 1000)
    expect(eff.live).toBe(true)
    expect(eff.owned).toBe(9000)
    expect(eff.total).toBe(9000 + 1000 - 500)
  })

  it('keeps fixed bills as set and shares the rest by the set proportions, in whole rupees', () => {
    const { lines } = effectiveLines(budget(), d, 1000)
    const by = Object.fromEntries(lines.map((l) => [l.id, l.amount]))
    expect(by.rent).toBe(2000)
    // 9,500 - 2,000 = 7,500 shared 3:1
    expect(by.food).toBe(5625)
    expect(by.rest).toBe(1875)
    expect(by.food + by.rest).toBe(7500)
  })

  it('uses the lines as set when the total is fixed', () => {
    const eff = effectiveLines(budget({ fixedTotal: true }), d, 1000)
    expect(eff.live).toBe(false)
    expect(eff.total).toBe(6000)
  })
})

describe('periodStats', () => {
  it("fixes today's allowance at the start of the day", () => {
    const p = budget({ fixedTotal: true })
    const before = periodStats(p, data({ transactions: [tx({ id: 'a', amount: 400, categoryId: 'food-meals', date: '2026-01-02' })] }))
    const after = periodStats(p, data({ transactions: [tx({ id: 'a', amount: 400, categoryId: 'food-meals', date: '2026-01-02' }), tx({ id: 'b', amount: 250, categoryId: 'food-meals', date: '2026-01-06' })] }))
    // 4,000 for everyday spending, 400 spent before today, 5 days left including today
    expect(before.todayAllowance).toBe((4000 - 400) / 5)
    expect(after.todayAllowance).toBe(before.todayAllowance)
    expect(after.todayFlexSpent).toBe(250)
  })

  it('keeps unpaid bills aside and leaves them out of the daily amount', () => {
    const p = budget({ fixedTotal: true })
    const s = periodStats(p, data({ transactions: [tx({ id: 'r', amount: 500, categoryId: 'bills', date: '2026-01-03' })] }))
    expect(s.reserved).toBe(1500)
    expect(s.remaining).toBe(5500)
    expect(s.perDay).toBe((5500 - 1500) / 5)
  })

  it('counts a category inside a parent toward the parent line, and the rest toward the catch-all', () => {
    const p = budget({ fixedTotal: true })
    const s = periodStats(p, data({ transactions: [tx({ id: 'a', amount: 70, categoryId: 'food-cafes' }), tx({ id: 'b', amount: 30, categoryId: 'transport' })].map((t) => ({ ...t, date: '2026-01-04' })) }))
    expect(s.perLine.get('food')).toBe(70)
    expect(s.perLine.get('rest')).toBe(30)
  })

  // Home's big number is todayAllowance - todayFlexSpent, so these pin down what it shows
  it("doesn't count a bill paid today against today's free amount", () => {
    const p = budget({ fixedTotal: true })
    const s = periodStats(p, data({ transactions: [tx({ id: 'r', amount: 2000, categoryId: 'bills', date: '2026-01-06' })] }))
    // 4,000 for everyday spending over 5 days; the rent comes out of its own line
    expect(s.todayAllowance).toBe(800)
    expect(s.todayFlexSpent).toBe(0)
  })

  it("goes below zero when today's spending passes today's amount", () => {
    const p = budget({ fixedTotal: true })
    const s = periodStats(p, data({ transactions: [tx({ id: 'a', amount: 900, categoryId: 'food-meals', date: '2026-01-06' })] }))
    expect(s.todayAllowance - s.todayFlexSpent).toBe(-100)
  })

  it('gives no daily amount before the budget starts or after it ends', () => {
    const later = periodStats(budget({ fixedTotal: true, start: '2026-02-01', end: '2026-02-10' }), data())
    const ended = periodStats(budget({ fixedTotal: true, start: '2025-12-01', end: '2025-12-10' }), data())
    expect(later.state).toBe('upcoming')
    expect(later.todayAllowance).toBe(0)
    expect(ended.state).toBe('ended')
    expect(ended.todayAllowance).toBe(0)
  })
})

describe('handStats (the sum at the top of the Budget tab)', () => {
  // 30,000 in, 2,000 spent on food before today: 28,000 now. Days left including today: 5
  const base = [
    tx({ id: 'pay', type: 'income', amount: 30000, categoryId: 'salary', date: '2026-01-01' }),
    tx({ id: 'f', amount: 2000, categoryId: 'food-meals', date: '2026-01-02' }),
  ]
  const shoes = { id: 's', label: 'Shoes', amount: 3000, createdAt: 1 }
  const d = (over: Parameters<typeof data>[0] = {}) => data({ transactions: base, periodBudgets: [budget()], ...over })

  it('takes everything set aside out of the money you have, then the emergency amount', () => {
    const h = handStats(d({ setAside: [shoes] }))
    expect(h.now).toBe(28000)
    expect(h.items.map((x) => [x.label, x.amount, x.from])).toEqual([['Rent', 2000, 'bill'], ['Shoes', 3000, 'own']])
    expect(h.left).toBe(28000 - 2000 - 3000)
    expect(h.free).toBe(23000 - 500)
  })

  it('works without a budget', () => {
    const h = handStats(d({ periodBudgets: [], setAside: [shoes] }))
    expect(h.left).toBe(25000)
    expect(h.emergency).toBe(500)
  })

  it('goes below zero when more is set aside than there is', () => {
    expect(handStats(d({ periodBudgets: [], setAside: [{ ...shoes, amount: 30000 }] })).left).toBe(-2000)
  })

  it('only keeps the unpaid part of a bill, so paying it changes nothing', () => {
    const before = handStats(d()).left
    const part = handStats(d({ transactions: [...base, tx({ id: 'r1', amount: 500, categoryId: 'bills', date: '2026-01-06' })] }))
    const paid = handStats(d({ transactions: [...base, tx({ id: 'r1', amount: 2000, categoryId: 'bills', date: '2026-01-06' })] }))
    expect(part.items[0].amount).toBe(1500)
    expect(part.left).toBe(before)
    expect(paid.items).toEqual([])
    expect(paid.left).toBe(before)
  })

  it('counts a repeating expense due before the budget ends once, and not when a fixed bill covers it', () => {
    const gym = rule({ id: 'g', note: 'Gym', categoryId: 'subs-gym', amount: 1500, dayOfMonth: 8 })
    const net = rule({ id: 'n', categoryId: 'bills', amount: 900, dayOfMonth: 9 })
    const late = rule({ id: 'l', categoryId: 'subs-gym', amount: 700, dayOfMonth: 20 })
    const h = handStats(d({ recurring: [gym, net, late] }))
    expect(h.items.map((x) => [x.label, x.amount, x.date])).toEqual([['Rent', 2000, undefined], ['Gym', 1500, '2026-01-08']])
    const posted = d({ recurring: [{ ...gym, lastPosted: '2026-01-08' }], transactions: [...base, tx({ id: 'r-g-2026-01-08', amount: 1500, categoryId: 'subs-gym', date: '2026-01-08' })] })
    expect(handStats(posted).left).toBe(h.left)
  })

  it('shares the free money over the days left as the daily amount', () => {
    const x = d({ setAside: [shoes] })
    expect(periodStats(budget(), x).todayAllowance).toBe(handStats(x).free / 5)
  })

  it("keeps today's amount and what's left the same when a set-aside expense is paid", () => {
    const before = d({ setAside: [shoes] })
    const after = d({ transactions: [...base, tx({ id: 'p', amount: 3000, categoryId: 'oneoff', date: '2026-01-06', planned: true })] })
    expect(handStats(after).left).toBe(handStats(before).left)
    expect(periodStats(budget(), after).todayAllowance).toBe(periodStats(budget(), before).todayAllowance)
    vi.setSystemTime(new Date('2026-01-07T10:00:00'))
    expect(periodStats(budget(), after).todayAllowance).toBe(handStats(after).free / 4)
  })

  it('shares only what is not set aside between the budget lines', () => {
    const { lines, total } = effectiveLines(budget(), d({ setAside: [shoes] }), 2000)
    expect(lines.reduce((s, l) => s + l.amount, 0)).toBe(total - 3000)
  })

  it('leaves a budget with a fixed total as it is', () => {
    const p = budget({ fixedTotal: true })
    expect(periodStats(p, d({ setAside: [shoes] })).todayAllowance).toBe(periodStats(p, d()).todayAllowance)
  })
})
