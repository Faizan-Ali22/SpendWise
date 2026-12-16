import type { Recurring } from './types'
import { addDays, parse, toISO } from './dates'

/** next occurrence on/after `from` */
export function nextOn(r: Recurring, from: string): string {
  const start = from < r.startDate ? r.startDate : from
  if (r.freq === 'weekly') {
    const d = parse(start)
    const wd = r.weekday ?? d.getDay()
    const delta = (wd - d.getDay() + 7) % 7
    return addDays(start, delta)
  }
  const dom = r.dayOfMonth ?? Number(r.startDate.slice(8))
  const d = parse(start)
  let cand = onDay(d.getFullYear(), d.getMonth(), dom)
  if (toISO(cand) < start) cand = onDay(d.getFullYear(), d.getMonth() + 1, dom)
  return toISO(cand)
}

/** day `dom` of the month, or the month's last day when it's shorter (31 = always the last day) */
function onDay(year: number, month: number, dom: number): Date {
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(dom, last))
}

export const LAST_DAY = 31

export function monthlyLabel(r: Recurring): string {
  const dom = r.dayOfMonth ?? Number(r.startDate.slice(8))
  if (dom >= LAST_DAY) return 'Monthly on the last day'
  return dom > 28 ? `Monthly on day ${dom} (or the last day)` : `Monthly on day ${dom}`
}

/**
 * A monthly entry is added at most once a month. Before month-end support,
 * bills set for the 29th-31st were added on the 28th; this stops them from
 * being added a second time later in that same month.
 */
function alreadyThisMonth(r: Recurring, date: string): boolean {
  return r.freq === 'monthly' && !!r.lastPosted && r.lastPosted.slice(0, 7) === date.slice(0, 7)
}

/** all occurrence dates in (lastPosted, upTo] */
export function dueDates(r: Recurring, upTo: string): string[] {
  if (!r.active) return []
  const out: string[] = []
  let cur = r.lastPosted ? addDays(r.lastPosted, 1) : r.startDate
  for (let i = 0; i < 120; i++) {
    const n = nextOn(r, cur)
    if (n > upTo || (r.endDate && n > r.endDate)) break
    if (!alreadyThisMonth(r, n)) out.push(n)
    cur = addDays(n, 1)
  }
  return out
}

export function upcoming(r: Recurring, from: string, count = 3): string[] {
  const out: string[] = []
  let cur = r.lastPosted && addDays(r.lastPosted, 1) > from ? addDays(r.lastPosted, 1) : from
  for (let i = 0; out.length < count && i < count + 1; i++) {
    const n = nextOn(r, cur)
    if (r.endDate && n > r.endDate) break
    if (!alreadyThisMonth(r, n)) out.push(n)
    cur = addDays(n, 1)
  }
  return out
}

/** repeating entries due in [start, end] that haven't been added yet (only after `after`) */
export function scheduledIn(list: Recurring[], start: string, end: string, after: string) {
  const out: { r: Recurring; date: string }[] = []
  const from = start > after ? start : addDays(after, 1)
  if (from > end) return out
  for (const r of list) {
    if (!r.active) continue
    let cur = r.lastPosted && addDays(r.lastPosted, 1) > from ? addDays(r.lastPosted, 1) : from
    for (let i = 0; i < 60; i++) {
      const n = nextOn(r, cur)
      if (n > end || (r.endDate && n > r.endDate)) break
      if (!alreadyThisMonth(r, n)) out.push({ r, date: n })
      cur = addDays(n, 1)
    }
  }
  return out
}
