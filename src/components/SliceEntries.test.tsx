import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { SliceEntries } from './SliceEntries'
import { sliceEntries } from '../lib/calc'
import { tx } from '../test/fixtures'
import type { Account, Category } from '../lib/types'

// made-up names and numbers only: this repository is public
const cats: Category[] = [
  { id: 'food', name: 'Food', kind: 'expense', icon: '🍜', color: '#f97316' },
  { id: 'food-cafe', name: 'Cafes', kind: 'expense', icon: '☕', color: '#fb923c', parentId: 'food' },
]
const accounts: Account[] = [
  { id: 'main', name: 'Main', kind: 'bank', color: '#3b82f6', spendable: true },
  { id: 'cash', name: 'Cash', kind: 'cash', color: '#22c55e', spendable: true },
]

const html = () => {
  const days = sliceEntries(
    [
      tx({ id: 'a', categoryId: 'food-cafe', date: '2026-01-03', time: '09:15', amount: 250, note: 'Tea and paratha', accountId: 'cash' }),
      tx({ id: 'b', categoryId: 'food-cafe', date: '2026-01-03', time: '20:40', amount: 750, note: 'Dinner out' }),
      tx({ id: 'c', categoryId: 'food-cafe', date: '2026-01-08', amount: 500, note: '' }),
    ],
    cats,
    'expense',
    'food-cafe',
    'food',
  )
  return renderToString(
    <SliceEntries
      days={days}
      color="#fb923c"
      kind="expense"
      start="2026-01-01"
      end="2026-01-31"
      cats={new Map(cats.map((c) => [c.id, c]))}
      accounts={new Map(accounts.map((a) => [a.id, a]))}
      onOpen={() => {}}
    />,
  )
}

describe('SliceEntries', () => {
  it('shows each day with its amount and the total so far, oldest first', () => {
    const out = html()
    expect(out.indexOf('3 Jan')).toBeLessThan(out.indexOf('8 Jan'))
    expect(out).toContain('so far Rs\u00a01,000')
    expect(out).toContain('so far Rs\u00a01,500')
    expect(out).toContain('How it added up')
  })

  it('lists each entry with its note, time and account, and the category name when there is no note', () => {
    const out = html()
    expect(out).toContain('Tea and paratha')
    expect(out).toContain('09:15')
    expect(out).toContain('Cash')
    expect(out).toContain('Dinner out')
    expect(out).toContain('Cafes')
  })

  it('counts entries and days, and names the biggest day', () => {
    const out = html()
    expect(out).toMatch(/Entries<\/div><div[^>]*>3</)
    expect(out).toMatch(/Days<\/div><div[^>]*>2</)
    expect(out).toContain('Biggest day')
  })
})
