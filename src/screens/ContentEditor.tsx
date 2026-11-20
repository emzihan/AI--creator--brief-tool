import { EditableUnit } from '../features/brief/EditableUnit'
import { useState } from 'react'
import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Field, Heading, Page, Panel, SectionTitle } from '../components/ui'
import { referenceError } from '../features/brief/validation'
import { briefFormat, creativeReferences, productDetails, type BriefDraft, type ItemGroup, type ProductInput, type SellingPointPair } from '../features/brief/model'

export function ContentEditor({ product, draft, onProductChange, onHookChange, onPairChange, onRegenerate, onReferenceChange, onBack, onPreview, regenerating }: {
  regenerating: string | null; product: ProductInput; draft: BriefDraft; onProductChange: (product: ProductInput) => void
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
    <Heading eyebrow="Content Editor" title="Make the brief your own" action={<div className="flex flex-wrap gap-3"><Button onClick={onBack}>← Back to Input</Button>{previewButton}</div>}>{product.name} · {briefFormat} · Mock generation</Heading>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)] xl:grid-cols-[minmax(0,800px)_minmax(0,416px)]">
      <div className="grid min-w-0 gap-7">
        <section className="grid gap-3">
          <SectionTitle>Hooks</SectionTitle>
          <p className="text-sm text-muted">Edit any opening option or regenerate it individually.</p>
          {draft.hooks.map((item, index) => <EditableUnit key={item.id + item.text} savedText={item.text} label={'Hook option ' + (index + 1)} busy={regenerating === item.id}
            onSave={text => onHookChange(item.id, text)} onRegenerate={() => onRegenerate('hooks', item.id)} />)}
        </section>
        <section className="grid gap-3">
          <SectionTitle>Selling Points &amp; Talking Points</SectionTitle>
          <p className="text-sm text-muted">Give each feature a short title and explain what the creator should say or show.</p>
          {draft.talkingPoints.map((item, index) => <EditableUnit key={item.id + item.sellingPoint + item.talkingPoint}
            label={'Pair ' + (index + 1)} savedTitle={item.sellingPoint} savedText={item.talkingPoint} busy={regenerating === item.id}
            onSave={(talkingPoint, sellingPoint) => onPairChange(item.id, { talkingPoint, sellingPoint })}
            onRegenerate={() => onRegenerate('talkingPoints', item.id)} />)}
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
          {productDetails(product) && <p className="text-[13px] wrap-anywhere">{productDetails(product)}</p>}
          <hr className="border-line" />
          <p className="text-sm font-semibold">Regenerate one item, not the brief</p>
          <p className="text-[13px] leading-5 text-muted">Compare the current wording with a new suggestion. Nothing is replaced until you choose Use New. Other content stays unchanged.</p>
        </Panel>
      </aside>
      <Actions><Button onClick={onBack}>← Back to Input</Button>{previewButton}</Actions>
    </div>
  </Page>
}
