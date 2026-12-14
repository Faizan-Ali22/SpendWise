import type { AppData } from './types'
import { validate } from './io'

/**
 * Sync between devices with one code.
 *
 * The code is a 16 character secret (80 bits). Both the storage address and the
 * encryption key are derived from it, so the code is the only thing a device needs.
 * Data is gzip-compressed and encrypted with AES-GCM in the browser before upload;
 * the storage service only ever sees ciphertext.
 */

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' // Crockford base32
const STORE = 'https://textdb.dev/api/data/'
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

export async function pull(code: string): Promise<Envelope | null> {
  const { id, key } = await deriveKeys(code)
  const res = await fetch(STORE + id, { cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Sync server answered ${res.status}`)
  const text = (await res.text()).trim()
  if (!text) return null
  return open(text, key)
}

export async function push(code: string, env: Envelope): Promise<void> {
  const { id, key } = await deriveKeys(code)
  const body = await seal(env, key)
  // text/plain keeps this a "simple" request (no CORS preflight)
  const res = await fetch(STORE + id, { method: 'POST', headers: { 'content-type': 'text/plain' }, body })
  if (!res.ok) throw new Error(`Sync server answered ${res.status}`)
}

/* ---------- change tracking & merge ---------- */

const COLLECTIONS = ['accounts', 'categories', 'transactions', 'recurring', 'periodBudgets'] as const
type Coll = (typeof COLLECTIONS)[number]
const SINGLES = ['plan', 'currency'] as const

/** stamp every item that differs between two versions of the data */
export function stampChanges(prev: AppData, next: AppData, meta: SyncMeta, now = Date.now()): SyncMeta {
  const stamps = { ...meta.stamps }
  const dead = { ...meta.dead }
  for (const c of COLLECTIONS) {
    const before = new Map((prev[c] as { id: string }[]).map((x) => [x.id, x]))
    const after = new Map((next[c] as { id: string }[]).map((x) => [x.id, x]))
    for (const [id, item] of after) {
      const old = before.get(id)
      if (!old || (old !== item && JSON.stringify(old) !== JSON.stringify(item))) {
        stamps[`${c}:${id}`] = now
        delete dead[`${c}:${id}`]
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

/** combine two copies item by item; the newer edit of each item wins, deletions included */
export function merge(local: Envelope, remote: Envelope): Envelope {
  const stamps = maxMerge(local.stamps, remote.stamps)
  const dead = maxMerge(local.dead, remote.dead)
  const data = { ...local.data } as AppData
  for (const c of COLLECTIONS) {
    const L = local.data[c] as { id: string }[]
    const R = remote.data[c] as { id: string }[]
    const rMap = new Map(R.map((x) => [x.id, x]))
    const seen = new Set<string>()
    const out: { id: string }[] = []
    const pick = (id: string) => {
      const k = `${c}:${id}`
      const l = L.find((x) => x.id === id)
      const r = rMap.get(id)
      const lt = local.stamps[k] ?? 0
      const rt = remote.stamps[k] ?? 0
      const item = !l ? r : !r ? l : rt > lt ? r : l
      const t = Math.max(l ? lt : -1, r ? rt : -1)
      if (dead[k] !== undefined && dead[k] >= t) return null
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
    if ((remote.stamps[s] ?? 0) > (local.stamps[s] ?? 0)) (data as unknown as Record<string, unknown>)[s] = remote.data[s]
  }
  // forget deletion marks older than 90 days so the copy does not grow forever
  const cutoff = Date.now() - 90 * 864e5
  for (const [k, v] of Object.entries(dead)) if (v < cutoff) delete dead[k]
  return { data, stamps, dead }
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
