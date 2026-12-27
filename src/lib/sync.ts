import type { AppData, Recurring } from './types'
import { validate } from './io'
import { syncStore, type SyncStore } from './sync-store'
import { toISO } from './dates'

/**
 * Sync between devices with one code.
 *
 * The code is a 16 character secret (80 bits). Both the storage address and the
 * encryption key are derived from it, so the code is the only thing a device needs.
 * Data is gzip-compressed and encrypted with AES-GCM in the browser before upload;
 * the storage service only ever sees ciphertext.
 */

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' // Crockford base32
const META_KEY = 'spendwise:sync'

export type Stamps = Record<string, number>

export interface SyncMeta {
  code?: string
  /** last change time per item, key = "collection:id" */
  stamps: Stamps
  /** deletion time per item */
  dead: Stamps
  lastSync?: number
}

export interface Envelope {
  data: AppData
  stamps: Stamps
  dead: Stamps
}

/* ---------- code ---------- */

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  let s = ''
  for (const b of bytes) s += ALPHABET[b & 31]
  return formatCode(s)
}

export function normalizeCode(input: string): string | null {
  const s = input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
  if (s.length !== 16 || [...s].some((c) => !ALPHABET.includes(c))) return null
  return formatCode(s)
}

export const formatCode = (s: string) => s.replace(/[\s-]/g, '').match(/.{1,4}/g)!.join('-')

/* ---------- keys ---------- */

interface Keys {
  id: string
  key: CryptoKey
}
const keyCache = new Map<string, Promise<Keys>>()

export function deriveKeys(code: string): Promise<Keys> {
  let p = keyCache.get(code)
  if (!p) {
    p = (async () => {
      const enc = new TextEncoder()
      const base = await crypto.subtle.importKey('raw', enc.encode(code.replace(/-/g, '')), 'PBKDF2', false, ['deriveBits'])
      const bits = new Uint8Array(
        await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('spendwise-sync-v1'), iterations: 150_000, hash: 'SHA-256' }, base, 384),
      )
      const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])
      const hex = [...bits.slice(32, 48)].map((b) => b.toString(16).padStart(2, '0')).join('')
      const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
      return { id, key }
    })()
    keyCache.set(code, p)
  }
  return p
}

/* ---------- encryption ---------- */

const b64 = (u: Uint8Array) => {
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream))
  return new Uint8Array(await out.arrayBuffer())
}
const canZip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

async function seal(env: Envelope, key: CryptoKey): Promise<string> {
  let plain = new TextEncoder().encode(JSON.stringify(env))
  if (canZip) plain = await pipe(plain, new CompressionStream('gzip'))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain as BufferSource))
  return JSON.stringify({ sw: 1, z: canZip ? 1 : 0, iv: b64(iv), ct: b64(ct) })
}

async function open(text: string, key: CryptoKey): Promise<Envelope> {
  let box: { sw?: number; z?: number; iv?: string; ct?: string }
  try {
    box = JSON.parse(text)
  } catch {
    throw new Error('The synced copy is damaged')
  }
  if (box.sw !== 1 || !box.iv || !box.ct) throw new Error('The synced copy is damaged')
  let plain: Uint8Array
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) as BufferSource }, key, unb64(box.ct) as BufferSource))
  } catch {
    throw new Error('Could not unlock the synced copy with this code')
  }
  if (box.z) {
    if (!canZip) throw new Error('This browser is too old to read the synced copy')
    plain = await pipe(plain, new DecompressionStream('gzip'))
  }
  const env = JSON.parse(new TextDecoder().decode(plain)) as Envelope
  return { data: validate(env.data), stamps: env.stamps ?? {}, dead: env.dead ?? {} }
}

/* ---------- remote ---------- */

export async function pull(code: string, store: SyncStore = syncStore): Promise<Envelope | null> {
  const { id, key } = await deriveKeys(code)
  const text = await store.read(id)
  return text ? open(text, key) : null
}

export async function push(code: string, env: Envelope, store: SyncStore = syncStore): Promise<void> {
  const { id, key } = await deriveKeys(code)
  await store.write(id, await seal(env, key))
}

/* ---------- change tracking & merge ---------- */

export const COLLECTIONS = ['accounts', 'categories', 'transactions', 'recurring', 'periodBudgets', 'setAside'] as const
type Coll = (typeof COLLECTIONS)[number]
const SINGLES = ['plan', 'currency'] as const

/** what counts as an edit of an item. A repeating rule's `lastPosted` is bookkeeping every device updates on its own, not an edit */
const editable = (c: Coll, item: { id: string }) => {
  if (c !== 'recurring') return item
  const { lastPosted: _skip, ...rest } = item as Recurring
  return rest
}
const sameItem = (c: Coll, a: { id: string }, b: { id: string }) => a === b || JSON.stringify(editable(c, a)) === JSON.stringify(editable(c, b))

/**
 * Stamp every item that differs between two versions of the data.
 * `quiet` gives items SpendWise changed by itself (repeating entries it posted) a fixed low stamp
 * instead of "now", so a real edit or deletion from another device always wins over them.
 */
