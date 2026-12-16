import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppData } from './types'
import { emptyData } from './defaults'
import { postRecurring } from './posting'
import { askToKeep } from './device'
import { load, save } from './storage'
import type { ShowToast } from './toasts'
import { loadMeta, merge, pull, push, saveMeta, sameData, stampChanges, type Envelope, type Stamps, type SyncMeta } from './sync'

export interface SyncState {
  code?: string
  status: 'off' | 'syncing' | 'ok' | 'error'
  error?: string
  lastSync?: number
}

/**
 * Owns the app's data: loads and saves it on this device, stamps every edit,
 * syncs with other devices and adds repeating entries that came due.
 * Every function it returns is stable.
 */
export function useSyncedData(toast: ShowToast) {
  const [data, setData] = useState<AppData>(load)

  const meta = useRef<SyncMeta>(loadMeta())
  const prev = useRef<AppData>(data)
  const dataRef = useRef<AppData>(data)
  dataRef.current = data
  /** data that just came from the sync copy: it is not your edit, so it gets no new stamps */
  const fromRemote = useRef<AppData | null>(null)
  const busy = useRef(false)
  const again = useRef(false)
  const pushTimer = useRef<number | undefined>(undefined)
  const inflight = useRef<Promise<boolean>>(Promise.resolve(true))
  /** low sync stamps for entries SpendWise posted by itself, used by the next save */
  const quiet = useRef<Stamps>({})

  /** add repeating entries that have come due, keeping their sync stamps low */
  const withPosts = useCallback(
    (d: AppData) => {
      const { data: nd, posted, stamps } = postRecurring(d, meta.current.dead)
      if (posted.length) {
        Object.assign(quiet.current, stamps)
        setTimeout(() => toast(`Added ${posted.length} repeating ${posted.length > 1 ? 'entries' : 'entry'}: ${[...new Set(posted.map((p) => p.note))].join(', ')}`), 400)
      }
      return nd
    },
    [toast],
  )
  const postDue = useCallback(() => setData((d) => withPosts(d)), [withPosts])
  const [sync, setSync] = useState<SyncState>(() => ({ code: meta.current.code, status: meta.current.code ? 'ok' : 'off', lastSync: meta.current.lastSync }))

  const runSync = useCallback((): Promise<boolean> => {
    if (busy.current) {
      again.current = true
      return inflight.current
    }
    const once = async (): Promise<boolean> => {
      const code = meta.current.code
      if (!code) return false
      busy.current = true
      setSync((s) => ({ ...s, status: 'syncing', error: undefined }))
      try {
        for (let round = 0; round < 3; round++) {
          const snapshot = dataRef.current
          const remote = await pull(code)
          const local: Envelope = { data: snapshot, stamps: meta.current.stamps, dead: meta.current.dead }
          const merged = remote ? merge(local, remote, Date.now(), meta.current.lastSync) : local
          if (dataRef.current !== snapshot) continue // you edited while we were fetching; go again with the edit
          const changedLocal = !sameData(merged.data, snapshot)
          const changedRemote = !remote || !sameData(merged.data, remote.data) || JSON.stringify([merged.stamps, merged.dead]) !== JSON.stringify([remote.stamps, remote.dead])
          if (changedRemote) await push(code, merged)
          if (dataRef.current !== snapshot) continue
          meta.current = { ...meta.current, stamps: merged.stamps, dead: merged.dead, lastSync: Date.now() }
          saveMeta(meta.current)
          if (changedLocal) {
            fromRemote.current = merged.data
            setData(merged.data)
          }
          break
        }
        setSync({ code, status: 'ok', lastSync: meta.current.lastSync })
        return true
      } catch (e) {
        const msg = e instanceof TypeError ? "Couldn't reach the sync server. Your entries are safe on this device." : (e as Error).message
        setSync((s) => ({ ...s, status: 'error', error: msg }))
        return false
      } finally {
        busy.current = false
        if (again.current) {
          again.current = false
          setTimeout(() => void runSync(), 300)
        }
      }
    }
    inflight.current = once()
    return inflight.current
  }, [])

  // once there's something to lose, ask the browser not to clear it on its own
  const askedKeep = useRef(false)

  // save locally, note what changed, and send changes to other devices
  useEffect(() => {
    if (!save(data)) toast('Could not save on this device (storage full?)')
    if (!askedKeep.current && data.transactions.length) {
      askedKeep.current = true
      void askToKeep()
    }
    if (prev.current === data) return
    // anything that changed on top of data from the sync copy (or since the last save) is an edit
    const from = fromRemote.current ?? prev.current
    fromRemote.current = null
    if (from !== data) {
      meta.current = stampChanges(from, data, meta.current, Date.now(), quiet.current)
      quiet.current = {}
      saveMeta(meta.current)
      if (meta.current.code) {
        window.clearTimeout(pushTimer.current)
        pushTimer.current = window.setTimeout(() => void runSync(), 1200)
      }
    }
    prev.current = data
  }, [data, toast, runSync])

  // On open and whenever you come back to the app: pick up changes from other devices first,
  // then post repeating entries that came due. Posting before the first pull would post a bill
  // with an amount another device already changed, or bring back one it deleted.
  // Also syncs when the connection returns and every 45s while open.
  useEffect(() => {
    const refresh = () => {
      if (meta.current.code) void runSync().finally(postDue)
      else postDue()
    }
    refresh()
    const onVis = () => document.visibilityState === 'visible' && refresh()
    const onOnline = () => void runSync()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onOnline)
    const iv = window.setInterval(() => document.visibilityState === 'visible' && void runSync(), 45_000)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onOnline)
      window.clearInterval(iv)
    }
  }, [runSync, postDue])

  const startSync = useCallback(
    async (code: string, fresh: boolean) => {
      const m = meta.current
      if (fresh) {
        // this device is the starting copy: mark everything on it as current
        const now = Date.now()
        const stamps = { ...m.stamps }
        const d = dataRef.current
        for (const c of ['accounts', 'categories', 'transactions', 'recurring', 'periodBudgets'] as const)
          for (const x of d[c] as { id: string }[]) stamps[`${c}:${x.id}`] = now
        stamps.plan = now
        stamps.currency = now
        meta.current = { ...m, code, stamps }
      } else {
        // joining: a device that has never been edited takes the synced copy as it is
        const pristine = !Object.keys(m.stamps).length && !Object.keys(m.dead).length
        meta.current = { ...m, code }
        if (pristine) {
          try {
            const remote = await pull(code)
            if (!remote) {
              meta.current = { ...m }
              setSync({ status: 'error', error: 'No synced data found for this code. Check it and try again.' })
              return false
            }
            meta.current = { code, stamps: remote.stamps, dead: remote.dead, lastSync: Date.now() }
            saveMeta(meta.current)
            fromRemote.current = remote.data
            setData(remote.data)
            setSync({ code, status: 'ok', lastSync: meta.current.lastSync })
            return true
          } catch (e) {
            meta.current = { ...m }
            const msg = e instanceof TypeError ? "Couldn't reach the sync server. Check your internet and try again." : (e as Error).message
            setSync({ status: 'error', error: msg })
            return false
          }
        }
      }
      saveMeta(meta.current)
      setSync({ code, status: 'syncing' })
      const ok = await runSync()
      if (!ok && !fresh) {
        meta.current = { ...meta.current, code: undefined }
        saveMeta(meta.current)
      }
      return ok
    },
    [runSync],
  )

  const stopSync = useCallback(() => {
    meta.current = { ...meta.current, code: undefined, lastSync: undefined }
    saveMeta(meta.current)
    setSync({ status: 'off' })
  }, [])


  const eraseDevice = useCallback(() => {
    // leaves other devices untouched: sync is turned off here first, and nothing is sent
    meta.current = { stamps: {}, dead: {} }
    saveMeta(meta.current)
    setSync({ status: 'off' })
    const blank = emptyData()
    fromRemote.current = blank
    setData(blank)
  }, [])

  /** deletion marks, so an import doesn't bring back what was deleted on purpose */
  const deadMarks = useCallback(() => meta.current.dead, [])
  const current = useCallback(() => dataRef.current, [])

  return { data, setData, current, withPosts, deadMarks, sync, startSync, stopSync, runSync, eraseDevice }
}
