import type { Option, Risk } from '../../lib/invest-guide'

const RISK: Record<Risk, { label: string; cls: string }> = {
  low: { label: 'Low risk', cls: 'bg-emerald-400/15 text-emerald-200' },
  medium: { label: 'Medium risk', cls: 'bg-amber-400/15 text-amber-200' },
  high: { label: 'High risk', cls: 'bg-rose-400/15 text-rose-200' },
}

export function RiskBadge({ risk }: { risk: Risk }) {
  const r = RISK[risk]
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.cls}`}>{r.label}</span>
}

export function ShariahBadge({ shariah }: { shariah: Option['shariah'] }) {
  if (shariah === 'no') return null
  return <span className="rounded-full bg-cyan-400/15 px-2.5 py-1 text-xs font-semibold text-cyan-100">{shariah === 'yes' ? 'Shariah' : 'Shariah option'}</span>
}
