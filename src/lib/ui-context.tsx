import { createContext, useContext } from 'react'
import type { Transaction } from './types'

export type Tab = 'home' | 'activity' | 'stats' | 'budget' | 'invest' | 'settings'
export interface UI {
  openEditor: (t?: Transaction | null, type?: 'expense' | 'income' | 'transfer', date?: string) => void
  go: (t: Tab) => void
  focusMonth: string
  setFocusMonth: (m: string) => void
}
export const UICtx = createContext<UI | null>(null)
export const useUI = () => {
  const u = useContext(UICtx)
  if (!u) throw new Error('UI missing')
  return u
}
