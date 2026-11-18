import { Button, Page } from '../components/ui'
import { regenerateItem, type ItemVersion } from '../features/brief/regenerate'
import { useEffect, useRef, useState } from 'react'
import { AppShell, type Step } from '../components/AppShell'
import { ItemComparison } from '../features/brief/ItemComparison'
import { type BriefScreen, type CurrentBrief, type SellingPointPair, type ItemGroup, type ProductInput as Product } from '../features/brief/model'
import { generationSource, makeMockDraft } from '../features/brief/mock'
import { startNewBriefSafely, readCurrentBrief, readImage, removeImage, saveCurrentBrief, saveImage } from '../features/brief/storage'
import { GenerationFailure, GenerationLoading } from '../features/generation/GenerationState'
import { ContentEditor } from '../screens/ContentEditor'
import { Landing } from '../screens/Landing'
import { ProductInput } from '../screens/ProductInput'
import { VisualPreview } from '../screens/VisualPreview'

type View =
  | { name: 'landing' | 'input' | 'loading' | 'failure' | 'editor' | 'preview' }
  | { name: 'comparison'; group: ItemGroup; itemId: string; current: ItemVersion; suggestion: ItemVersion; index: number }

const steps: Record<View['name'], Step> = { landing: 0, input: 1, loading: 2, failure: 2, editor: 3, comparison: 3, preview: 4 }

