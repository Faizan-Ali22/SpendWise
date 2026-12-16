import { describe, expect, it } from 'vitest'
import { backupDue } from './device'

describe('backupDue', () => {
  const now = Date.UTC(2026, 0, 30)
  const day = 864e5
  it('reminds when this device is the only copy and the last backup is over two weeks old', () => {
    expect(backupDue(5, false, undefined, now)).toBe(true)
    expect(backupDue(5, false, now - 15 * day, now)).toBe(true)
    expect(backupDue(5, false, now - 3 * day, now)).toBe(false)
  })
  it("stays quiet with sync on or with nothing to lose", () => {
    expect(backupDue(5, true, undefined, now)).toBe(false)
    expect(backupDue(0, false, undefined, now)).toBe(false)
  })
})