export function stampChanges(prev: AppData, next: AppData, meta: SyncMeta, now = Date.now(), quiet: Stamps = {}): SyncMeta {
  const stamps = { ...meta.stamps }
  const dead = { ...meta.dead }
  for (const c of COLLECTIONS) {
    const before = new Map((prev[c] as { id: string }[]).map((x) => [x.id, x]))
    const after = new Map((next[c] as { id: string }[]).map((x) => [x.id, x]))
    for (const [id, item] of after) {
      const old = before.get(id)
      const k = `${c}:${id}`
      if (!old && quiet[k] !== undefined) {
        // posted automatically: keep any deletion mark, it is newer than this copy
        stamps[k] = Math.max(stamps[k] ?? 0, quiet[k])
        continue
      }
      if (!old || !sameItem(c, old, item)) {
        stamps[k] = now
        delete dead[k]
      }
    }
    for (const id of before.keys()) if (!after.has(id)) dead[`${c}:${id}`] = now
  }
  for (const s of SINGLES) if (JSON.stringify(prev[s]) !== JSON.stringify(next[s])) stamps[s] = now
  return { ...meta, stamps, dead }
}

const maxMerge = (a: Stamps, b: Stamps) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) if (!(k in out) || v > out[k]) out[k] = v
  return out
}

/** when both copies have the same stamp but differ, both devices must pick the same one, or they would swap copies forever */
const tieBreak = <T>(l: T, r: T): T => (JSON.stringify(r) > JSON.stringify(l) ? r : l)

/** deletion marks are kept this long, so the synced copy doesn't grow forever */
export const KEEP_DEAD_DAYS = 90

/**
 * Combine two copies item by item; the newer edit of each item wins, deletions included.
 *
 * `lastSync` is when this device last synced. An item this device already had then, that the
 * synced copy no longer has, with no deletion mark, and untouched for longer than deletion marks
 * are kept, was deleted on another device while this one was away: it is dropped instead of
 * being sent back.
 */
export function merge(local: Envelope, remote: Envelope, now = Date.now(), lastSync?: number): Envelope {
  const stamps = maxMerge(local.stamps, remote.stamps)
  const dead = maxMerge(local.dead, remote.dead)
  const cutoff = now - KEEP_DEAD_DAYS * 864e5
  const lastDay = lastSync === undefined ? '' : toISO(new Date(lastSync))
  const deletedWhileAway = (c: Coll, id: string, lt: number) => {
    if (lastSync === undefined || lt > lastSync || lt >= cutoff) return false
    // an entry posted automatically on the day of the last sync may not have reached the copy yet
    const auto = c === 'transactions' && /^r-.+-(\d{4}-\d{2}-\d{2})$/.exec(id)
    return !(auto && auto[1] >= lastDay)
  }
  const data = { ...local.data } as AppData
  for (const c of COLLECTIONS) {
    const L = local.data[c] as { id: string }[]
    const R = remote.data[c] as { id: string }[]
    const lMap = new Map(L.map((x) => [x.id, x]))
    const rMap = new Map(R.map((x) => [x.id, x]))
    const seen = new Set<string>()
    const out: { id: string }[] = []
    const pick = (id: string) => {
      const k = `${c}:${id}`
      const l = lMap.get(id)
      const r = rMap.get(id)
      const lt = local.stamps[k] ?? 0
      const rt = remote.stamps[k] ?? 0
      let item = !l ? r : !r ? l : rt > lt ? r : lt > rt ? l : tieBreak(l, r)
      const t = Math.max(l ? lt : -1, r ? rt : -1)
      if (dead[k] !== undefined && dead[k] >= t) return null
      if (l && !r && dead[k] === undefined && deletedWhileAway(c, id, lt)) return null
      if (c === 'recurring' && l && r && item) item = withLatestPost(item as Recurring, l as Recurring, r as Recurring)
      return item ?? null
    }
    for (const x of [...L, ...R]) {
      if (seen.has(x.id)) continue
      seen.add(x.id)
      const item = pick(x.id)
      if (item) out.push(item)
    }
    ;(data as unknown as Record<Coll, { id: string }[]>)[c] = out
  }
  for (const s of SINGLES) {
    const lt = local.stamps[s] ?? 0
    const rt = remote.stamps[s] ?? 0
    const value = rt > lt ? remote.data[s] : lt > rt ? local.data[s] : tieBreak(local.data[s], remote.data[s])
    ;(data as unknown as Record<string, unknown>)[s] = value
  }
  // forget old deletion marks so the copy does not grow forever
  for (const [k, v] of Object.entries(dead)) if (v < cutoff) delete dead[k]
  return { data, stamps, dead }
}

/** keep the furthest "posted up to" date of a repeating rule, so neither device posts a date twice or skips one */
function withLatestPost(item: Recurring, l: Recurring, r: Recurring): Recurring {
  if (l.startDate !== r.startDate || item.startDate !== l.startDate) return item
  const last = [l.lastPosted, r.lastPosted].filter(Boolean).sort().pop()
  return last === item.lastPosted ? item : { ...item, lastPosted: last }
}

export const sameData = (a: AppData, b: AppData) => JSON.stringify(a) === JSON.stringify(b)

/* ---------- local meta ---------- */

export function loadMeta(): SyncMeta {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (raw) {
      const m = JSON.parse(raw) as SyncMeta
      return { code: m.code, stamps: m.stamps ?? {}, dead: m.dead ?? {}, lastSync: m.lastSync }
    }
  } catch {
    /* ignore */
  }
  return { stamps: {}, dead: {} }
}

export function saveMeta(m: SyncMeta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m))
  } catch {
    /* ignore */
  }
}
