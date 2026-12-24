import { afterEach, describe, expect, it, vi } from 'vitest'
import { download, toCSV } from './io'
import { lastBackup } from './device'
import { data, tx } from '../test/fixtures'

describe('saving files in the Android app', () => {
  afterEach(() => vi.unstubAllGlobals())
  const setup = (share: () => Promise<object>) => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
    const nativePromise = vi.fn((_plugin: string, method: string, _options: Record<string, unknown>) => (method === 'share' ? share() : Promise.resolve({ uri: 'file:///cache/f' })))
    vi.stubGlobal('Capacitor', { nativePromise })
    return nativePromise
  }

  it('writes the backup and opens the share sheet', async () => {
    const native = setup(() => Promise.resolve({}))
    const d = data({ transactions: [tx({ id: 'a' })] })
    expect(await download(d)).toBe(true)
    expect(native.mock.calls[0][2].path).toMatch(/^spendwise-backup-.*\.json$/)
    expect(JSON.parse(native.mock.calls[0][2].data as string)).toEqual(d)
    expect(native.mock.calls[1][2].files).toEqual(['file:///cache/f'])
    expect(lastBackup()).toBeDefined()
  })

  it('does not count a closed share sheet as a backup', async () => {
    setup(() => Promise.reject(new Error('Share canceled')))
    expect(await download(data())).toBe(false)
    expect(lastBackup()).toBeUndefined()
  })

  it('shares the CSV too', async () => {
    const native = setup(() => Promise.resolve({}))
    toCSV(data({ transactions: [tx({ id: 'a' })] }))
    await vi.waitFor(() => expect(native).toHaveBeenCalledTimes(2))
    expect(native.mock.calls[0][2].path).toMatch(/\.csv$/)
    expect(native.mock.calls[0][2].data).toContain('"Date","Time"')
  })
})
