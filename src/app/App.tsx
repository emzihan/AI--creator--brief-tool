import { useEffect, useRef, useState } from 'react'
import { AppShell, type Step } from '../components/AppShell'
import { ItemComparison } from '../features/brief/ItemComparison'
import { type BriefScreen, type CurrentBrief, type SellingPointPair, type ItemGroup, type ProductInput as Product } from '../features/brief/model'
import { generationSource, makeMockDraft, makePair } from '../features/brief/mock'
import { readCurrentBrief, readImage, removeImage, saveCurrentBrief, saveImage } from '../features/brief/storage'
import { GenerationFailure, GenerationLoading } from '../features/generation/GenerationState'
import { ContentEditor } from '../screens/ContentEditor'
import { Landing } from '../screens/Landing'
import { ProductInput } from '../screens/ProductInput'
import { VisualPreview } from '../screens/VisualPreview'

type View =
  | { name: 'landing' | 'input' | 'loading' | 'failure' | 'editor' | 'preview' }
  | { name: 'comparison'; group: ItemGroup; itemId: string }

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
  const [storageError, setStorageError] = useState(false)
  const persistedImageId = useRef(saved.brief.product.image?.id)
  const { product, draft } = brief
  const image = useImageUrl(product.image?.id)

  useEffect(() => {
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
  }, [brief, product.image?.id, view.name])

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
    setBrief(current => {
      if (!current.draft) return current
      const hooks = current.draft.hooks.map(item => item.id === id ? { ...item, text } : item)
      return { ...current, draft: { ...current.draft, hooks } }
    })
  }

  function updatePair(id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) {
    setBrief(current => {
      if (!current.draft) return current
      const talkingPoints = current.draft.talkingPoints.map(item => item.id === id ? { ...item, ...changes } : item)
      return { ...current, draft: { ...current.draft, talkingPoints } }
    })
  }

  function generate() {
    setView({ name: 'loading' })
  }

  const goToInput = () => setView({ name: 'input' })
  const goToEditor = () => setView({ name: 'editor' })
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
        onRegenerate={(group, itemId) => setView({ name: 'comparison', group, itemId })}
        onReferenceChange={(index, url) => updateProduct({
          ...product, referenceUrls: product.referenceUrls.map((value, position) => position === index ? url : value),
        })} onBack={goToInput} onPreview={() => setView({ name: 'preview' })} />
      break
    case 'comparison': {
      const index = draft?.[view.group].findIndex(item => item.id === view.itemId) ?? -1
      const item = draft?.[view.group][index]
      if (item && 'text' in item) {
        const suggestion = 'Take a closer look at ' + product.name.trim() + ' with me.'
        screen = <ItemComparison group={view.group} index={index} current={{ text: item.text }} suggestion={{ text: suggestion }} onKeep={goToEditor}
          onUse={() => { updateHook(item.id, suggestion); goToEditor() }} />
      } else if (item) {
        const { sellingPoint, talkingPoint } = makePair(product, index, true)
        screen = <ItemComparison group={view.group} index={index}
          current={{ title: item.sellingPoint, text: item.talkingPoint }} suggestion={{ title: sellingPoint, text: talkingPoint }} onKeep={goToEditor}
          onUse={() => { updatePair(item.id, { sellingPoint, talkingPoint }); goToEditor() }} />
      }
      break
    }
    case 'preview':
      screen = draft && <VisualPreview product={product} draft={draft} imageUrl={image?.url} imageUnavailable={image?.error} onEdit={goToEditor} />
      break
  }

  return <AppShell step={steps[view.name]}>
    {storageError && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">This brief couldn’t be saved on this device. Your changes may be lost on refresh.</p>}
    {image?.error && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">The saved product image couldn’t be opened. You can choose it again in Product Input.</p>}
    {screen}
  </AppShell>
}