function useImageUrl(id: string | undefined) {
  const [preview, setPreview] = useState<{ id: string; url?: string; error?: boolean }>()
  useEffect(() => {
    if (!id) return
    let active = true
    let url: string | undefined
    readImage(id).then(blob => {
      if (!active) return
      if (blob) url = URL.createObjectURL(blob)
      setPreview({ id, url, error: !blob })
    }).catch(() => { if (active) setPreview({ id, error: true }) })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return preview?.id === id ? preview : undefined
}

export default function App() {
  const [saved] = useState(readCurrentBrief)
  const [brief, setBrief] = useState<CurrentBrief>(saved.brief)
  const [view, setView] = useState<View>({ name: saved.screen })
  const [restoreBlocked, setRestoreBlocked] = useState(saved.blocked)
  const [retrySave, setRetrySave] = useState(0)
  const [regenerating, setRegenerating] = useState<string | null>(null)
  const [regenerationError, setRegenerationError] = useState('')
  const requestId = useRef(0)
  const [storageError, setStorageError] = useState(false)
  const persistedImageId = useRef(saved.brief.product.image?.id)
  const { product, draft } = brief
  const image = useImageUrl(product.image?.id)

  useEffect(() => {
    if (restoreBlocked) return
    const screen: BriefScreen = view.name === 'comparison' ? 'editor'
      : view.name === 'loading' || view.name === 'failure' ? 'input' : view.name
    try {
      saveCurrentBrief(brief, screen)
      setStorageError(false)
      const previousId = persistedImageId.current
      persistedImageId.current = product.image?.id
      if (previousId && previousId !== product.image?.id) void removeImage(previousId).catch(() => {})
    } catch {
      setStorageError(true)
    }
  }, [brief, product.image?.id, view.name, restoreBlocked, retrySave])

  useEffect(() => {
    if (view.name === 'landing') return
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('#main-content h1')?.focus({ preventScroll: true })
  }, [view.name])

  useEffect(() => {
    if (view.name !== 'loading') return
    const timer = window.setTimeout(() => {
      try {
        const generated = draft?.source === generationSource(product) ? draft : makeMockDraft(product)
        setBrief(current => ({ ...current, draft: generated }))
        setView({ name: 'editor' })
      } catch {
        setView({ name: 'failure' })
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [view.name, product, draft])

  function updateProduct(updated: Product) {
    setBrief(current => ({ ...current, product: updated }))
  }

  function updateHook(id: string, text: string) {
    if (!text.trim()) return
    setBrief(current => {
      if (!current.draft) return current
      const hooks = current.draft.hooks.map(item => item.id === id ? { ...item, text } : item)
      return { ...current, draft: { ...current.draft, hooks } }
    })
  }

  function updatePair(id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) {
    if (Object.values(changes).some(value => !value?.trim())) return
    setBrief(current => {
      if (!current.draft) return current
      const talkingPoints = current.draft.talkingPoints.map(item => item.id === id ? { ...item, ...changes } : item)
      return { ...current, draft: { ...current.draft, talkingPoints } }
    })
  }

  function generate() {
    setView({ name: 'loading' })
  }

  function navigate(name: 'input' | 'editor' | 'preview') {
    requestId.current++
    setRegenerating(null)
    setRegenerationError('')
    setView({ name })
  }
  async function regenerate(group: ItemGroup, itemId: string) {
    if (!draft || regenerating) return
    const index = draft[group].findIndex(item => item.id === itemId)
    const item = draft[group][index]
    if (!item) return
    const current = 'text' in item ? { text: item.text } : { title: item.sellingPoint, text: item.talkingPoint }
    const request = ++requestId.current
    setRegenerating(itemId)
    setRegenerationError('')
    try {
      const suggestion = await regenerateItem(product, item)
      if (!suggestion.text.trim() || (group === 'talkingPoints' && !suggestion.title?.trim())
        || JSON.stringify(current) === JSON.stringify(suggestion)) throw new Error('Invalid suggestion')
      if (request === requestId.current) setView({ name: 'comparison', group, itemId, current, suggestion, index })
    } catch {
      if (request === requestId.current) setRegenerationError('This item couldn’t be regenerated. Your saved content is still here. Try Regenerate again.')
    } finally {
      if (request === requestId.current) setRegenerating(null)
    }
  }
  const goToInput = () => navigate('input')
  const goToEditor = () => navigate('editor')
  let screen
  switch (view.name) {
    case 'landing':
      screen = <Landing onStart={goToInput} />
      break
    case 'input':
      screen = <ProductInput product={product} onChange={updateProduct} onBack={() => setView({ name: 'landing' })} onGenerate={generate}
        onImage={async file => {
          const id = crypto.randomUUID()
          await saveImage(id, file)
          setBrief(current => ({ ...current, product: { ...current.product, image: { id, name: file.name, type: file.type } } }))
        }} />
      break
    case 'loading':
      screen = <GenerationLoading product={product} onBack={goToInput} />
      break
    case 'failure':
      screen = <GenerationFailure product={product} onRetry={generate} onBack={goToInput} />
      break
    case 'editor':
      screen = draft && <ContentEditor product={product} draft={draft} onProductChange={updateProduct} onHookChange={updateHook} onPairChange={updatePair}
        onRegenerate={regenerate} regenerating={regenerating}
        onReferenceChange={(index, url) => updateProduct({
          ...product, referenceUrls: product.referenceUrls.map((value, position) => position === index ? url : value),
        })} onBack={goToInput} onPreview={() => navigate('preview')} />
      break
    case 'comparison':
      screen = <ItemComparison group={view.group} index={view.index} current={view.current} suggestion={view.suggestion} onKeep={goToEditor}
        onUse={() => {
          if (view.group === 'hooks') updateHook(view.itemId, view.suggestion.text)
          else updatePair(view.itemId, { sellingPoint: view.suggestion.title!, talkingPoint: view.suggestion.text })
          goToEditor()
        }} />
      break
    case 'preview':
      screen = draft && <VisualPreview product={product} draft={draft} imageUrl={image?.url} imageUnavailable={image?.error} onEdit={goToEditor} />
      break
  }

  if (restoreBlocked) return <AppShell step={0}><Page className="max-w-[700px] py-12">
    <h1 className="text-2xl font-semibold">Your saved brief needs attention</h1>
    <p role="alert" className="my-5">We couldn’t restore the saved draft. Its original snapshot is preserved. Retry after browser storage is available, or start a new brief with a recovery copy.</p>
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => {
        const restored = readCurrentBrief()
        if (!restored.blocked) { setBrief(restored.brief); setView({ name: restored.screen }); setRestoreBlocked(false) }
      }}>Retry Restore</Button>
      <Button onClick={() => {
        try {
          startNewBriefSafely()
          const restored = readCurrentBrief()
          if (restored.blocked) throw new Error('Restore failed')
          setBrief(restored.brief); setView({ name: restored.screen }); setRestoreBlocked(false)
        } catch { setStorageError(true) }
      }}>Back Up &amp; Start New Brief</Button>
    </div>
    {storageError && <p role="alert" className="mt-4 text-sm">Storage is unavailable. The original snapshot is preserved. Try again when storage is available.</p>}
  </Page></AppShell>

  return <AppShell step={steps[view.name]}>
    {regenerationError && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm">{regenerationError}</p>}
    {storageError && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">This brief couldn’t be saved on this device. Your changes may be lost on refresh. <button className="underline" onClick={() => setRetrySave(value => value + 1)}>Retry Save</button></p>}
    {image?.error && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">The saved product image couldn’t be opened. You can choose it again in Product Input.</p>}
    {screen}
  </AppShell>
}
