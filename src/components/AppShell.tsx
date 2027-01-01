import type { ReactNode } from 'react'
import { DevelopmentProvider } from './DevelopmentProvider'

const steps = ['Product Input', 'Edit Content', 'Preview & Export'] as const
export type Step = 0 | 1 | 2 | 3 | 4

export function AppShell({ step, children, onCreateNew, onHome, onLibrary }: { step: Step; children: ReactNode; onCreateNew?: () => void; onHome?: () => void; onLibrary?: () => void }) {
  // Preserve workflow states: generation is a transition, not a numbered step.
  const current = step <= 2 ? 0 : step === 3 ? 1 : 2
  return <>
    <a href="#main-content" onClick={event => {
      event.preventDefault()
      document.querySelector<HTMLElement>('#main-content h1')?.focus()
      document.getElementById('main-content')?.scrollIntoView()
    }} className="skip-link print:hidden">Skip to content</a>
    <header className="app-header print:hidden">
      <div className="header-inner">
        <button type="button" aria-label="Creator Brief home" onClick={onHome} disabled={!onHome} className="app-brand text-left"><svg aria-hidden="true" viewBox="0 0 36 40" className="brand-mark">
          <rect x="2" y="7" width="24" height="30" rx="4" fill="#25F4EE" />
          <rect x="10" y="1" width="24" height="30" rx="4" fill="#FE2C55" />
          <rect x="6" y="4" width="24" height="30" rx="4" fill="#161823" />
          <path d="M12 13h12M12 19h12M12 25h7" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>Creator Brief</button>
        <div className="flex flex-wrap items-center gap-2">
        {import.meta.env.DEV && <DevelopmentProvider />}
        {onLibrary && <button type="button" className="ui-button ui-button-tertiary" onClick={onLibrary}>My Briefs</button>}
        {onCreateNew ? <button type="button" className="ui-button ui-button-secondary" onClick={onCreateNew}>Create New Brief</button>
          : <span className="header-caption">Made for creator marketing</span>}
        </div>
      </div>
    </header>
    {step !== 0 && <nav aria-label="Brief progress" className="progress-nav print:hidden">
      <ol className="progress-list">
        {steps.map((label, index) => <li key={label} aria-current={current === index ? 'step' : undefined}
          className={'progress-step ' + (index < current ? 'is-complete' : index === current ? 'is-current' : '')}>
          <span className="step-marker" aria-hidden="true">{index < current ? '✓' : index + 1}</span>
          <span>{label}</span>
          {index < current && <span className="sr-only">Completed</span>}
        </li>)}
      </ol>
    </nav>}
    {children}
  </>
}
