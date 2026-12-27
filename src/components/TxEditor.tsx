import { AnimatePresence, m as motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarClock, Delete, Plus, Trash2 } from 'lucide-react'
import { useActions, useData } from '../lib/store'
import type { Transaction, TxType } from '../lib/types'
import { nowTime, today } from '../lib/dates'
import { money, uid } from '../lib/format'
import { balances, noteMemory } from '../lib/calc'
import { activePeriod, bufferOf, DEFAULT_BUFFER } from '../lib/period'
import type { Prefill } from '../lib/ui-context'
import { Press, Segmented, Sheet, springy } from './ui'
import { NewCategorySheet } from './NewCategorySheet'

type Editable = Exclude<TxType, 'adjustment'>

export function TxEditor({ open, onClose, initial, defaultType = 'expense', initialDate, prefill }: { open: boolean; onClose: () => void; initial?: Transaction | null; defaultType?: Editable; initialDate?: string; prefill?: Prefill }) {
  const data = useData()
  const { saveTx, deleteTx, toast } = useActions()
  const isAdj = initial?.type === 'adjustment'
  const [type, setType] = useState<TxType>(defaultType)
  const [amt, setAmt] = useState('')
  const [cat, setCat] = useState<string | undefined>()
  const [parent, setParent] = useState<string | undefined>()
  const [acc, setAcc] = useState('')
  const [toAcc, setToAcc] = useState('')
  const [date, setDate] = useState(today())
  const [time, setTime] = useState(nowTime())
  const [note, setNote] = useState('')
  const [shake, setShake] = useState(0)
  const [showWhen, setShowWhen] = useState(false)
  const [newCat, setNewCat] = useState(false) // the Add category sheet on top of this one
  const [typing, setTyping] = useState(false) // note field focused: keypad steps aside for the phone keyboard
  // "Minimum emergency" warning: shown once, then a second press saves anyway
  const [lowWarn, setLowWarn] = useState<{ after: number; min: number } | null>(null)
  useEffect(() => setLowWarn(null), [amt, type, acc, toAcc, open])
  // Why Add didn't save, shown right above the button until something changes
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => setErr(null), [amt, type, cat, acc, toAcc, open])
  const whenLabel = useMemo(() => {
    const [h, m] = time.split(':').map(Number)
    const t = `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
    if (date === today()) return t
    const d = new Date(date + 'T00:00')
    const sameYear = date.slice(0, 4) === today().slice(0, 4)
    return `${d.toLocaleDateString('en-US', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })}, ${t}`
  }, [date, time])

  const accounts = data.accounts.filter((a) => !a.archived)
  const cats = data.categories
  const idx = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats])

  useEffect(() => {
    if (!open) return
    const t = initial
    // a planned expense you paid before: start from the category and account you used last time
    const past = !t && prefill ? memory.find((m) => m.tx.type === 'expense' && m.tx.note.trim().toLowerCase() === prefill.note.trim().toLowerCase())?.tx : undefined
    const catId = t?.categoryId ?? (past?.categoryId && idx.has(past.categoryId) ? past.categoryId : undefined)
    setType(t?.type ?? defaultType)
    setAmt(t ? String(t.amount) : prefill ? String(prefill.amount) : '')
    setCat(catId)
    setParent(catId ? (idx.get(catId)?.parentId ?? catId) : undefined)
    setAcc(t?.accountId ?? accounts.find((a) => a.id === past?.accountId)?.id ?? accounts.find((a) => a.spendable)?.id ?? accounts[0]?.id ?? '')
    setToAcc(t?.toAccountId ?? accounts.find((a) => !a.spendable)?.id ?? '')
    setDate(t?.date ?? initialDate ?? today())
    setTime(t?.time ?? nowTime())
    setShowWhen(false)
    setTyping(false)
    setNewCat(false)
    setNote(t?.note ?? prefill?.note ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, initialDate, prefill])

  const kind = type === 'income' ? 'income' : 'expense'
  // How often each category was used, and the sub-category picked last under each parent
  const usage = useMemo(() => {
    const count = new Map<string, number>()
    const lastKid = new Map<string, string>()
    const recent = [...data.transactions].filter((x) => x.categoryId).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    for (const x of recent) {
      const c = idx.get(x.categoryId!)
      if (!c) continue
      const top = c.parentId ?? c.id
      count.set(top, (count.get(top) ?? 0) + 1)
      if (c.parentId) lastKid.set(c.parentId, c.id)
    }
    return { count, lastKid }
  }, [data.transactions, idx])
  // most used first; categories you haven't used keep their usual order
  const parents = cats
    .filter((c) => c.kind === kind && !c.parentId)
    .map((c, i) => ({ c, i, n: usage.count.get(c.id) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.c)
  const kids = parent ? cats.filter((c) => c.parentId === parent) : []

  const memory = useMemo(() => noteMemory(data.transactions), [data.transactions])
  const suggestions = useMemo(() => {
    const q = note.trim().toLowerCase()
    const pool = memory.filter((m) => m.tx.type === type)
    if (!q) return pool.slice(0, 6)
    return pool.filter((m) => m.tx.note.toLowerCase().includes(q) && m.tx.note.toLowerCase() !== q).slice(0, 5)
  }, [memory, note, type])

  const pickSuggestion = (t: Transaction) => {
    setNote(t.note)
    if (t.categoryId) {
      setCat(t.categoryId)
      setParent(idx.get(t.categoryId)?.parentId ?? t.categoryId)
    }
    setAcc(t.accountId)
    if (!amt) setAmt(String(t.amount))
  }

  const key = (k: string) => {
    setAmt((a) => {
      if (k === 'back') return a.slice(0, -1)
      if (k === '-') return a.startsWith('-') ? a.slice(1) : `-${a}`
      if (k === '.') return a.includes('.') ? a : (a || '0') + '.'
      if (a.replace('-', '').length >= 9) return a
      if (a === '0') return k
      return a + k
    })
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return
      if (/^[0-9]$/.test(e.key)) key(e.key)
      else if (e.key === '.') key('.')
      else if (e.key === 'Backspace') key('back')
      else if (e.key === 'Enter') save()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const value = Number(amt)
  const fail = (msg: string) => {
    setShake((s) => s + 1)
    setErr(msg)
  }

  function save() {
    if (!Number.isFinite(value) || value === 0 || (!isAdj && value < 0)) return fail('Enter an amount')
    if (type !== 'transfer' && !isAdj && !cat) {
      const p = parent ? idx.get(parent) : undefined
      return fail(p ? `Pick one under ${p.name}` : 'Pick a category')
    }
    if (type === 'transfer' && (!toAcc || toAcc === acc)) return fail('Pick two different accounts')
    const t: Transaction = {
      id: initial?.id ?? uid(),
      type,
      amount: Math.round(value * 100) / 100,
      date,
      time,
      note: note.trim(),
      accountId: acc,
      categoryId: type === 'transfer' || isAdj ? undefined : cat,
      toAccountId: type === 'transfer' ? toAcc : undefined,
      recurringId: initial?.recurringId,
      planned: type === 'expense' && (initial ? initial.planned : !!prefill) ? true : undefined,
      createdAt: initial?.createdAt ?? Date.now(),
    }
    if (!lowWarn) {
      const period = activePeriod(data)
      const min = period ? bufferOf(period) : DEFAULT_BUFFER
      const before = balances(data).total
      const after = balances({ ...data, transactions: [...data.transactions.filter((x) => x.id !== t.id), t] }).total
      if (min > 0 && after < min && after < before) {
        setLowWarn({ after, min })
        setShake((s) => s + 1)
        return
      }
    }
    saveTx(t)
    if (t.planned && !initial) prefill?.onSaved()
    toast(initial ? 'Saved' : `${type === 'income' ? 'Income' : type === 'transfer' ? 'Transfer' : 'Expense'} added: ${money(t.amount)}`)
    onClose()
  }

  const tone = type === 'income' ? '#34d399' : type === 'transfer' ? '#22d3ee' : '#effaff'

  return (
    <Sheet open={open} onClose={onClose} title={isAdj ? 'Balance adjustment' : initial ? 'Edit entry' : 'New entry'}
      footer={
      <>
      {/* tactile keypad: kept in the footer so the 0 row and Add never scroll off. Hidden while the note is being typed */}
      {!typing && (
        <div className="mb-2 grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', isAdj ? '-' : '.', '0', 'back'].map((k) => (
            <Press key={k} onClick={() => key(k)} className="liquid ed-key rounded-2xl text-xl font-semibold" aria-label={k === 'back' ? 'Backspace' : k}>
              {k === 'back' ? <Delete className="mx-auto" size={22} /> : k === '-' ? '±' : k}
            </Press>
          ))}
        </div>
      )}
      {err && !lowWarn && (
        <div role="alert" className="mb-2 rounded-2xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-[13px] leading-snug text-rose-100">
          {err}
        </div>
      )}
      {lowWarn && (
        <div role="alert" className="mb-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[13px] leading-snug text-amber-100">
          This leaves you with {money(lowWarn.after)}, under your minimum emergency of {money(lowWarn.min)}. Press again if you still want to add it.
        </div>
      )}
      <div className="flex gap-2">
        {initial && (
          <Press
            onClick={() => {
              deleteTx(initial.id)
              onClose()
            }}
            className="ed-btn grid w-14 shrink-0 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"
            aria-label="Delete"
          >
            <Trash2 size={20} />
          </Press>
        )}
        <Press
          onClick={save}
          className="ed-btn flex-1 rounded-2xl text-lg font-bold text-black"
          style={{ background: 'linear-gradient(135deg,#7dd3fc,#67e8f9)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.7), 0 14px 30px -12px rgba(103,232,249,.7)' }}
        >
          {lowWarn ? (initial ? 'Save anyway' : 'Add anyway') : initial ? 'Save' : 'Add'}
        </Press>
      </div>
      </>
      }
    >
      {!isAdj && (
        <Segmented
          id="txtype"
          value={type as Editable}
          onChange={(v) => {
            setType(v)
            setCat(undefined)
            setParent(undefined)
          }}
          options={[
            { value: 'expense', label: 'Expense', tone: 'linear-gradient(135deg,rgba(251,113,133,.6),rgba(59,130,246,.4))' },
            { value: 'income', label: 'Income', tone: 'linear-gradient(135deg,rgba(52,211,153,.6),rgba(34,211,238,.35))' },
            { value: 'transfer', label: 'Transfer', tone: 'linear-gradient(135deg,rgba(34,211,238,.6),rgba(59,130,246,.35))' },
          ]}
        />
      )}

      <motion.div key={shake} animate={shake ? { x: [0, -12, 10, -6, 4, 0] } : {}} transition={{ duration: 0.4 }} className="ed-amt text-center">
        <div className={isAdj ? 'text-xs text-muted' : 'sr-only'}>{isAdj ? 'Amount (use − to lower the balance)' : 'Amount'}</div>
        <div className="figure ed-amt-num" style={{ color: tone }}>
          <span className="mr-1 text-2xl text-white/40">Rs</span>
          {amt ? Number(amt).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (amt.endsWith('.') ? '.' : '') : <span className="text-white/25">0</span>}
        </div>
      </motion.div>

      {/* categories */}
      {type !== 'transfer' && !isAdj && (
        <div className="ed-gap">
          <div className="grid grid-cols-4 gap-2">
            {parents.map((c) => {
              const on = parent === c.id
              return (
                <Press
                  key={c.id}
                  onClick={() => {
                    setParent(c.id)
                    const children = cats.filter((k) => k.parentId === c.id)
                    // keep the current pick if it belongs here, else take the one you used last under this parent
                    const last = usage.lastKid.get(c.id)
                    setCat(children.length ? (children.some((k) => k.id === cat) ? cat : children.some((k) => k.id === last) ? last : undefined) : c.id)
                  }}
                  className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-xs ${on ? 'liquid text-white' : 'bg-white/5 text-white/70'}`}
                  style={on ? { boxShadow: `0 0 0 1px ${c.color}, 0 8px 24px -10px ${c.color}` } : undefined}
                  aria-label={c.name}
                  aria-pressed={on}
                  title={c.name}
                >
                  <span className="text-base leading-none">{c.icon}</span>
                  <span className="w-full truncate text-center">{c.name.split(' ')[0]}</span>
                </Press>
              )
            })}
            {/* always last, after every category, so none is pushed out */}
            <Press
              onClick={() => setNewCat(true)}
              className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-white/20 px-1 py-1 text-xs text-white/70"
              aria-label="Add a category"
            >
              <Plus size={16} className="text-cyan-300" />
              <span>New</span>
            </Press>
          </div>
          <AnimatePresence initial={false}>
            {kids.length > 0 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={springy} className="overflow-hidden">
                <div className="flex flex-wrap gap-2 pt-2">
                  {kids.map((c) => (
                    <Press
                      key={c.id}
                      onClick={() => setCat(c.id)}
                      className={`min-h-11 rounded-xl px-3.5 text-sm ${cat === c.id ? 'bg-white/90 font-semibold text-black' : 'bg-white/5 text-white/70'}`}
                    >
                      {c.icon} {c.name}
                    </Press>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* accounts */}
      <div className="ed-gap flex items-center gap-2">
        <select className="field min-w-0 flex-1" value={acc} onChange={(e) => setAcc(e.target.value)} aria-label="Account">
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {type === 'transfer' && (
          <>
            <ArrowRight className="shrink-0 text-white/50" size={18} />
            <select className="field" value={toAcc} onChange={(e) => setToAcc(e.target.value)} aria-label="To account">
              <option value="">To…</option>
              {accounts
                .filter((a) => a.id !== acc)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </>
        )}
        {!showWhen && type !== 'transfer' && (
          <Press onClick={() => setShowWhen(true)} className="field flex !w-auto shrink-0 items-center gap-1.5 !px-3 text-sm text-white/80" aria-label="Change date and time">
            <CalendarClock size={16} className="text-cyan-300" />
            {whenLabel}
          </Press>
        )}
      </div>

      <input
        className="field ed-gap-s"
        placeholder="Note (e.g. Metro to office)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onFocus={() => setTyping(true)}
        onBlur={() => setTyping(false)}
      />
      {!isAdj && suggestions.length > 0 && (
        <div className="no-scrollbar ed-gap-s flex gap-2 overflow-x-auto">
          {suggestions.map((s) => (
            <Press key={s.tx.id} onClick={() => pickSuggestion(s.tx)} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-white/10 bg-white/5 px-4 text-xs text-white/80">
              {s.tx.note} · {money(s.tx.amount)}
            </Press>
          ))}
        </div>
      )}

      {(showWhen || type === 'transfer') && (
        <div className="ed-gap grid grid-cols-2 gap-2">
          <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value || today())} aria-label="Date" />
          <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
        </div>
      )}

      {newCat && (type === 'expense' || type === 'income') && (
        <NewCategorySheet
          kind={type}
          onClose={() => setNewCat(false)}
          onCreated={(c) => {
            setParent(c.parentId ?? c.id)
            setCat(c.id)
            setNewCat(false)
            toast(`${c.name} added`)
          }}
        />
      )}
    </Sheet>
  )
}
