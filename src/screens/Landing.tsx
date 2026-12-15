import { AbstractBrief } from '../components/AbstractBrief'
import { Button, Page, Panel, SectionTitle } from '../components/ui'

const overview = [
  ['Add your product', 'Share the essentials, key selling points, and brand guidelines.'],
  ['Make it your own', 'Review three hooks and talking point pairs. Edit or regenerate one item at a time.'],
  ['Ready for your creator', 'Preview your saved content and export a polished creator brief.'],
]

export function Landing({ onStart, onContinue, onNew, summary }: {
  onStart: () => void; onContinue: () => void; onNew: () => void; summary?: { name: string; stage: string }
}) {
  return <Page className="max-w-[1200px] pb-16">
    <section className="landing-hero">
      <div>
        <p className="text-xs font-semibold tracking-[1.5px] text-teal uppercase">A clear direction. A better starting point.</p>
        <h1 tabIndex={-1} className="mt-5 text-[40px] leading-[1.12] font-semibold tracking-[-1.5px] focus:outline-none lg:text-[54px]">Build a clear brief for your next TikTok.</h1>
        <p className="mt-6 max-w-[500px] text-base leading-7 text-muted">Turn your product’s selling points into creator-ready hooks and talking points. Refine the draft, then share a polished brief.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button primary onClick={summary ? onContinue : onStart}>{summary ? 'Continue Draft' : 'Create a Brief'} <span aria-hidden="true">→</span></Button>
          {summary && <Button onClick={onNew}>Create New Brief</Button>}
        </div>
        {summary ? <div className="saved-draft-summary mt-5">
          <span className="size-2 shrink-0 rounded-full bg-teal" aria-hidden="true" />
          <p className="min-w-0 text-[13px] text-muted"><strong className="font-medium text-ink wrap-anywhere">{summary.name || 'Untitled brief'}</strong><span className="block">Saved on this device · {summary.stage}</span></p>
        </div> : <p className="mt-4 text-[13px] text-muted">TikTok · 15–30 seconds · One product, one clear brief</p>}
      </div>
      <AbstractBrief />
    </section>
    <section className="border-t border-line pt-10">
      <SectionTitle>From product to creator in three steps</SectionTitle>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {overview.map(([title, description], index) => <Panel key={title} className="p-6">
          <span className={'inline-grid size-8 place-items-center rounded-lg text-sm font-semibold ' + (index === 1 ? 'bg-soft-pink text-danger' : 'bg-soft-cyan text-teal')}>0{index + 1}</span>
          <h3 className="mt-4 text-base font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
        </Panel>)}
      </div>
    </section>
  </Page>
}
