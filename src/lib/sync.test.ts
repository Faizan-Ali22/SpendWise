import { describe, expect, it } from 'vitest'
import { merge, stampChanges, type Envelope, type SyncMeta } from './sync'
import { postRecurring, postedId } from './posting'
import { at, data, rule, tx } from '../test/fixtures'
import type { AppData } from './types'

const blank = (): SyncMeta => ({ stamps: {}, dead: {} })
const env = (d: AppData, m: SyncMeta): Envelope => ({ data: d, stamps: m.stamps, dead: m.dead })

describe('stampChanges', () => {
  it('stamps new and changed items with the edit time, and marks removed ones dead', () => {
    const a = data({ transactions: [tx({ id: 'x' }), tx({ id: 'y' })] })
    const b = data({ transactions: [tx({ id: 'x', amount: 5 }), tx({ id: 'z' })] })
    const m = stampChanges(a, b, blank(), 50)
    expect(m.stamps['transactions:x']).toBe(50)
    expect(m.stamps['transactions:z']).toBe(50)
    expect(m.dead['transactions:y']).toBe(50)
  })

  it("doesn't count a repeating rule's lastPosted as an edit", () => {
    const a = data({ recurring: [rule({ id: 'net' })] })
    const b = data({ recurring: [rule({ id: 'net', lastPosted: '2026-02-05' })] })
    expect(stampChanges(a, b, blank(), 50).stamps['recurring:net']).toBeUndefined()
  })

  it('gives entries posted automatically their low stamp and keeps a deletion mark', () => {
    const a = data()
    const b = data({ transactions: [tx({ id: 'r-net-2026-02-05' })] })
    const m = stampChanges(a, b, { stamps: {}, dead: { 'transactions:r-net-2026-02-05': 90 } }, 100, { 'transactions:r-net-2026-02-05': 10 })
    expect(m.stamps['transactions:r-net-2026-02-05']).toBe(10)
    expect(m.dead['transactions:r-net-2026-02-05']).toBe(90)
  })
})

describe('merge', () => {
  it('keeps the newer edit of each item and applies newer deletions', () => {
    const local = env(data({ transactions: [tx({ id: 'a', amount: 1 }), tx({ id: 'b' })] }), { stamps: { 'transactions:a': 10, 'transactions:b': 10 }, dead: {} })
    const remote = env(data({ transactions: [tx({ id: 'a', amount: 2 })] }), { stamps: { 'transactions:a': 20 }, dead: { 'transactions:b': 30 } })
    const out = merge(local, remote, at('2026-01-20'))
    expect(out.data.transactions.map((t) => [t.id, t.amount])).toEqual([['a', 2]])
  })

  it('brings a set-aside expense to the other device, and takes it off there once paid', () => {
    const item = { id: 's', label: 'Shoes', amount: 3000, createdAt: 1 }
    const added = stampChanges(data(), data({ setAside: [item] }), blank(), 10)
    const b = merge(env(data(), blank()), env(data({ setAside: [item] }), added), at('2026-01-20'))
    expect(b.data.setAside).toEqual([item])
    const paid = stampChanges(data({ setAside: [item] }), data(), added, at('2026-01-19'))
    expect(merge(b, env(data(), paid), at('2026-01-20')).data.setAside).toEqual([])
  })

  it('gives the same answer on both devices when stamps tie', () => {
    const l = env(data({ transactions: [tx({ id: 'a', amount: 1 })] }), { stamps: { 'transactions:a': 10 }, dead: {} })
    const r = env(data({ transactions: [tx({ id: 'a', amount: 2 })] }), { stamps: { 'transactions:a': 10 }, dead: {} })
    expect(merge(l, r).data.transactions).toEqual(merge(r, l).data.transactions)
  })

  it('keeps the furthest posted-up-to date of a repeating rule', () => {
    const l = env(data({ recurring: [rule({ id: 'net', lastPosted: '2026-03-05' })] }), { stamps: { 'recurring:net': 10 }, dead: {} })
    const r = env(data({ recurring: [rule({ id: 'net', amount: 1200, lastPosted: '2026-01-05' })] }), { stamps: { 'recurring:net': 20 }, dead: {} })
    const [net] = merge(l, r).data.recurring
    expect(net.amount).toBe(1200)
    expect(net.lastPosted).toBe('2026-03-05')
  })
})

/**
 * Two devices, A and B, both synced. B was closed for a while. When B opens it posts the
 * repeating bill that came due before it has pulled A's changes (the bug in the review).
 */
