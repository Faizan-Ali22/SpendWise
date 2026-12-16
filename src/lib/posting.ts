import type { AppData, Transaction } from './types'
import type { Stamps } from './sync'
import { dueDates } from './recurring'
import { parse, today } from './dates'

/** the id a repeating entry gets on a given date: the same on every device, so synced devices never post a bill twice */
export const postedId = (recurringId: string, date: string) => `r-${recurringId}-${date}`

/**
 * Sync stamp for an entry SpendWise added by itself: midnight of its date.
 * Any real edit or deletion happens after that, so it always beats the automatic copy
 * another device posted with the old amount.
 */
export const autoStamp = (date: string) => parse(date).getTime()

/**
 * Post any repeating entries that have come due.
 * `dead` is the sync deletion list: an entry you deleted is never posted again.
 * Returns the new data, what was posted, and the low sync stamps those entries should get.
 */
export function postRecurring(d: AppData, dead: Stamps = {}, upTo = today()): { data: AppData; posted: Transaction[]; stamps: Stamps } {
  const posted: Transaction[] = []
  const stamps: Stamps = {}
  const have = new Set(d.transactions.map((x) => x.id))
  const recurring = d.recurring.map((r) => {
    const dates = dueDates(r, upTo)
    if (!dates.length) return r
    for (const date of dates) {
      const id = postedId(r.id, date)
      if (have.has(id) || dead[`transactions:${id}`] !== undefined) continue
      posted.push({
        id,
        type: r.type,
        date,
        amount: r.amount,
        categoryId: r.categoryId,
        accountId: r.accountId,
        note: r.note,
        recurringId: r.id,
        // fixed per date, so two devices posting the same bill produce the very same entry
        createdAt: autoStamp(date),
      })
      stamps[`transactions:${id}`] = autoStamp(date)
    }
    return { ...r, lastPosted: dates[dates.length - 1] }
  })
  const moved = recurring.some((r, i) => r !== d.recurring[i])
  if (!posted.length && !moved) return { data: d, posted, stamps }
  return { data: { ...d, recurring, transactions: posted.length ? [...d.transactions, ...posted] : d.transactions }, posted, stamps }
}
