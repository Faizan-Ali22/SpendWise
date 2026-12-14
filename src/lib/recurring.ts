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
  let cand = new Date(d.getFullYear(), d.getMonth(), Math.min(dom, 28))
  if (toISO(cand) < start) cand = new Date(d.getFullYear(), d.getMonth() + 1, Math.min(dom, 28))
  return toISO(cand)
}

/** all occurrence dates in (lastPosted, upTo] */
export function dueDates(r: Recurring, upTo: string): string[] {
  if (!r.active) return []
  const out: string[] = []
  let cur = r.lastPosted ? addDays(r.lastPosted, 1) : r.startDate
  for (let i = 0; i < 120; i++) {
    const n = nextOn(r, cur)
    if (n > upTo || (r.endDate && n > r.endDate)) break
    out.push(n)
    cur = addDays(n, 1)
  }
  return out
}

export function upcoming(r: Recurring, from: string, count = 3): string[] {
  const out: string[] = []
  let cur = r.lastPosted && addDays(r.lastPosted, 1) > from ? addDays(r.lastPosted, 1) : from
  for (let i = 0; i < count; i++) {
    const n = nextOn(r, cur)
    if (r.endDate && n > r.endDate) break
    out.push(n)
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
      out.push({ r, date: n })
      cur = addDays(n, 1)
    }
  }
  return out
}
