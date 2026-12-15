import { EditableUnit } from '../features/brief/EditableUnit'
import { useState } from 'react'
import { ReferenceCard } from '../components/ReferenceCard'
import { Actions, Button, Field, Heading, Page, SectionTitle } from '../components/ui'
import { referenceError } from '../features/brief/validation'
import { creativeReferences, type BriefDraft, type ItemGroup, type ProductInput, type SellingPointPair } from '../features/brief/model'

export function ContentEditor({ product, draft, onProductChange, onHookChange, onPairChange, onRegenerate, onBack, onPreview, regenerating, regenerationError, errorItemId, imageUrl, persistenceError }: {
  regenerating: string | null; regenerationError: string; errorItemId: string | null; imageUrl?: string; persistenceError?: boolean
  product: ProductInput; draft: BriefDraft; onProductChange: (product: ProductInput) => void
  onHookChange: (id: string, text: string) => void
  onPairChange: (id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) => void; onRegenerate: (group: ItemGroup, id: string) => void
  onBack: () => void; onPreview: () => void
}) {
  const validLinks = creativeReferences(product, draft).filter(reference => reference.url && !referenceError(reference.url))
  const references = validLinks.length ? validLinks : draft.suggestions
  const [editingLinks, setEditingLinks] = useState(() => product.referenceUrls.some(url => Boolean(referenceError(url))))
  const [links, setLinks] = useState(product.referenceUrls)
  const [linksSaved, setLinksSaved] = useState(false)
  const invalidSavedLinks = product.referenceUrls.some(url => referenceError(url))
  function editLinks() { setLinks([...product.referenceUrls]); setLinksSaved(false); setEditingLinks(true) }
  function preview() {
    if (invalidSavedLinks) {
      editLinks()
      requestAnimationFrame(() => document.getElementById('reference-video-' + product.referenceUrls.findIndex(url => referenceError(url)))?.focus())
    } else onPreview()
  }
  return <Page className="max-w-[860px] py-10">
    <Heading eyebrow="Content Editor" title="Make the brief your own">Review, refine and personalize your generated content.</Heading>
    <details className="ui-panel product-summary mt-7">
      <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 sm:p-6">
        <span className="min-w-0"><span className="block text-sm font-semibold">Product &amp; Requirements</span><span className="mt-1 block text-sm text-muted wrap-anywhere">{product.name}</span></span>
        <span aria-hidden="true" className="summary-chevron shrink-0 text-muted">⌄</span>
      </summary>
      <div className="grid gap-5 border-t border-line p-5 sm:p-6">
        <div className="flex flex-col items-start gap-5 sm:flex-row">
          {imageUrl && <img src={imageUrl} alt={product.name} className="size-24 shrink-0 rounded-lg bg-subtle object-contain" />}
          <div className="min-w-0"><h2 className="font-semibold wrap-anywhere">{product.name}</h2><p className="mt-2 text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{product.description}</p></div>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {([['Price', product.price], ['Color', product.color], ['Size', product.size], ['Colors/Sizes (legacy)', product.variants], ['Selling Points', product.keywords]] as const).filter(([, value]) => value.trim()).map(([label, value]) =>
            <div key={label} className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{value}</dd></div>)}
        </dl>
        <Field label="Must Mention" multiline value={product.mustMention} onChange={mustMention => onProductChange({ ...product, mustMention })} />
        <Field label="Hashtags" multiline value={product.hashtags} onChange={hashtags => onProductChange({ ...product, hashtags })} />
      </div>
    </details>
    <div className="mt-9 grid gap-9">
      <section className="grid gap-4" aria-label="Hooks">
        <div className="section-accent section-accent-pink"><SectionTitle>Hooks</SectionTitle><p className="mt-1 text-sm text-muted">Three ways to start the conversation.</p></div>
        {draft.hooks.map((item, index) => <EditableUnit key={item.id} savedText={item.text} label={'Hook option ' + (index + 1)} busy={regenerating === item.id}
          persistenceError={persistenceError} error={errorItemId === item.id ? regenerationError : undefined}
          onSave={text => onHookChange(item.id, text)} onRegenerate={() => onRegenerate('hooks', item.id)} />)}
      </section>
      <section className="grid gap-4" aria-label="Selling Points and Talking Points">
        <div className="section-accent section-accent-cyan"><SectionTitle>Selling Points &amp; Talking Points</SectionTitle><p className="mt-1 text-sm text-muted">What to highlight, and how to bring it to life.</p></div>
        {draft.talkingPoints.map((item, index) => <EditableUnit key={item.id}
          label={'Pair ' + (index + 1)} savedTitle={item.sellingPoint} savedText={item.talkingPoint} busy={regenerating === item.id}
          persistenceError={persistenceError} error={errorItemId === item.id ? regenerationError : undefined}
          onSave={(talkingPoint, sellingPoint) => onPairChange(item.id, { talkingPoint, sellingPoint })}
          onRegenerate={() => onRegenerate('talkingPoints', item.id)} />)}
      </section>
      <section className="grid gap-4" aria-label="Creative references">
        <div className="flex flex-wrap items-center justify-between gap-3"><SectionTitle>{validLinks.length ? 'Reference Videos' : 'Mock Shooting Suggestions'}</SectionTitle>
          {!editingLinks && <Button small variant="tertiary" id="edit-reference-links" onClick={editLinks}>Edit Links</Button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">{references.map(reference => <ReferenceCard videoCard key={reference.id} reference={reference} />)}</div>
        {invalidSavedLinks && !editingLinks && <p role="alert" className="text-sm text-danger">A saved link needs attention. Edit Links to correct or remove it.</p>}
        {editingLinks && <div role="group" aria-label="Edit reference links" data-unsaved={JSON.stringify(links) !== JSON.stringify(product.referenceUrls) ? true : undefined} className="ui-panel grid gap-4 p-5 sm:p-6">
          {links.map((url, index) => <div key={index} className="flex items-start gap-2">
            <div className="min-w-0 flex-1"><Field label={'Reference Video URL ' + String(index + 1).padStart(2, '0')}
              id={'reference-video-' + index} type="url" value={url} onChange={value => setLinks(current => current.map((entry, position) => position === index ? value : entry))} error={referenceError(url)} /></div>
            <Button small variant="tertiary" className="mt-6" aria-label={'Remove reference URL ' + (index + 1)} onClick={() => setLinks(current => current.filter((_, position) => position !== index))}>Remove</Button>
          </div>)}
          <div><Button small variant="tertiary" onClick={() => setLinks(current => [...current, ''])}>Add Reference URL</Button></div>
          <div className="flex gap-3"><Button small primary onClick={() => {
            const invalid = links.findIndex(url => referenceError(url))
            if (invalid !== -1) { document.getElementById('reference-video-' + invalid)?.focus(); return }
            onProductChange({ ...product, referenceUrls: [...links] }); setEditingLinks(false); setLinksSaved(true)
            requestAnimationFrame(() => document.getElementById('edit-reference-links')?.focus({ preventScroll: true }))
          }}>Save Links</Button><Button small onClick={() => { setLinks([...product.referenceUrls]); setEditingLinks(false); requestAnimationFrame(() => document.getElementById('edit-reference-links')?.focus({ preventScroll: true })) }}>Cancel</Button></div>
        </div>}
        {linksSaved && <p role="status" className="text-xs text-teal">✓ Links saved</p>}
      </section>
    </div>
    <Actions divided><Button onClick={onBack}>← Back to Input</Button><Button primary onClick={preview}>Preview Brief →</Button></Actions>
  </Page>
}
