import { shootingTipCards } from '../brief/shootingTips'
import { AbstractBrief } from '../../components/AbstractBrief'
import { Button, Heading, Page, Panel } from '../../components/ui'
import { type ProductInput } from '../brief/model'

export function GenerationLoading({ onBack }: { product: ProductInput; onBack: () => void }) {
  return <Page className="max-w-[800px] py-12">
    <div className="generation-loading">
      <AbstractBrief loading />
      <h1 tabIndex={-1} role="status" className="text-center text-2xl font-semibold focus:outline-none">Creating your brief...</h1>
      <div className="mt-7 text-center"><Button onClick={onBack}>← Back to Input</Button></div>
    </div>
  </Page>
}

export function GenerationFailure({ product, onRetry, onBack, message }: { message: string; product: ProductInput; onRetry: () => void; onBack: () => void }) {
  const fields = [
    ['Brand Name', product.brandName], ['Product Name', product.name], ['Product Description', product.description],
    ['Product Image', product.image?.name ?? 'No image selected'], ['Selling Point Keywords', product.keywords],
    ['Shooting Tips', shootingTipCards(product).map(card => [card.url, card.instruction].filter(Boolean).join('\n')).join('\n\n')],
    ['Hashtags', product.hashtags], ['Price', product.price], ['Color', product.color], ['Size', product.size], ['Colors/Sizes (legacy)', product.variants],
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
