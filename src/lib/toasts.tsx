import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { uid } from './format'

export interface Toast {
  id: string
  text: string
  undo?: () => void
}

export type ShowToast = (text: string, undo?: () => void) => void

// Two contexts: showing a toast never re-renders the parts of the app that only show them
const ShowCtx = createContext<ShowToast | null>(null)
const ListCtx = createContext<{ toasts: Toast[]; dismiss: (id: string) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const toast = useCallback<ShowToast>((text, undo) => {
    const id = uid()
    setToasts((ts) => [...ts.slice(-2), { id, text, undo }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), undo ? 5000 : 3200)
  }, [])
  const dismiss = useCallback((id: string) => setToasts((ts) => ts.filter((x) => x.id !== id)), [])
  const list = useMemo(() => ({ toasts, dismiss }), [toasts, dismiss])
  return (
    <ShowCtx.Provider value={toast}>
      <ListCtx.Provider value={list}>{children}</ListCtx.Provider>
    </ShowCtx.Provider>
  )
}

/** show a short message; stable, so using it doesn't re-render on every toast */
export function useToast(): ShowToast {
  const t = useContext(ShowCtx)
  if (!t) throw new Error('ToastProvider missing')
  return t
}

/** the toasts on screen (only the toast bar needs this) */
export function useToastList() {
  const l = useContext(ListCtx)
  if (!l) throw new Error('ToastProvider missing')
  return l
}
