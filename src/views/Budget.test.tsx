import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StoreProvider } from '../lib/store'
import { UICtx } from '../lib/ui-context'
import { data, tx } from '../test/fixtures'
import type { AppData, MonthlyPlan } from '../lib/types'
import { Budget } from './Budget'

// pop-ups open in a portal, which a server render can't draw
vi.mock('../components/ui', async (orig) => ({ ...(await orig<object>()), Sheet: () => null }))

// made-up numbers only: this repository is public
const mem = new Map<string, string>()
beforeEach(() => {
  mem.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-01-06T10:00:00'))
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    },
  })
})
afterEach(() => vi.useRealTimers())

const html = (d: AppData) => {
  mem.set('spendwise:v1', JSON.stringify(d))
  const out = renderToString(
    <StoreProvider>
      <UICtx.Provider value={{ openEditor: () => {}, go: () => {}, focusMonth: '2026-01', setFocusMonth: () => {} }}>
        <Budget />
      </UICtx.Provider>
    </StoreProvider>,
  )
  // plain text, so the test reads like the screen
  return out.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/[\u00a0\u2060]/g, (c) => (c === '\u00a0' ? ' ' : ''))
}

// made-up plan: 60,000 salary
const plan = (over: Partial<MonthlyPlan> = {}): MonthlyPlan => ({
  salary: 60000,
  active: 'a',
  nameA: 'Plan A',
  nameB: 'Plan B',
  lines: [
    { id: 'family', label: 'Family', categoryIds: ['family'], a: 25000, b: 10000 },
    { id: 'food', label: 'Food', categoryIds: ['food'], a: 15000, b: 15000 },
    { id: 'save', label: 'Savings', categoryIds: [], savings: true, a: 5000, b: 5000 },
  ],
  ...over,
})

describe('Budget tab: monthly plan', () => {
  it('takes each planned expense off the salary and ends with what is left in hand', () => {
    const out = html(data({ plan: plan(), transactions: [tx({ id: 'f', amount: 4000, categoryId: 'food-meals', date: '2026-01-03' })] }))
    expect(out).toMatch(/Monthly salary\|Rs 60,000.*Family\|-Rs 25,000.*Food\|-Rs 15,000.*Rs 4,000 spent, Rs 11,000 to go.*Set aside in total\|-Rs 40,000\|Left in hand\|Rs 20,000\|Savings goal\|-Rs 5,000\|Left after savings\|Rs 15,000/)
  })

  it('leaves an unticked expense out of the sum', () => {
    const p = plan()
    p.lines[0].skip = true
    expect(html(data({ plan: p }))).toContain('Left in hand|Rs 45,000')
  })

  it('says how much you are short when the plan is more than the salary', () => {
    expect(html(data({ plan: plan({ salary: 30000 }) }))).toContain('Short by|Rs 10,000')
  })

  it('asks for a salary and expenses when there is no plan', () => {
    expect(html(data())).toContain('Tap Edit to enter your salary')
  })
})

describe('Budget tab: old set-aside list', () => {
  it('shows only while something is on it', () => {
    expect(html(data())).not.toContain('Set aside, not paid yet')
    const out = html(data({ setAside: [{ id: 's', label: 'Shoes', amount: 5000, createdAt: 1 }] }))
    expect(out).toContain('Set aside, not paid yet')
    expect(out).toContain('Shoes|Rs 5,000')
  })
})
