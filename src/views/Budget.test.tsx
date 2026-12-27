import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StoreProvider } from '../lib/store'
import { UICtx } from '../lib/ui-context'
import { data, tx } from '../test/fixtures'
import type { AppData } from '../lib/types'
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

describe('Budget tab', () => {
  const pay = tx({ id: 'pay', type: 'income', amount: 30000, categoryId: 'salary', date: '2026-01-01' })

  it('shows the whole sum, from money now to free to spend', () => {
    const out = html(
      data({
        transactions: [pay],
        setAside: [{ id: 's', label: 'Shoes', amount: 5000, createdAt: 1 }],
        periodBudgets: [
          {
            id: 'p',
            name: 'Until payday',
            start: '2026-01-01',
            end: '2026-01-10',
            lines: [
              { id: 'rent', label: 'Rent', categoryIds: ['bills'], fixed: true, amount: 8000 },
              { id: 'rest', label: 'Everything else', categoryIds: [], catchAll: true, amount: 1000 },
            ],
          },
        ],
      }),
    )
    expect(out).toContain('After setting aside Rs 13,000.')
    expect(out).toMatch(/Money you have now.*Rs 30,000.*Rent.*-Rs 8,000.*Shoes.*-Rs 5,000.*Left in hand\|Rs 17,000.*-Rs 500.*Free to spend\|Rs 16,500/)
    expect(out).toContain('You can spend |Rs 3,300| a day')
  })

  it('works before any budget or set-aside expense exists', () => {
    const out = html(data({ transactions: [pay] }))
    expect(out).toContain('Nothing is set aside yet')
    expect(out).toContain('Left in hand|Rs 30,000')
    expect(out).toContain('Set aside an expense')
  })

  it('says how much you are short when more is set aside than you have', () => {
    const out = html(data({ transactions: [pay], setAside: [{ id: 's', label: 'Laptop', amount: 40000, createdAt: 1 }] }))
    expect(out).toContain('Short by|Rs 10,000')
  })
})
