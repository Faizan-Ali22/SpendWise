import { describe, expect, it } from 'vitest'
import { LAST_DAY, dueDates, monthlyLabel, nextOn, scheduledIn, upcoming } from './recurring'
import { rule } from '../test/fixtures'

describe('repeating entries', () => {
  it('finds every monthly date after the last one posted', () => {
    expect(dueDates(rule({ id: 'a', lastPosted: '2026-01-05' }), '2026-04-04')).toEqual(['2026-02-05', '2026-03-05'])
  })

  it('starts on the start date and stops at the end date', () => {
    expect(dueDates(rule({ id: 'a', startDate: '2026-02-10', endDate: '2026-05-01' }), '2026-12-31')).toEqual(['2026-03-05', '2026-04-05'])
  })

  it('finds weekly dates on the chosen weekday', () => {
    // 2026-01-01 is a Thursday; Monday = 1
    expect(dueDates(rule({ id: 'w', freq: 'weekly', weekday: 1, startDate: '2026-01-01' }), '2026-01-20')).toEqual(['2026-01-05', '2026-01-12', '2026-01-19'])
  })

  it('posts nothing for a paused rule', () => {
    expect(dueDates(rule({ id: 'a', active: false }), '2026-12-31')).toEqual([])
  })

  it('lists upcoming dates and what is still to come in a range', () => {
    const r = rule({ id: 'a', lastPosted: '2026-01-05' })
    expect(nextOn(r, '2026-01-06')).toBe('2026-02-05')
    expect(upcoming(r, '2026-01-06', 2)).toEqual(['2026-02-05', '2026-03-05'])
    expect(scheduledIn([r], '2026-01-01', '2026-02-28', '2026-01-10').map((x) => x.date)).toEqual(['2026-02-05'])
  })

  it('adds a last-day bill on the last day of every month', () => {
    const r = rule({ id: 'e', dayOfMonth: LAST_DAY, startDate: '2026-01-01' })
    expect(dueDates(r, '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'])
    expect(dueDates(rule({ id: 'e', dayOfMonth: LAST_DAY, startDate: '2028-02-01' }), '2028-02-29')).toEqual(['2028-02-29'])
    expect(monthlyLabel(r)).toBe('Monthly on the last day')
  })

  it('moves a bill for the 30th to the 28th or 29th in February only', () => {
    const r = rule({ id: 'e', dayOfMonth: 30, startDate: '2026-01-01' })
    expect(dueDates(r, '2026-03-31')).toEqual(['2026-01-30', '2026-02-28', '2026-03-30'])
  })

  it('never adds a monthly bill twice in a month it was already added in', () => {
    // a rule from before month-end support was added on the 28th
    const old = rule({ id: 'o', dayOfMonth: undefined, startDate: '2026-01-31', lastPosted: '2026-12-28' })
    expect(dueDates(old, '2026-12-31')).toEqual([])
    expect(dueDates(old, '2027-01-31')).toEqual(['2027-01-31'])
    expect(upcoming(old, '2026-12-29', 2)).toEqual(['2027-01-31', '2027-02-28'])
    expect(scheduledIn([old], '2026-12-01', '2027-01-31', '2026-12-28').map((x) => x.date)).toEqual(['2027-01-31'])
  })
})
