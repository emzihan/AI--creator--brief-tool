import { useState } from 'react'
import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Field, Heading, Page, Panel, SectionTitle } from '../components/ui'
import { referenceError } from '../features/brief/validation'
import { briefFormat, creativeReferences, type BriefDraft, type DraftItem, type ItemGroup, type ProductInput, type SellingPointPair } from '../features/brief/model'

function EditableItem({ item, label, onChange, onRegenerate }: { item: DraftItem; label: string; onChange: (text: string) => void; onRegenerate: () => void }) {
  return <div className="grid gap-2.5 border border-line p-[15px]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={item.id} className="text-[13px] font-semibold text-black">{label}</label>
      <Button small onClick={onRegenerate} aria-label={'Regenerate ' + label}>↻ Regenerate</Button>
    </div>
    <textarea id={item.id} value={item.text} onChange={event => onChange(event.target.value)} className="min-h-16 w-full resize-y border border-control p-3 text-sm leading-5" />
  </div>
}

export function ContentEditor({ product, draft, onProductChange, onHookChange, onPairChange, onRegenerate, onReferenceChange, onBack, onPreview }: {
  product: ProductInput; draft: BriefDraft; onProductChange: (product: ProductInput) => void
  onHookChange: (id: string, text: string) => void
  onPairChange: (id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) => void; onRegenerate: (group: ItemGroup, id: string) => void
  onReferenceChange: (index: number, url: string) => void; onBack: () => void; onPreview: () => void
}) {
  const references = creativeReferences(product, draft)
  const hasLinks = references.some(reference => reference.inputIndex !== undefined)
  const [editingLinks, setEditingLinks] = useState(() => product.referenceUrls.some(url => Boolean(referenceError(url))))
  function preview() {
    const invalid = references.find(reference => reference.url && referenceError(reference.url))
    if (invalid) {
      setEditingLinks(true)
      document.getElementById('reference-' + invalid.id)?.focus()
    } else onPreview()
  }
  const previewButton = <Button primary onClick={preview}>Visual Preview →</Button>
  return <Page className="max-w-[1248px] py-10">
    <Heading eyebrow="Content Editor" title="Make the brief your own" action={previewButton}>{product.name} · {briefFormat}</Heading>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)] xl:grid-cols-[minmax(0,800px)_minmax(0,416px)]">
      <div className="grid min-w-0 gap-7">
        <section className="grid gap-3">
          <SectionTitle>Hooks</SectionTitle>
          <p className="text-sm text-muted">Edit any opening option or regenerate it individually.</p>
          {draft.hooks.map((item, index) => <EditableItem key={item.id} item={item} label={'Hook option ' + (index + 1)}
            onChange={text => onHookChange(item.id, text)} onRegenerate={() => onRegenerate('hooks', item.id)} />)}
        </section>
        <section className="grid gap-3">
          <SectionTitle>Selling Points &amp; Talking Points</SectionTitle>
          <p className="text-sm text-muted">Give each feature a short title and explain what the creator should say or show.</p>
          {draft.talkingPoints.map((item, index) => <div key={item.id} className="grid gap-3 border border-line p-[15px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{item.sellingPoint || 'Selling Point ' + (index + 1)}</h3>
              <Button small aria-label={'Regenerate pair ' + (index + 1)} onClick={() => onRegenerate('talkingPoints', item.id)}>↻ Regenerate</Button>
            </div>
            <Field label={'Selling Point ' + (index + 1)} value={item.sellingPoint} onChange={sellingPoint => onPairChange(item.id, { sellingPoint })} />
            <Field label={'Talking Point ' + (index + 1)} multiline value={item.talkingPoint} onChange={talkingPoint => onPairChange(item.id, { talkingPoint })} />
          </div>)}
        </section>
        <section className="grid gap-4 border-t border-line pt-7">
          <SectionTitle>{hasLinks ? 'Reference Videos' : 'Mock Shooting Suggestions'}</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {references.map(reference => <ReferenceCard key={reference.id} reference={reference} />)}
          </div>
          <div><Button small onClick={() => { if (!editingLinks || !product.referenceUrls.some(url => referenceError(url))) setEditingLinks(!editingLinks) }} aria-expanded={editingLinks}>
            {editingLinks ? 'Done Editing' : 'Edit Reference URLs'}
          </Button></div>
          {editingLinks && <div className="grid gap-3">
            {product.referenceUrls.map((url, index) => <Field key={index} label={'Reference Video URL ' + String(index + 1).padStart(2, '0')}
              id={'reference-video-' + index} type="url" value={url} onChange={value => onReferenceChange(index, value)} error={referenceError(url)} />)}
          </div>}
        </section>
      </div>
      <aside className="min-w-0 lg:row-start-1 lg:col-start-2">
        <Panel className="grid gap-6 p-[23px]">
          <h2 className="text-lg font-semibold text-black">Product &amp; requirements</h2>
          <p className="text-sm font-semibold wrap-anywhere">{product.name}</p>
          <p className="text-[13px] leading-5 wrap-anywhere text-muted">{product.description}</p>
          <hr className="border-line" />
          <Field label="Must Mention" multiline value={product.mustMention} onChange={mustMention => onProductChange({ ...product, mustMention })} />
          <Field label="Hashtags" multiline value={product.hashtags} onChange={hashtags => onProductChange({ ...product, hashtags })} />
          {product.variants && <p className="text-[13px] wrap-anywhere">Colors/Sizes: {product.variants}</p>}
          <hr className="border-line" />
          <p className="text-sm font-semibold">Regenerate one item, not the brief</p>
          <p className="text-[13px] leading-5 text-muted">Compare the current wording with a new suggestion. Nothing is replaced until you choose Use New. Other content stays unchanged.</p>
        </Panel>
      </aside>
      <Actions><Button onClick={onBack}>← Back to Input</Button>{previewButton}</Actions>
    </div>
  </Page>
}
