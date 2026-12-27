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

  it('opens data saved before the set-aside list, and keeps the list when it is there', () => {
    const { setAside: _none, ...old } = data({ transactions: [tx({ id: 'a' })] })
    expect(validate(old).setAside).toEqual([])
    const item = { id: 's', label: 'Shoes', amount: 3000, createdAt: 1 }
    expect(validate(JSON.parse(JSON.stringify(data({ setAside: [item] })))).setAside).toEqual([item])
    expect(validate({ ...old, setAside: [null, { id: 'x' }, item] }).setAside).toEqual([item])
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

  it('adds set-aside expenses this device does not have', () => {
    const item = { id: 's', label: 'Shoes', amount: 3000, createdAt: 1 }
    expect(mergeBackup(here, data({ setAside: [item] })).data.setAside).toEqual([item])
  })

  it('never removes anything, so sync has no deletions to send', () => {
    const { data: out } = mergeBackup(here, data())
    expect(out.transactions).toEqual(here.transactions)
  })
})
