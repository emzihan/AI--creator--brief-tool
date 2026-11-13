import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Field, Heading, Page, Panel, SectionTitle } from '../components/ui'
import { briefFormat, type BriefDraft, type DraftItem, type ItemGroup, type ProductInput } from '../features/brief/model'

const groups = [
  { key: 'hooks', title: 'Hooks', label: 'Hook option', hint: 'Three opening options. Edit any hook directly, or regenerate one at a time.' },
  { key: 'talkingPoints', title: 'Talking Points', label: 'Talking point', hint: 'Each point is independently editable. Keep the final video within 15–30 seconds.' },
] as const

function EditableItem({ item, label, onChange, onRegenerate }: { item: DraftItem; label: string; onChange: (text: string) => void; onRegenerate: () => void }) {
  return <div className="grid gap-2.5 border border-line p-[15px]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={item.id} className="text-[13px] font-semibold text-black">{label}</label>
      <Button small onClick={onRegenerate} aria-label={'Regenerate ' + label}>↻ Regenerate</Button>
    </div>
    <textarea id={item.id} value={item.text} onChange={event => onChange(event.target.value)} className="min-h-16 w-full resize-y border border-control p-3 text-sm leading-5" />
  </div>
}

export function ContentEditor({ product, draft, onProductChange, onItemChange, onRegenerate, onReferenceChange, onBack, onPreview }: {
  product: ProductInput; draft: BriefDraft; onProductChange: (product: ProductInput) => void
  onItemChange: (group: ItemGroup, id: string, text: string) => void; onRegenerate: (group: ItemGroup, id: string) => void
  onReferenceChange: (id: string, url: string) => void; onBack: () => void; onPreview: () => void
}) {
  const previewButton = <Button primary onClick={onPreview}>Visual Preview →</Button>
  return <Page className="max-w-[1248px] py-10">
    <Heading eyebrow="Content Editor" title="Make the brief your own" action={previewButton}>{product.name} · {briefFormat}</Heading>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)] xl:grid-cols-[minmax(0,800px)_minmax(0,416px)]">
      <div className="grid min-w-0 gap-7">
        {groups.map(group => <section key={group.key} className="grid gap-3">
          <SectionTitle>{group.title}</SectionTitle>
          <p className="text-sm leading-5 text-muted">{group.hint}</p>
          {draft[group.key].map((item, index) => <EditableItem key={item.id} item={item} label={group.label + ' ' + (index + 1)}
            onChange={text => onItemChange(group.key, item.id, text)} onRegenerate={() => onRegenerate(group.key, item.id)} />)}
        </section>)}
        <section className="grid gap-4 border-t border-line pt-7">
          <SectionTitle>Reference Videos</SectionTitle>
          <p className="text-[13px] leading-[19px] text-muted">Manually seeded example links, not search results or AI-discovered videos. Replace them with real references before sharing.</p>
          <div className="grid gap-3">
            {draft.references.map(reference => <ReferenceCard key={reference.id} reference={reference} onChange={url => onReferenceChange(reference.id, url)} />)}
          </div>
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
