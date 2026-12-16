import { describe, expect, it } from 'vitest'
import { mergeBackup, validate } from './io'
import { data, tx } from '../test/fixtures'

describe('validate', () => {
  it('rejects files that are not SpendWise backups', () => {
    expect(() => validate(null)).toThrow()
    expect(() => validate({ app: 'other', transactions: [] })).toThrow()
  })

  it('fills in missing parts and drops broken entries', () => {
    const d = validate({ app: 'spendwise', transactions: [tx({ id: 'a' }), { id: 'bad' }] })
    expect(d.transactions.map((t) => t.id)).toEqual(['a'])
    expect(d.accounts.length).toBeGreaterThan(0)
    expect(d.recurring).toEqual([])
  })
})

describe('mergeBackup', () => {
  const here = data({ transactions: [tx({ id: 'a', amount: 300 }), tx({ id: 'new' })] })
  const file = data({ transactions: [tx({ id: 'a', amount: 100 }), tx({ id: 'old' }), tx({ id: 'gone' })] })

  it('adds only what is missing and leaves everything here as it is', () => {
    const { data: out, added } = mergeBackup(here, file, { 'transactions:gone': 5 })
    expect(out.transactions.map((t) => [t.id, t.amount])).toEqual([
      ['a', 300],
      ['new', 100],
      ['old', 100],
    ])
    expect(added).toBe(1)
  })

  it('never removes anything, so sync has no deletions to send', () => {
    const { data: out } = mergeBackup(here, data())
    expect(out.transactions).toEqual(here.transactions)
  })
})
