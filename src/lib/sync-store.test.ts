import { describe, expect, it } from 'vitest'
import { memoryStore } from './sync-store'
import { pull, push } from './sync'
import { data, tx } from '../test/fixtures'

describe('sync storage', () => {
  const code = 'ABCD-EFGH-JKMN-PQRS' // made up

  it('stores only ciphertext and reads back the same data', async () => {
    const store = memoryStore()
    const d = data({ transactions: [tx({ id: 'a', note: 'secret note' })] })
    await push(code, { data: d, stamps: { 'transactions:a': 1 }, dead: {} }, store)
    const [stored] = [...store.items.values()]
    expect(stored).not.toContain('secret note')
    const back = await pull(code, store)
    expect(back?.data.transactions[0].note).toBe('secret note')
    expect(back?.stamps).toEqual({ 'transactions:a': 1 })
  })

  it('finds nothing before the first upload, and nothing with another code', async () => {
    const store = memoryStore()
    expect(await pull(code, store)).toBeNull()
    await push(code, { data: data(), stamps: {}, dead: {} }, store)
    expect(await pull('ZZZZ-ZZZZ-ZZZZ-ZZZZ', store)).toBeNull()
  })
})