describe('repeating bills across two devices', () => {
  const start = data({ recurring: [rule({ id: 'net', amount: 1000, lastPosted: '2026-01-05' })] })
  const startMeta = (): SyncMeta => ({ stamps: { 'recurring:net': at('2026-01-01') }, dead: {} })

  /** B opens on 10 Feb and posts what came due, with no pull first */
  const bOpens = (dead = {}) => {
    const p = postRecurring(start, dead, '2026-02-10')
    const meta = stampChanges(start, p.data, startMeta(), at('2026-02-10'), p.stamps)
    return env(p.data, meta)
  }

  it("A's new amount for a bill it already got wins over B's automatic copy", () => {
    // A posted 5 Feb at 1000, then changed that entry to 1250 on 6 Feb
    const aData = data({ recurring: [rule({ id: 'net', lastPosted: '2026-02-05' })], transactions: [tx({ id: postedId('net', '2026-02-05'), amount: 1250, recurringId: 'net', date: '2026-02-05' })] })
    const aMeta: SyncMeta = { stamps: { 'recurring:net': at('2026-01-01'), [`transactions:${postedId('net', '2026-02-05')}`]: at('2026-02-06') }, dead: {} }
    const out = merge(bOpens(), env(aData, aMeta), at('2026-02-10'))
    expect(out.data.transactions.find((t) => t.id === postedId('net', '2026-02-05'))?.amount).toBe(1250)
  })

  it("an entry A deleted doesn't come back from B", () => {
    const aData = data({ recurring: [rule({ id: 'net', lastPosted: '2026-02-05' })] })
    const aMeta: SyncMeta = { stamps: { 'recurring:net': at('2026-01-01') }, dead: { [`transactions:${postedId('net', '2026-02-05')}`]: at('2026-02-06') } }
    const out = merge(bOpens(), env(aData, aMeta), at('2026-02-10'))
    expect(out.data.transactions).toEqual([])
  })

  it("a rule A deleted isn't brought back by B updating its own copy", () => {
    const aMeta: SyncMeta = { stamps: {}, dead: { 'recurring:net': at('2026-01-20') } }
    const out = merge(bOpens(), env(data(), aMeta), at('2026-02-10'))
    expect(out.data.recurring).toEqual([])
  })

  it("a rule A edited keeps A's amount after B posts with the old one", () => {
    const aData = data({ recurring: [rule({ id: 'net', amount: 1500, lastPosted: '2026-01-05' })] })
    const aMeta: SyncMeta = { stamps: { 'recurring:net': at('2026-01-20') }, dead: {} }
    const out = merge(bOpens(), env(aData, aMeta), at('2026-02-10'))
    expect(out.data.recurring[0].amount).toBe(1500)
    expect(out.data.recurring[0].lastPosted).toBe('2026-02-05')
  })

  it('B never posts an entry you deleted on B itself', () => {
    const dead = { [`transactions:${postedId('net', '2026-02-05')}`]: at('2026-02-06') }
    expect(postRecurring({ ...start, recurring: [rule({ id: 'net', lastPosted: '2026-01-05' })] }, dead, '2026-02-10').posted).toEqual([])
  })

  it('two devices posting the same bill make the very same entry', () => {
    const one = postRecurring(start, {}, '2026-02-10').posted
    const two = postRecurring(start, {}, '2026-02-20').posted
    expect(one).toEqual(two)
  })
})

describe('a device that was away longer than deletion marks are kept', () => {
  const day = 864e5
  const now = at('2026-06-01')
  const lastSync = now - 120 * day
  const old = now - 200 * day
  // the synced copy: "gone" was deleted 110 days ago and its mark has since been forgotten
  const remote = env(data({ transactions: [tx({ id: 'kept' })] }), { stamps: { 'transactions:kept': old }, dead: {} })

  it("drops what was deleted elsewhere instead of sending it back", () => {
    const local = env(data({ transactions: [tx({ id: 'kept' }), tx({ id: 'gone' })] }), { stamps: { 'transactions:kept': old, 'transactions:gone': old }, dead: {} })
    expect(merge(local, remote, now, lastSync).data.transactions.map((t) => t.id)).toEqual(['kept'])
  })

  it('keeps what it added or edited while away', () => {
    const local = env(data({ transactions: [tx({ id: 'kept' }), tx({ id: 'mine' })] }), { stamps: { 'transactions:kept': old, 'transactions:mine': now - 5 * day }, dead: {} })
    expect(merge(local, remote, now, lastSync).data.transactions.map((t) => t.id)).toEqual(['kept', 'mine'])
  })

  it('keeps a recent item the copy is missing (another device may have just overwritten it)', () => {
    const recent = now - 2 * day
    const local = env(data({ transactions: [tx({ id: 'kept' }), tx({ id: 'new' })] }), { stamps: { 'transactions:kept': old, 'transactions:new': recent }, dead: {} })
    expect(merge(local, remote, now, recent + 1000).data.transactions.map((t) => t.id)).toEqual(['kept', 'new'])
  })

  it('does nothing on the first sync', () => {
    const local = env(data({ transactions: [tx({ id: 'kept' }), tx({ id: 'gone' })] }), { stamps: { 'transactions:gone': old }, dead: {} })
    expect(merge(local, remote, now).data.transactions).toHaveLength(2)
  })
})
