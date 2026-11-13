import { Button, Heading, Page, Panel } from '../../components/ui'
import type { ItemGroup } from './model'

export function ItemComparison({ group, index, current, suggestion, onKeep, onUse }: {
  group: ItemGroup; index: number; current: { title?: string; text: string }; suggestion: { title?: string; text: string }; onKeep: () => void; onUse: () => void
}) {
  const label = (group === 'hooks' ? 'Hook option ' : 'Selling point pair ') + (index + 1)
  return <Page className="max-w-[500px] py-16">
    <Heading compact eyebrow="Content Editor" title={group === 'hooks' ? 'Compare Hook Suggestions' : 'Compare Selling Point Suggestions'}>
      Compare {label} and choose which version to keep.
    </Heading>
    <div className="mt-6 grid gap-5">
      <Panel className="grid gap-3 border-control bg-white p-[15px]">
        <h2 className="text-sm font-semibold text-black">Current Version</h2>
        {current.title && <p className="font-semibold wrap-anywhere">{current.title}</p>}
        <p className="text-sm whitespace-pre-wrap wrap-anywhere">{current.text}</p>
        <div><Button small onClick={onKeep}>Keep Current</Button></div>
      </Panel>
      <Panel className="grid gap-3 border-control bg-white p-[15px]">
        <h2 className="text-sm font-semibold text-black">New Suggestion</h2>
        {suggestion.title && <p className="font-semibold wrap-anywhere">{suggestion.title}</p>}
        <p className="text-sm whitespace-pre-wrap wrap-anywhere">{suggestion.text}</p>
        <div><Button primary small onClick={onUse}>Use New</Button></div>
      </Panel>
    </div>
    <p className="mt-5 border-t border-line pt-5 text-sm leading-[21px] text-muted">Keep Current closes this comparison without changes. Use New replaces only {label} and returns to the editor.</p>
  </Page>
}
