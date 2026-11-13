import { useEffect, useState } from 'react'
import { AppShell, type Step } from '../components/AppShell'
import { ItemComparison } from '../features/brief/ItemComparison'
import { initialBrief, type CurrentBrief, type ItemGroup, type ProductInput as Product } from '../features/brief/model'
import { makeMockDraft, mockSuggestion } from '../features/brief/mock'
import { GenerationFailure, GenerationLoading } from '../features/generation/GenerationState'
import { ContentEditor } from '../screens/ContentEditor'
import { Landing } from '../screens/Landing'
import { ProductInput } from '../screens/ProductInput'
import { VisualPreview } from '../screens/VisualPreview'

type View =
  | { name: 'landing' | 'input' | 'loading' | 'failure' | 'editor' | 'preview' }
  | { name: 'comparison'; group: ItemGroup; itemId: string }

const steps: Record<View['name'], Step> = { landing: 0, input: 1, loading: 2, failure: 2, editor: 3, comparison: 3, preview: 4 }

function useImageUrl(image: File | null) {
  const [preview, setPreview] = useState<{ file: File; url: string }>()
  useEffect(() => {
    if (!image) return
    const url = URL.createObjectURL(image)
    setPreview({ file: image, url })
    return () => URL.revokeObjectURL(url)
  }, [image])
  return preview && preview.file === image ? preview.url : undefined
}

export default function App() {
  const [brief, setBrief] = useState<CurrentBrief>(initialBrief)
  const [image, setImage] = useState<File | null>(null)
  const [view, setView] = useState<View>({ name: 'landing' })
  const imageUrl = useImageUrl(image)
  const { product, draft } = brief

  useEffect(() => {
    if (view.name === 'landing') return
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('#main-content h1')?.focus({ preventScroll: true })
  }, [view.name])

  useEffect(() => {
    if (view.name !== 'loading') return
    const timer = window.setTimeout(() => {
      try {
        const draft = makeMockDraft(product)
        setBrief(current => ({ ...current, draft }))
        setView({ name: 'editor' })
      } catch {
        setView({ name: 'failure' })
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [view.name, product])

  function updateProduct(updated: Product) {
    if (!updated.image) setImage(null)
    setBrief(current => ({ ...current, product: updated }))
  }

  function updateDraftItem(group: ItemGroup, id: string, text: string) {
    setBrief(current => {
      if (!current.draft) return current
      const items = current.draft[group].map(item => item.id === id ? { ...item, text } : item)
      return { ...current, draft: { ...current.draft, [group]: items } }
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
        onImage={file => {
          setImage(file)
          updateProduct({ ...product, image: { id: crypto.randomUUID(), name: file.name, type: file.type } })
        }} />
      break
    case 'loading':
      screen = <GenerationLoading product={product} onBack={goToInput} />
      break
    case 'failure':
      screen = <GenerationFailure product={product} onRetry={generate} onBack={goToInput} />
      break
    case 'editor':
      screen = draft && <ContentEditor product={product} draft={draft} onProductChange={updateProduct} onItemChange={updateDraftItem}
        onRegenerate={(group, itemId) => setView({ name: 'comparison', group, itemId })}
        onReferenceChange={(id, url) => setBrief(current => {
          if (!current.draft) return current
          return { ...current, draft: { ...current.draft, references: current.draft.references.map(reference => reference.id === id ? { ...reference, url } : reference) } }
        })} onBack={goToInput} onPreview={() => setView({ name: 'preview' })} />
      break
    case 'comparison': {
      const index = draft?.[view.group].findIndex(item => item.id === view.itemId) ?? -1
      const item = draft?.[view.group][index]
      const suggestion = mockSuggestion(product, view.group, view.itemId)
      screen = item && <ItemComparison group={view.group} index={index} current={item.text} suggestion={suggestion} onKeep={goToEditor}
        onUse={() => { updateDraftItem(view.group, view.itemId, suggestion); goToEditor() }} />
      break
    }
    case 'preview':
      screen = draft && <VisualPreview product={product} draft={draft} imageUrl={imageUrl} onEdit={goToEditor} />
      break
  }

  return <AppShell step={steps[view.name]}>{screen}</AppShell>
}
