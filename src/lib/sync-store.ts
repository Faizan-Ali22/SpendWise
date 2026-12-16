/**
 * Where the encrypted sync copy is kept.
 *
 * Sync only needs two things from a storage service: read the text stored under an id,
 * and replace it. Everything else (the code, encryption, merging) happens in the browser,
 * so moving to another service means writing one more `SyncStore` and switching `syncStore`.
 * The service only ever sees ciphertext.
 */
export interface SyncStore {
  /** shown in Settings */
  name: string
  /** the stored text, or null when nothing is stored under this id yet */
  read(id: string): Promise<string | null>
  write(id: string, body: string): Promise<void>
}

/** textdb.dev: free, no account, public by unguessable id. No stated retention or uptime (see docs/adr). */
export const textdb: SyncStore = {
  name: 'textdb.dev',
  async read(id) {
    const res = await fetch(`https://textdb.dev/api/data/${id}`, { cache: 'no-store' })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Sync server answered ${res.status}`)
    const text = (await res.text()).trim()
    return text || null
  },
  async write(id, body) {
    // text/plain keeps this a "simple" request (no CORS preflight)
    const res = await fetch(`https://textdb.dev/api/data/${id}`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body })
    if (!res.ok) throw new Error(`Sync server answered ${res.status}`)
  },
}

/** kept in memory only; for tests */
export function memoryStore(): SyncStore & { items: Map<string, string> } {
  const items = new Map<string, string>()
  return {
    name: 'memory',
    items,
    read: async (id) => items.get(id) ?? null,
    write: async (id, body) => void items.set(id, body),
  }
}

/** the service sync uses now */
export const syncStore: SyncStore = textdb
