import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Heading, Page, SectionTitle } from '../components/ui'
import { briefFormat, type BriefDraft, type DraftItem, type ProductInput } from '../features/brief/model'

function BriefList({ title, hint, items }: { title: string; hint: string; items: DraftItem[] }) {
  return <section className="grid gap-4">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="text-[13px] text-muted">{hint}</p>
    <ol className="grid gap-4">
      {items.map((item, index) => <li key={item.id} className="flex items-start gap-4">
        <span aria-hidden="true" className="text-sm text-muted">{String(index + 1).padStart(2, '0')}</span>
        <p className="min-w-0 text-[15px] leading-[23px] whitespace-pre-wrap wrap-anywhere">{item.text}</p>
      </li>)}
    </ol>
  </section>
}

export function VisualPreview({ product, draft, imageUrl, onEdit }: { product: ProductInput; draft: BriefDraft; imageUrl?: string; onEdit: () => void }) {
  const editButton = <Button onClick={onEdit}>← Back to Edit</Button>
  const previewActions = <div className="flex flex-wrap gap-3">
    {editButton}
    <Button primary onClick={() => window.print()}>Export PDF</Button>
  </div>
  return <Page className="max-w-[1200px] py-10 print:w-full print:max-w-none print:py-0">
    <div className="print:hidden">
      <Heading eyebrow="Visual Preview" title="Your creator brief" action={previewActions}>Read-only preview · Standardized layout · No layout customization</Heading>
    </div>
    <article className="mt-7 grid gap-7 md:p-10 print:mt-0 print:block print:p-0 print:[&>section]:mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-muted print:mb-5">
        <p className="text-xs font-semibold tracking-[1px]">CREATOR BRIEF</p>
        <p className="text-sm">{briefFormat}</p>
      </div>
      <section className="flex flex-col items-start gap-8 pb-8 md:flex-row md:items-center print:break-inside-avoid print:flex-row print:items-center">
        <div className="grid h-[320px] w-[240px] max-w-full print:h-[160px] print:w-[120px] shrink-0 place-items-center bg-subtle">
          {imageUrl
            ? <img src={imageUrl} alt={product.name} className="h-full w-full object-contain" />
            : <div className="grid size-full content-center gap-1 border border-dashed border-control px-4 text-center text-muted">
              <span aria-hidden="true" className="mb-1 text-2xl">▧</span>
              <p className="text-sm">Product image not provided</p>
              <p className="text-xs">Image placeholder</p>
            </div>}
        </div>
        <div className="grid min-w-0 gap-3">
          <h2 className="text-[28px] leading-tight font-semibold wrap-anywhere text-black">{product.name}</h2>
          <p className="text-sm leading-[21px] whitespace-pre-wrap wrap-anywhere text-muted">{product.description}</p>
          {product.variants && <p className="text-[13px] wrap-anywhere text-muted">Colors/Sizes: {product.variants}</p>}
        </div>
      </section>
      <div className="grid items-start gap-6 border-t border-line pt-6 pb-3 md:grid-cols-2 print:mb-6 print:grid-cols-2">
        <BriefList title="Hook Ideas" hint="Choose one of these opening hooks." items={draft.hooks} />
        <BriefList title="Talking Points" hint="Key product benefits to communicate." items={draft.talkingPoints} />
      </div>
      <section className="grid gap-4 pb-6">
        <SectionTitle>Reference Videos</SectionTitle>
        <p className="text-xs leading-[18px] text-muted">Manually seeded example links · For structure only, not actual TikTok search results. Replace with real references before use.</p>
        <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
          {draft.references.map(reference => <ReferenceCard key={reference.id} reference={reference} />)}
        </div>
      </section>
      {(product.mustMention || product.hashtags) && <section className="grid gap-5 pb-3">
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
    <div className="mt-7 print:hidden"><Actions><p className="text-[13px] text-muted">Need to change the wording? Return to the editor. This layout is fixed.</p>{previewActions}</Actions></div>
  </Page>
}
