import { describe, expect, it } from 'vitest'
import { money, plural } from './format'

describe('plural', () => {
  it('uses the single word only for exactly one', () => {
    expect(plural(1, 'entry', 'entries')).toBe('1 entry')
    expect(plural(0, 'entry', 'entries')).toBe('0 entries')
    expect(plural(2, 'account', 'accounts')).toBe('2 accounts')
  })
})

describe('money', () => {
  it('rounds to whole rupees and keeps the minus sign with the amount', () => {
    expect(money(1234.6)).toBe('Rs 1,235')
    expect(money(-50)).toBe('-⁠Rs 50')
    expect(money(50, true)).toBe('+⁠Rs 50')
    expect(money(0, true)).toBe('Rs 0')
  })
})
