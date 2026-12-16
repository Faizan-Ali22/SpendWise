import { describe, expect, it } from 'vitest'
import { emergencyStatus, grownBy, growth, isStale, monthlyPace, neededFor } from './invest'
import { GUIDE } from './invest-guide'
import { tx } from '../test/fixtures'

describe('monthlyPace', () => {
  it('needs at least two weeks of entries', () => {
    const txs = [tx({ id: 'a', date: '2026-03-25', amount: 500 })]
    expect(monthlyPace(txs, '2026-03-31')).toBeNull()
  })

  it('turns the last 90 days into a monthly figure', () => {
    // 90 days ending 31 Mar: 1 Jan to 31 Mar
    const txs = [
      tx({ id: 'i1', type: 'income', date: '2026-01-01', amount: 30000 }),
      tx({ id: 'i2', type: 'income', date: '2026-02-01', amount: 30000 }),
      tx({ id: 'i3', type: 'income', date: '2026-03-01', amount: 30000 }),
      tx({ id: 'e1', date: '2026-01-15', amount: 45000 }),
      tx({ id: 'e2', date: '2026-03-15', amount: 45000 }),
    ]
    const p = monthlyPace(txs, '2026-03-31')!
    expect(p.days).toBe(90)
    const perMonth = 365 / 12 / 90
    expect(p.income).toBeCloseTo(90000 * perMonth, 5)
    expect(p.expense).toBeCloseTo(90000 * perMonth, 5)
    expect(p.leftOver).toBeCloseTo(0, 5)
  })

  it('counts only from the first entry when there is less history', () => {
    const txs = [
      tx({ id: 'i', type: 'income', date: '2026-03-02', amount: 20000 }),
      tx({ id: 'e', date: '2026-03-20', amount: 10000 }),
    ]
    const p = monthlyPace(txs, '2026-03-31')!
    expect(p.days).toBe(30)
    expect(p.leftOver).toBeCloseTo((10000 / 30) * (365 / 12), 5)
  })

  it('leaves out transfers, adjustments, older entries and future ones', () => {
    const txs = [
      tx({ id: 'old', type: 'income', date: '2025-01-01', amount: 999999 }),
      tx({ id: 'start', date: '2026-01-01', amount: 0 }),
      tx({ id: 't', type: 'transfer', date: '2026-02-01', amount: 5000, toAccountId: 'cash' }),
      tx({ id: 'adj', type: 'adjustment', date: '2026-02-01', amount: -7000 }),
      tx({ id: 'future', date: '2026-04-05', amount: 8000 }),
      tx({ id: 'e', date: '2026-02-10', amount: 900 }),
    ]
    const p = monthlyPace(txs, '2026-03-31')!
    expect(p.income).toBe(0)
    expect(p.expense).toBeCloseTo((900 / 90) * (365 / 12), 5)
  })
})

describe('growth', () => {
  it('is what you put in when the rate is zero', () => {
    const g = growth(1000, 0, 1, 0)
    expect(g.paidIn).toBe(12000)
    expect(g.value).toBe(12000)
    expect(g.profit).toBe(0)
    expect(g.todayValue).toBe(12000)
  })

  it('adds monthly profit on monthly deposits', () => {
    const g = growth(1000, 12, 1, 0)
    const r = 0.01
    expect(g.value).toBeCloseTo((1000 * ((1 + r) ** 12 - 1)) / r, 6)
    expect(g.profit).toBeCloseTo(g.value - 12000, 6)
  })

  it('shows the value in today’s prices after inflation', () => {
    const g = growth(1000, 10, 2, 10)
    expect(g.todayValue).toBeCloseTo(g.value / 1.1 ** 2, 6)
    expect(g.todayValue).toBeLessThan(g.value)
  })

  it('treats a negative or empty amount as zero', () => {
    expect(growth(-500, 10, 1, 0).value).toBe(0)
    expect(growth(Number.NaN, 10, 1, 0).value).toBe(0)
  })
})

describe('emergencyStatus', () => {
  it('aims for three months of spending', () => {
    const s = emergencyStatus(15000, 10000)
    expect(s.target).toBe(30000)
    expect(s.share).toBeCloseTo(0.5)
    expect(s.met).toBe(false)
  })

  it('caps the share at 100% and never goes below zero', () => {
    expect(emergencyStatus(50000, 10000).share).toBe(1)
    expect(emergencyStatus(50000, 10000).met).toBe(true)
    expect(emergencyStatus(-2000, 10000).share).toBe(0)
  })

  it('has no target when there is no spending yet', () => {
    expect(emergencyStatus(1000, 0).target).toBe(0)
    expect(emergencyStatus(1000, 0).met).toBe(false)
  })
})

describe('past growth', () => {
  it('grows an amount by a total percentage', () => {
    expect(grownBy(100000, 157.9)).toBeCloseTo(257900)
    expect(grownBy(100000, -37.24)).toBeCloseTo(62760)
  })

  it('finds what was needed back then to reach a target now', () => {
    expect(neededFor(1000000, 157.9)).toBeCloseTo(387747, 0)
    expect(neededFor(1000000, 0)).toBe(1000000)
  })

  it('gives nothing for a total loss or bad input', () => {
    expect(grownBy(NaN, 10)).toBe(0)
    expect(neededFor(1000, -100)).toBe(0)
  })
})

describe('isStale', () => {
  it('flags figures older than 90 days', () => {
    expect(isStale('2026-12-16', '2027-03-16')).toBe(false)
    expect(isStale('2026-12-16', '2027-03-17')).toBe(true)
  })
})

describe('the guide content', () => {
  it('has a valid date', () => {
    expect(GUIDE.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('gives every option a risk level, steps and at least one https source', () => {
    for (const o of GUIDE.options) {
      expect(['low', 'medium', 'high']).toContain(o.risk)
      expect(o.steps.length).toBeGreaterThan(0)
      expect(o.sources.length).toBeGreaterThan(0)
      for (const s of o.sources) expect(s.url).toMatch(/^https:\/\//)
    }
  })

  it('has unique option ids', () => {
    const ids = GUIDE.options.map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('links each calculator rate to a real option', () => {
    for (const r of GUIDE.rates) {
      expect(r.pct).toBeGreaterThanOrEqual(0)
      if (r.optionId) expect(GUIDE.options.some((o) => o.id === r.optionId)).toBe(true)
    }
  })

  it('gives each past result a date, a figure and a https source', () => {
    expect(GUIDE.past.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const r of GUIDE.past.rows) {
      expect(Number.isFinite(r.pct)).toBe(true)
      for (const s of r.sources) expect(s.url).toMatch(/^https:\/\//)
    }
    for (const s of GUIDE.ahead.sources) expect(s.url).toMatch(/^https:\/\//)
  })

  it('cites a https source for every scam warning and fact', () => {
    for (const s of [...GUIDE.scams.sources, ...GUIDE.facts.map((f) => f.source)]) expect(s.url).toMatch(/^https:\/\//)
  })
})
