import { Button, Heading, Page, Panel } from '../../components/ui'
import { briefFormat, type ProductInput } from '../brief/model'

const stages = [
  ['Understand your product', 'Product details and brand requirements reviewed.', 'Complete', '✓'],
  ['Write hooks and talking points', 'Creating three distinct hooks and concise product talking points.', 'Working', '…'],
  ['Organize your brief', 'Arrange the draft and carry over your must-mention details and hashtags.', 'Up next', '3'],
]

export function GenerationLoading({ product, onBack }: { product: ProductInput; onBack: () => void }) {
  return <Page className="max-w-[840px] py-16">
    <Heading eyebrow="Generating your brief" title="Turning product details into a draft">For {product.name} · {briefFormat}</Heading>
    <Panel className="mt-9 border-control bg-white p-5 sm:p-[31px]">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-semibold text-black">Step 2 of 3 · Drafting content</h2>
        <p role="status" className="text-sm text-muted">In progress</p>
      </div>
      <div role="progressbar" aria-label="Drafting content" aria-valuetext="Step 2 of 3" aria-valuenow={2} aria-valuemin={0} aria-valuemax={3} className="mt-6 grid grid-cols-3 gap-2">
        <div className="h-1.5 bg-action" /><div className="h-1.5 bg-action" /><div className="h-1.5 bg-line" />
      </div>
      <ol className="mt-7 grid gap-7">
        {stages.map(([title, description, status, marker], index) => <li key={title} className={'flex items-start gap-3 p-3 sm:gap-5 sm:p-5 ' + (index === 1 ? 'bg-subtle' : '')}>
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center border border-control">{marker}</span>
          <div className="flex-1">
            <p className="font-medium text-black">{title}</p>
            <p className="mt-1 text-sm text-muted">{description}</p>
          </div>
          <p className="pt-0.5 text-xs text-muted">{status}</p>
        </li>)}
      </ol>
    </Panel>
    <p className="mt-9 text-sm text-muted">You’ll move to the content editor when the draft is ready. Your product inputs are kept if generation fails.</p>
    <div className="mt-9 flex flex-wrap items-center gap-4">
      <Button onClick={onBack}>← Back to Input</Button><p className="text-[13px] text-muted">Return to your saved inputs.</p>
    </div>
  </Page>
}

export function GenerationFailure({ product, onRetry, onBack }: { product: ProductInput; onRetry: () => void; onBack: () => void }) {
  const fields = [
    ['Product Name', product.name], ['Product Description', product.description],
    ['Product Image', product.image?.name ?? 'No image selected'], ['Selling Point Keywords', product.keywords],
    ['Reference Video URLs', product.referenceUrls.filter(url => url.trim()).join('\n')],
    ['Must Mention', product.mustMention], ['Hashtags', product.hashtags], ['Colors/Sizes', product.variants],
  ]
  return <Page className="max-w-[480px] py-10">
    <Panel className="grid gap-6 border-control p-5 sm:p-7">
      <Heading eyebrow="Generating your brief" title="Generation failed" />
      <Panel className="grid gap-3 border-control bg-white p-5">
        <h2 className="text-xl font-semibold text-black">We couldn’t generate your brief</h2>
        <p className="text-sm">Something went wrong while drafting your content. Your product details and brand requirements are still here.</p>
        <div className="flex flex-wrap gap-3"><Button primary onClick={onRetry}>Retry</Button><Button onClick={onBack}>Back to Input</Button></div>
      </Panel>
      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Your supplied inputs</h2>
        <dl className="grid gap-4">
          {fields.map(([label, value]) => <div key={label}>
            <dt className="text-xs font-semibold text-muted">{label}</dt>
            <dd className="mt-1 text-[13px] leading-5 whitespace-pre-wrap wrap-anywhere">{value || '—'}</dd>
          </div>)}
        </dl>
      </section>
      <p className="border-t border-line pt-6 text-xs text-muted">Retry uses these same inputs. Back to Input restores the populated form for editing.</p>
    </Panel>
  </Page>
}
