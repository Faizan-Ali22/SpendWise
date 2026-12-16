import { describe, expect, it } from 'vitest'
import { balances, totals } from './calc'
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
