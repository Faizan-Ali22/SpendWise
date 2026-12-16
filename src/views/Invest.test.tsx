import { describe, expect, it, beforeEach, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StoreProvider } from '../lib/store'
import Invest from './Invest'

// the sheet opens in a portal, which a server render can't draw; its content is covered by the guide tests
vi.mock('./invest/OptionSheet', async (orig) => ({ ...(await orig<object>()), OptionSheet: () => null }))
import { GUIDE } from '../lib/invest-guide'

// made-up numbers only: this repository is public
const mem = new Map<string, string>()
beforeEach(() => {
  mem.clear()
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    },
  })
})

const html = () => renderToString(<StoreProvider><Invest /></StoreProvider>)

describe('Invest tab', () => {
  it('renders with no entries and asks for two weeks of them', () => {
    const out = html()
    expect(out).toContain('Add two weeks of entries')
    for (const o of GUIDE.options) expect(out).toContain(o.name.replace(/'/g, '&#x27;'))
    expect(out).toContain('Scams to avoid')
    expect(out).toContain('Tip of the day')
    expect(out).toContain('If you had started back then')
    expect(out).toContain('What today means for the years ahead')
  })

  it('shows the monthly pace from entries on this device', () => {
    const t = new Date()
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const ago = (n: number) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - n))
    const data = {
      app: 'spendwise',
      version: 1,
      currency: 'PKR',
      accounts: [{ id: 'main', name: 'Main', kind: 'bank', color: '#3b82f6', spendable: true }],
      categories: [],
      transactions: [
        { id: 'a', type: 'income', date: ago(29), amount: 30000, accountId: 'main', note: '', createdAt: 1 },
        { id: 'b', type: 'expense', date: ago(10), amount: 20000, accountId: 'main', note: '', createdAt: 2 },
      ],
      recurring: [],
      periodBudgets: [],
      plan: { salary: 0, active: 'a', nameA: 'A', nameB: 'B', lines: [] },
    }
    mem.set('spendwise:v1', JSON.stringify(data))
    const out = html()
    expect(out).toContain('Your month')
    expect(out).toContain('Emergency money')
    expect(out).not.toContain('Add two weeks of entries')
  })
})
