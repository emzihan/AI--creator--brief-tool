import { Button, Page, Panel, SectionTitle } from '../components/ui'
import { briefFormat } from '../features/brief/model'

const overview = [
  ['Add your product', 'Share the essentials, key selling points, and any brand requirements.'],
  ['Review the AI draft', 'Edit three hooks and individual talking points. Regenerate only what needs work.'],
  ['Preview your brief', 'Read the final content in a standardized layout, then return to edit if needed.'],
]

export function Landing({ onStart }: { onStart: () => void }) {
  return <Page className="max-w-[1120px] pt-12 pb-16 lg:min-h-[924px] lg:pt-[92px]">
    <section className="border-b border-line pb-12">
      <p className="text-[13px] font-semibold tracking-[1px] text-muted">FROM PRODUCT DETAILS TO CREATOR DIRECTION</p>
      <h1 tabIndex={-1} className="mt-5 text-[36px] leading-[1.2] font-semibold focus:outline-none lg:text-[44px]">Build a clear brief for your next TikTok.</h1>
      <p className="mt-5 max-w-[840px] text-lg leading-7 text-muted">Turn one product into hook options and talking points. Review the AI draft, make it yours, and see it in a consistent brief layout.</p>
      <div className="mt-[22px] flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button primary onClick={onStart}>Create New Brief →</Button>
        <span className="text-sm text-muted">{briefFormat} · Fixed format</span>
      </div>
    </section>
    <section className="mt-12">
      <SectionTitle>A simple path to a usable brief</SectionTitle>
      <div className="mt-6 grid gap-8 md:grid-cols-3">
        {overview.map(([title, description], index) => <Panel key={title} className="p-[23px]">
          <p className="text-[13px] text-muted">0{index + 1}</p>
          <h3 className="mt-2.5 text-lg font-semibold text-black">{title}</h3>
          <p className="mt-3 text-[15px] leading-6 text-muted">{description}</p>
        </Panel>)}
      </div>
    </section>
    <aside className="mt-12 flex flex-wrap gap-x-8 gap-y-2 bg-subtle px-6 py-[22px] text-sm">
      <strong className="font-semibold text-black">Before you start</strong>
      <p className="text-muted">Have a product name and description ready. Images and brand requirements are optional.</p>
    </aside>
  </Page>
}
