import type { AppData } from './types'
import { emptyData } from './defaults'
import { validate } from './io'

const KEY = 'spendwise:v1'

/** everything SpendWise keeps on this device, or a blank start when there's nothing (or it's unreadable) */
export function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return validate(JSON.parse(raw))
  } catch {
    /* corrupted storage falls back to empty */
  }
  return emptyData()
}

/** false when the browser refused (storage full) */
export function save(data: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
