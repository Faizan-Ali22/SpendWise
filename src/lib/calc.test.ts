import { describe, expect, it } from 'vitest'
import { balances, byCategory, planSum, sliceEntries, totals } from './calc'
import { data, tx } from '../test/fixtures'

describe('balances', () => {
  const d = data({
    transactions: [
      tx({ id: '1', type: 'income', amount: 5000, accountId: 'main' }),
      tx({ id: '2', type: 'expense', amount: 1200, accountId: 'main' }),
      tx({ id: '3', type: 'transfer', amount: 1000, accountId: 'main', toAccountId: 'savings' }),
      tx({ id: '4', type: 'adjustment', amount: -50, accountId: 'cash' }),
      tx({ id: '5', type: 'expense', amount: 99, accountId: 'main', date: '2026-02-01' }),
    ],
  })

  it('moves money between accounts on a transfer and applies adjustments as they are', () => {
    const b = balances(d)
    expect(b.byAccount.get('main')).toBe(5000 - 1200 - 1000 - 99)
    expect(b.byAccount.get('savings')).toBe(1000)
    expect(b.byAccount.get('cash')).toBe(-50)
  })

  it('counts only spendable accounts as spendable, and stops at a date when asked', () => {
    const b = balances(d, '2026-01-31')
    expect(b.total).toBe(5000 - 1200 - 50)
    expect(b.spendable).toBe(5000 - 1200 - 1000 - 50)
  })

  it('leaves hidden accounts out of the totals', () => {
    const b = balances({ ...d, accounts: d.accounts.map((a) => (a.id === 'savings' ? { ...a, archived: true } : a)) })
    expect(b.total).toBe(5000 - 1200 - 1000 - 50 - 99)
  })
})

describe('totals', () => {
  it('ignores transfers and adjustments', () => {
    const t = totals([tx({ id: 'a', type: 'income', amount: 10 }), tx({ id: 'b', amount: 3 }), tx({ id: 'c', type: 'transfer', amount: 7, toAccountId: 'cash' }), tx({ id: 'd', type: 'adjustment', amount: 9 })])
    expect(t).toEqual({ income: 10, expense: 3, net: 7 })
  })
})

describe('sliceEntries', () => {
  // made-up categories and numbers only: this repository is public
  const cats = [
    { id: 'food', name: 'Food', kind: 'expense' as const, icon: '🍜', color: '#f97316' },
    { id: 'food-cafe', name: 'Cafes', kind: 'expense' as const, icon: '☕', color: '#fb923c', parentId: 'food' },
    { id: 'food-meals', name: 'Meals', kind: 'expense' as const, icon: '🍛', color: '#fdba74', parentId: 'food' },
    { id: 'travel', name: 'Travel', kind: 'expense' as const, icon: '🚌', color: '#60a5fa' },
  ]
  const txs = [
    tx({ id: 'c2', categoryId: 'food-cafe', date: '2026-01-05', time: '18:30', amount: 300 }),
    tx({ id: 'c1', categoryId: 'food-cafe', date: '2026-01-05', time: '09:10', amount: 200 }),
    tx({ id: 'c3', categoryId: 'food-cafe', date: '2026-01-02', amount: 150 }),
    tx({ id: 'm1', categoryId: 'food-meals', date: '2026-01-03', amount: 400 }),
    tx({ id: 't1', categoryId: 'travel', date: '2026-01-04', amount: 80 }),
    tx({ id: 't2', categoryId: 'travel', date: '2026-01-06', amount: 20 }),
    tx({ id: 'i1', type: 'income', categoryId: 'travel', date: '2026-01-04', amount: 999 }),
    tx({ id: 'x1', type: 'transfer', categoryId: 'travel', date: '2026-01-04', amount: 999, toAccountId: 'cash' }),
  ]

  it('lists a sub category by day, oldest first, with each day and the total so far', () => {
    const days = sliceEntries(txs, cats, 'expense', 'food-cafe', 'food')
    expect(days.map((d) => d.date)).toEqual(['2026-01-02', '2026-01-05'])
    expect(days[1].items.map((t) => t.id)).toEqual(['c1', 'c2'])
    expect(days.map((d) => [d.total, d.running])).toEqual([
      [150, 150],
      [500, 650],
    ])
  })

  it('lists a category with no sub categories, leaving out income, transfers and other categories', () => {
    const days = sliceEntries(txs, cats, 'expense', 'travel')
    expect(days.flatMap((d) => d.items.map((t) => t.id))).toEqual(['t1', 't2'])
    expect(days[days.length - 1].running).toBe(100)
  })

  it('adds up to the same figure Stats shows for the slice', () => {
    for (const s of byCategory(txs, cats, 'expense', 'food')) {
      const days = sliceEntries(txs, cats, 'expense', s.id, 'food')
      expect(days[days.length - 1].running).toBe(s.value)
    }
    for (const s of byCategory(txs, cats, 'expense')) {
      const days = sliceEntries(txs, cats, 'expense', s.id)
      expect(days[days.length - 1].running).toBe(s.value)
    }
  })
})

describe('planSum', () => {
  // made-up numbers only
  const plan = {
    salary: 60000,
    active: 'a' as const,
    nameA: 'A',
    nameB: 'B',
    lines: [
      { id: 'x', label: 'Family', categoryIds: [], a: 25000, b: 10000 },
      { id: 'y', label: 'Food', categoryIds: [], a: 15000, b: 15000 },
      { id: 's', label: 'Savings', categoryIds: [], savings: true, a: 5000, b: 5000 },
    ],
  }

  it('is salary minus planned expenses, with the savings goal taken off after', () => {
    expect(planSum(plan)).toMatchObject({ aside: 40000, left: 20000, savings: 5000, afterSavings: 15000 })
    expect(planSum({ ...plan, active: 'b' }).left).toBe(35000)
  })

  it('leaves out an unticked expense', () => {
    expect(planSum({ ...plan, lines: plan.lines.map((l) => (l.id === 'x' ? { ...l, skip: true } : l)) }).left).toBe(45000)
  })
})
