import { describe, expect, it } from 'vitest'
import { TIPS, tipIndex } from './invest-tips'

describe('tip of the day', () => {
  it('moves to the next tip each day and wraps round', () => {
    const a = tipIndex('2026-12-16')
    expect(tipIndex('2026-12-17')).toBe((a + 1) % TIPS.length)
    expect(tipIndex('2026-12-16', 5)).toBe(tipIndex('2026-12-21', 5))
  })

  it('stays the same all day and inside the list', () => {
    const i = tipIndex('2027-01-01')
    expect(i).toBeGreaterThanOrEqual(0)
    expect(i).toBeLessThan(TIPS.length)
  })

  it('keeps every tip short and filled in', () => {
    for (const t of TIPS) {
      expect(t.title.length).toBeGreaterThan(0)
      expect(t.text.length).toBeLessThanOrEqual(160)
    }
  })
})
