import { Button, Heading, Page, Panel } from '../../components/ui'
import { briefFormat, type ProductInput } from '../brief/model'

export function GenerationLoading({ product, onBack }: { product: ProductInput; onBack: () => void }) {
  return <Page className="max-w-[840px] py-16">
    <Heading eyebrow="Generating your brief" title="Turning product details into a draft">For {product.name} · {briefFormat}</Heading>
    <Panel className="mt-9 border-control bg-white p-5 sm:p-[31px]">
      <h2 className="font-semibold text-black">Creating your mock draft</h2>
      <p role="status" className="mt-4 text-sm text-muted">Waiting for the mock service to return three hooks and three selling point pairs.</p>
    </Panel>
    <p className="mt-9 text-sm text-muted">You’ll move to the content editor when the draft is ready. Your product inputs are kept if generation fails.</p>
    <div className="mt-9 flex flex-wrap items-center gap-4">
      <Button onClick={onBack}>← Back to Input</Button><p className="text-[13px] text-muted">Return to your saved inputs.</p>
    </div>
  </Page>
}

export function GenerationFailure({ product, onRetry, onBack, message }: { message: string; product: ProductInput; onRetry: () => void; onBack: () => void }) {
  const fields = [
    ['Product Name', product.name], ['Product Description', product.description],
    ['Product Image', product.image?.name ?? 'No image selected'], ['Selling Point Keywords', product.keywords],
    ['Reference Video URLs', product.referenceUrls.filter(url => url.trim()).join('\n')],
    ['Must Mention', product.mustMention], ['Hashtags', product.hashtags], ['Price', product.price], ['Color', product.color], ['Size', product.size], ['Colors/Sizes (legacy)', product.variants],
  ]
  return <Page className="max-w-[480px] py-10">
    <Panel className="grid gap-6 border-control p-5 sm:p-7">
      <Heading eyebrow="Generating your brief" title="Generation failed" />
      <Panel className="grid gap-3 border-control bg-white p-5">
        <h2 className="text-xl font-semibold text-black">We couldn’t generate your brief</h2>
        <p className="text-sm">{message || 'The mock service could not complete the request. Please retry.'} Your product details and brand requirements are still here.</p>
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
