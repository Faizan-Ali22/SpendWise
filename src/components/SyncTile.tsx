import { useEffect, useState } from 'react'
import { Check, Cloud, CloudOff, Copy, Eye, EyeOff, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import { useActions, useSync } from '../lib/store'
import { newCode, normalizeCode } from '../lib/sync'
import { Press, Sheet, Tile } from './ui'

function ago(t?: number) {
  if (!t) return 'not yet'
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  return new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export function SyncTile({ delay = 0 }: { delay?: number }) {
  const sync = useSync()
  const { startSync, stopSync, syncNow } = sync
  const { toast } = useActions()
  const [join, setJoin] = useState(false)
  const [input, setInput] = useState('')
  const [show, setShow] = useState(false)
  const [working, setWorking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [, tick] = useState(0)

  useEffect(() => {
    const iv = setInterval(() => tick((n) => n + 1), 15_000)
    return () => clearInterval(iv)
  }, [])

  const create = async () => {
    setWorking(true)
    const code = newCode()
    const ok = await startSync(code, true)
    setWorking(false)
    setShow(true)
    toast(ok ? 'Sync is on. Enter this code on your other devices.' : 'Code made, but the first upload failed. It will retry.')
  }

  const doJoin = async () => {
    const code = normalizeCode(input)
    if (!code) return toast('A code has 16 letters and numbers, like ABCD-EFGH-JKMN-PQRS')
    setWorking(true)
    const ok = await startSync(code, false)
    setWorking(false)
    if (ok) {
      setJoin(false)
      setInput('')
      toast('Synced. This device now shares your entries.')
    }
  }

  const copy = async () => {
    if (!sync.code) return
    try {
      await navigator.clipboard.writeText(sync.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setShow(true)
    }
  }

  const on = !!sync.code

  return (
    <Tile tilt={false} delay={delay}>
      <div className="mb-3 flex items-center justify-between">
        <span className="tile-label flex items-center gap-1.5">{on ? <Cloud size={12} /> : <CloudOff size={12} />} Sync across devices</span>
        {on && (
          <span className={`flex items-center gap-1 text-[11px] ${sync.status === 'error' ? 'text-rose-300' : 'text-muted'}`}>
            {sync.status === 'syncing' ? <Loader2 size={12} className="animate-spin" /> : sync.status === 'error' ? null : <Check size={12} className="text-emerald-300" />}
            {sync.status === 'syncing' ? 'Syncing' : sync.status === 'error' ? 'Not synced' : `Synced ${ago(sync.lastSync)}`}
          </span>
        )}
      </div>

      {on ? (
        <>
          <div className="flex items-center gap-2 rounded-2xl bg-white/[.05] px-4 py-3">
            <KeyRound size={16} className="shrink-0 text-cyan-300" />
            <span className="figure flex-1 font-mono text-[15px] tracking-wider">{show ? sync.code : '••••-••••-••••-' + sync.code!.slice(-4)}</span>
            <button type="button" onClick={() => setShow((v) => !v)} className="p-1 text-muted" aria-label={show ? 'Hide code' : 'Show code'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button type="button" onClick={copy} className="p-1 text-muted" aria-label="Copy code">
              {copied ? <Check size={16} className="text-emerald-300" /> : <Copy size={16} />}
            </button>
          </div>
          {sync.status === 'error' && sync.error && <p className="mt-2 text-xs text-rose-300">{sync.error}</p>}
          <p className="mt-2 text-[11px] text-faint">Enter this code on any phone or browser to see the same entries. Anyone with the code can see and change them, so keep it private.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Press onClick={syncNow} className="liquid flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-semibold">
              <RefreshCw size={14} /> Sync now
            </Press>
            <Press
              onClick={() => {
                if (confirm('Turn off sync on this device? Your entries stay here, and your other devices keep syncing.')) stopSync()
              }}
              className="rounded-2xl bg-white/6 py-3 text-xs"
            >
              Turn off here
            </Press>
          </div>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">Use one code to keep your phone, laptop and any other browser in step. Your entries are locked with the code before they leave this device.</p>
          <div className="grid grid-cols-2 gap-2">
            <Press disabled={working} onClick={create} className="flex items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-xs font-bold text-black">
              {working ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />} Create a code
            </Press>
            <Press onClick={() => setJoin(true)} className="liquid rounded-2xl py-3 text-xs font-semibold">
              I have a code
            </Press>
          </div>
          {sync.status === 'error' && sync.error && <p className="mt-2 text-xs text-rose-300">{sync.error}</p>}
          <p className="mt-2 text-[11px] text-faint">Create the code on the device that has your entries, then enter it everywhere else.</p>
        </>
      )}

      <Sheet open={join} onClose={() => setJoin(false)} title="Enter your sync code">
        <input
          className="field text-center font-mono text-lg tracking-widest uppercase"
          placeholder="XXXX-XXXX-XXXX-XXXX"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void doJoin()}
        />
        {sync.status === 'error' && sync.error && <p className="mt-2 text-xs text-rose-300">{sync.error}</p>}
        <p className="mt-2 text-xs text-muted">Entries already on this device are kept and combined with the synced ones.</p>
        <Press disabled={working} onClick={doJoin} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white font-bold text-black">
          {working && <Loader2 size={16} className="animate-spin" />} Sync this device
        </Press>
      </Sheet>
    </Tile>
  )
}
