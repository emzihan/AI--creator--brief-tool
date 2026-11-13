import type { ReactNode } from 'react'

const steps = ['Start', 'Product input', 'Generate', 'Edit content', 'Visual preview'] as const
export type Step = 0 | 1 | 2 | 3 | 4

export function AppShell({ step, children }: { step: Step; children: ReactNode }) {
  return <>
    <a href="#main-content" className="print:hidden sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
    <header className="print:hidden flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-3 md:px-16">
      <p className="text-xl font-semibold">AI Creator Brief Tool</p>
      <p className="text-[13px] text-muted">Creator marketing / Single-product brief</p>
    </header>
    <nav aria-label="Brief progress" className="print:hidden bg-surface px-5 md:px-16">
      <ol className="flex min-h-[76px] flex-wrap items-center gap-x-6 gap-y-3 py-4">
        {steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined} className="flex items-center gap-2.5 text-sm text-muted aria-[current=step]:font-semibold aria-[current=step]:text-ink">
          <span className={'grid size-[26px] place-items-center rounded-full border border-control text-xs font-normal ' + (step === index ? 'border-action bg-action text-white' : 'bg-white')}>{index + 1}</span>
          {label}
          {index < steps.length - 1 && <span aria-hidden="true" className="font-normal text-muted">—</span>}
        </li>)}
      </ol>
    </nav>
    {children}
  </>
}
