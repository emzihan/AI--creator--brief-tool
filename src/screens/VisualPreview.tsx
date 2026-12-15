import { useState } from 'react'
import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Heading, Page, SectionTitle } from '../components/ui'
import { briefFormat, creativeReferences, productDetails, type BriefDraft, type DraftItem, type ProductInput } from '../features/brief/model'

function BriefList({ title, hint, items }: { title: string; hint: string; items: DraftItem[] }) {
  return <section className="brief-print-list grid gap-4">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="text-[13px] text-muted">{hint}</p>
    <ol className="grid gap-4">
      {items.map((item, index) => <li key={item.id} className="flex items-start gap-4">
        <span aria-hidden="true" className="shrink-0 whitespace-nowrap text-sm text-muted">{String(index + 1).padStart(2, '0')}</span>
        <p className="min-w-0 text-[15px] leading-[23px] whitespace-pre-wrap wrap-anywhere">{item.text}</p>
      </li>)}
    </ol>
  </section>
}

export function VisualPreview({ product, draft, imageUrl, imageUnavailable, onEdit }: { product: ProductInput; draft: BriefDraft; imageUrl?: string; imageUnavailable?: boolean; onEdit: () => void }) {
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  async function downloadBrief() {
    setExportMessage('')
    setExporting(true)
    try {
      const { exportBrief } = await import('../features/pdf/exportBrief')
      await exportBrief(product, draft, imageUrl)
    } catch (error) {
      setExportMessage(error instanceof Error && error.name === 'BriefOverflowError'
        ? error.message : 'The PDF couldn’t be exported. Please try again.')
    } finally {
      setExporting(false)
    }
  }
  const references = creativeReferences(product, draft)
  const hasLinks = references.some(reference => reference.inputIndex !== undefined)
  const editButton = <Button onClick={onEdit}>← Back to Edit</Button>
  const previewActions = <div className="flex flex-wrap gap-3">
    {editButton}
    <Button primary disabled={exporting || Boolean(product.image && !imageUrl && !imageUnavailable)} onClick={downloadBrief}>{exporting ? 'Preparing PDF…' : 'Export PDF'}</Button>
  </div>
  return <Page className="max-w-[1200px] py-10 print:w-full print:max-w-none print:py-0">
    <div className="print:hidden">
      <Heading eyebrow="Visual Preview" title="Your creator brief" action={previewActions}>Read-only preview · Standardized layout · No layout customization</Heading>
    </div>
    {exportMessage && <p role="alert" className="mt-5 border border-control bg-surface p-4 text-sm">{exportMessage}</p>}
    <article className="brief-print ui-panel mt-7 grid gap-7 p-5 md:p-10">
      <div className="brief-print-header flex flex-wrap items-center justify-between gap-2 text-muted">
        <p className="text-xs font-semibold tracking-[1px]">CREATOR BRIEF</p>
        <p className="text-sm">{briefFormat}</p>
      </div>
      <section className="brief-print-product flex flex-col items-start gap-8 pb-8 md:flex-row md:items-center">
        <div className={'brief-print-image grid h-[320px] w-[240px] max-w-full shrink-0 place-items-center bg-subtle' + (imageUrl ? ' has-image' : ' print:hidden')}>
          {imageUrl
            ? <img src={imageUrl} alt={product.name} className="h-full w-full object-contain" />
            : <div className="grid size-full content-center gap-1 border border-dashed border-control px-4 text-center text-muted">
              <span aria-hidden="true" className="mb-1 text-2xl">▧</span>
              <p className="text-sm">Product image not provided</p>
              <p className="text-xs">Image placeholder</p>
            </div>}
        </div>
        <div className="brief-print-product-copy grid min-w-0 gap-3">
          <h2 className="text-[28px] leading-tight font-semibold wrap-anywhere text-black">{product.name}</h2>
          <p className="text-sm leading-[21px] whitespace-pre-wrap wrap-anywhere text-muted">{product.description}</p>
          {productDetails(product) && <p className="text-[13px] wrap-anywhere text-muted">{productDetails(product)}</p>}
        </div>
      </section>
      <div className="brief-print-copy grid items-start gap-6 border-t border-line pt-6 pb-3 md:grid-cols-2">
        <BriefList title="Hook Ideas" hint="Choose one of these opening hooks." items={draft.hooks} />
        <section className="grid gap-4">
          <h2 className="text-xl font-semibold">Selling Points &amp; Talking Points</h2>
          <ol className="grid gap-4">
            {draft.talkingPoints.map((pair, index) => <li key={pair.id} className="flex gap-4">
              <span aria-hidden="true" className="shrink-0 whitespace-nowrap text-sm text-muted">{String(index + 1).padStart(2, '0')}</span>
              <div className="min-w-0">
                <h3 className="font-semibold wrap-anywhere">{pair.sellingPoint}</h3>
                <p className="mt-1 text-sm whitespace-pre-wrap wrap-anywhere">{pair.talkingPoint}</p>
              </div>
            </li>)}
          </ol>
        </section>
      </div>
      <section className="brief-print-references grid gap-4 pb-6">
        <SectionTitle>{hasLinks ? 'Reference Videos' : 'Mock Shooting Suggestions'}</SectionTitle>
        <p className="text-xs leading-[18px] text-muted">{hasLinks ? 'Video links supplied with this brief.' : 'Sample shot ideas for this product.'}</p>
        <div className="brief-print-reference-grid grid gap-4 md:grid-cols-2">
          {references.map(reference => <ReferenceCard key={reference.id} reference={reference} />)}
        </div>
      </section>
      {(product.mustMention || product.hashtags) && <section className="brief-print-brand grid gap-5 pb-3">
        <h2 className="text-lg font-semibold">Brand Requirements</h2>
        <dl className="grid gap-5 text-sm">
          {product.mustMention && <div className="grid gap-2">
            <dt className="font-semibold">Must Mention</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{product.mustMention}</dd>
          </div>}
          {product.hashtags && <div className={'grid gap-2 ' + (product.mustMention ? 'border-t border-line pt-5' : '')}>
            <dt className="font-semibold">Hashtags</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{product.hashtags}</dd>
          </div>}
        </dl>
      </section>}
    </article>
    <div className="mt-7 print:hidden"><Actions>{editButton}<Button primary disabled={exporting || Boolean(product.image && !imageUrl && !imageUnavailable)} onClick={downloadBrief}>{exporting ? 'Preparing PDF…' : 'Export PDF'}</Button></Actions></div>
  </Page>
}
