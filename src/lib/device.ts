/**
 * Keeping data safe on this device.
 *
 * SpendWise keeps everything in localStorage. Browsers may clear that on their own
 * (Safari does after 7 days without a visit, unless the app is on the Home Screen),
 * so the app asks for persistent storage and reminds you to back up.
 */

const BACKUP_KEY = 'spendwise:backup'
const ASKED_KEY = 'spendwise:persist-asked'
/** how long after the last backup the reminder shows */
export const BACKUP_EVERY_DAYS = 14

export type Persistence = 'kept' | 'may-clear' | 'unknown'

/** whether the browser has promised to keep this site's data */
export async function storageState(): Promise<Persistence> {
  try {
    if (!navigator.storage?.persisted) return 'unknown'
    return (await navigator.storage.persisted()) ? 'kept' : 'may-clear'
  } catch {
    return 'unknown'
  }
}

/** ask the browser to keep this site's data; asks once on its own, or again when you tap */
export async function askToKeep(force = false): Promise<Persistence> {
  try {
    if (!navigator.storage?.persist) return 'unknown'
    if (await navigator.storage.persisted()) return 'kept'
    if (!force && localStorage.getItem(ASKED_KEY)) return 'may-clear'
    localStorage.setItem(ASKED_KEY, String(Date.now()))
    return (await navigator.storage.persist()) ? 'kept' : 'may-clear'
  } catch {
    return 'unknown'
  }
}

export function lastBackup(): number | undefined {
  const v = Number(localStorage.getItem(BACKUP_KEY))
  return Number.isFinite(v) && v > 0 ? v : undefined
}

export function noteBackup(at = Date.now()) {
  try {
    localStorage.setItem(BACKUP_KEY, String(at))
  } catch {
    /* ignore */
  }
}

/** remind when you have entries, sync is off (so this device is the only copy) and the last backup is old */
export function backupDue(entries: number, syncOn: boolean, last: number | undefined, now = Date.now()): boolean {
  if (syncOn || entries === 0) return false
  return !last || now - last > BACKUP_EVERY_DAYS * 864e5
}
