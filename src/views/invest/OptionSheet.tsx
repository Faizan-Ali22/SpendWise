import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import type { Option, Source } from '../../lib/invest-guide'
import { fmtShort } from '../../lib/dates'
import { Sheet } from '../../components/ui'
import { RiskBadge, ShariahBadge } from './badges'

export function SourceList({ sources }: { sources: Source[] }) {
  return (
    <ul className="space-y-1">
      {sources.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 rounded-xl px-1 text-sm text-cyan-200 underline-offset-2 hover:underline">
            <ExternalLink size={14} className="shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">{s.label}</span>
            <span className="shrink-0 text-xs text-faint">read {fmtShort(s.read)}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h3 className="tile-label mb-1.5">{title}</h3>
      <div className="text-sm leading-relaxed text-white/85">{children}</div>
    </section>
  )
}

export function OptionSheet({ option, onClose }: { option: Option | null; onClose: () => void }) {
  return (
    <Sheet open={!!option} onClose={onClose} title={option?.name}>
      {option && (
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <RiskBadge risk={option.risk} />
            <ShariahBadge shariah={option.shariah} />
          </div>
          <Part title="What it is">{option.what}</Part>
          <Part title="Good for">{option.goodFor}</Part>
          <Part title="Watch out">{option.watchOut}</Part>
          <Part title="Minimum">{option.minimum}</Part>
          <Part title="Returns">{option.returns}</Part>
          <Part title="How to start">
            <ol className="list-decimal space-y-1.5 pl-5">
              {option.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Part>
          <Part title="Tax">{option.tax}</Part>
          <Part title="Sources">
            <SourceList sources={option.sources} />
          </Part>
          <p className="mb-2 text-xs text-muted">General information, not personal advice. Rates change, so check the source before you put money in.</p>
        </div>
      )}
    </Sheet>
  )
}
