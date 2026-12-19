import { ShootingTipFields } from '../components/ShootingTipFields'
import { shootingTipCards, blankShootingTip, withShootingTips } from '../features/brief/shootingTips'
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
  const savedTips = shootingTipCards(product, draft)
  const references = creativeReferences(product, draft)
  const [editingTips, setEditingTips] = useState(() => savedTips.some(card => Boolean(referenceError(card.url))))
  const [tips, setTips] = useState(savedTips)
  const [tipsSaved, setTipsSaved] = useState(false)
  const invalidSavedTips = savedTips.some(card => referenceError(card.url))
  function editTips() { setTips(savedTips.length ? savedTips : [blankShootingTip()]); setTipsSaved(false); setEditingTips(true) }
  function preview() {
    if (invalidSavedTips) {
      editTips()
      requestAnimationFrame(() => document.getElementById('editor-tip-' + savedTips.find(card => referenceError(card.url))!.id)?.focus())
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
          {([['Brand', product.brandName], ['Price', product.price], ['Color', product.color], ['Size', product.size], ['Colors/Sizes (legacy)', product.variants], ['Selling Points', product.keywords]] as const).filter(([, value]) => value.trim()).map(([label, value]) =>
            <div key={label} className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{value}</dd></div>)}
        </dl>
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
      <section className="grid gap-4" aria-label="Shooting Tips">
        <div className="flex flex-wrap items-center justify-between gap-3"><SectionTitle>Shooting Tips</SectionTitle>
          {!editingTips && <Button small variant="tertiary" id="edit-shooting-tips" onClick={editTips}>Edit Shooting Tips</Button>}
        </div>
        {!editingTips && <div className="grid gap-3">{references.map(reference => <ReferenceCard videoCard key={reference.id} reference={reference} />)}</div>}
        {!editingTips && !references.length && <p className="text-sm text-muted">No Shooting Tips added. Add your own filming instructions or reference links.</p>}
        {editingTips && <div role="group" aria-label="Edit Shooting Tips" data-unsaved={JSON.stringify(tips) !== JSON.stringify(savedTips) ? true : undefined} className="ui-panel grid gap-4 p-5 sm:p-6">
          <ShootingTipFields cards={tips} onChange={setTips} prefix="editor-tip" showErrors />
          <div className="flex gap-3"><Button small primary onClick={() => {
            const invalid = tips.find(card => referenceError(card.url))
            if (invalid) { document.getElementById('editor-tip-' + invalid.id)?.focus(); return }
            onProductChange(withShootingTips(product, tips)); setEditingTips(false); setTipsSaved(true)
            requestAnimationFrame(() => document.getElementById('edit-shooting-tips')?.focus({ preventScroll: true }))
          }}>Save Shooting Tips</Button><Button small onClick={() => { setTips(savedTips); setEditingTips(false); requestAnimationFrame(() => document.getElementById('edit-shooting-tips')?.focus({ preventScroll: true })) }}>Cancel</Button></div>
        </div>}
        {tipsSaved && (persistenceError
          ? <p role="alert" className="text-xs text-danger">Shooting Tips are in this tab but could not be saved to browser storage. Use Retry Save above.</p>
          : <p role="status" className="text-xs text-teal">✓ Shooting Tips saved</p>)}
      </section>
    </div>
    <Actions divided><Button onClick={onBack}>← Back to Input</Button><Button primary onClick={preview}>Preview Brief →</Button></Actions>
  </Page>
}
