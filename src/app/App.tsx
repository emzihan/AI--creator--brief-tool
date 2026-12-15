import { useDialogAccessibility } from '../components/useDialogAccessibility'
import { entryStage, hasMeaningfulDraft, resumeStage } from '../features/brief/navigation'
import { Button, Page } from '../components/ui'
import { generateBrief, regenerateContent } from '../features/brief/generationClient'
import { createRequestCoordinator } from '../features/brief/requestCoordinator'
import { productContext, sellingPoints } from '../../shared/aiContracts.ts'
import { Fragment, useEffect, useRef, useState } from 'react'
import { AppShell, type Step } from '../components/AppShell'
import { ItemComparison } from '../features/brief/ItemComparison'
import { type BriefScreen, type CurrentBrief, type SellingPointPair, type ItemGroup, type ProductInput as Product } from '../features/brief/model'
import { generationSource, assembleBrief } from '../features/brief/generation'
import { beginBriefReset, finishBriefReset, startNewBriefSafely, readCurrentBrief, readImage, removeImage, saveCurrentBrief, saveImage } from '../features/brief/storage'
import { GenerationFailure, GenerationLoading } from '../features/generation/GenerationState'
import { ContentEditor } from '../screens/ContentEditor'
import { Landing } from '../screens/Landing'
import { ProductInput } from '../screens/ProductInput'
import { VisualPreview } from '../screens/VisualPreview'

type ItemVersion = { title?: string; text: string }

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
  const [view, setView] = useState<View>(() => ({ name: entryStage(window.location.hash, saved.brief) }))
  const lastStage = useRef(resumeStage(saved.brief, saved.screen))
  const [resetPending, setResetPending] = useState(saved.resetPending ?? false)
  const resetLock = useRef(saved.resetPending ?? false)
  const resetBusy = useRef(false)
  const [resetting, setResetting] = useState(false)
  const [resetError, setResetError] = useState('')
  const resetDialog = useRef<HTMLDialogElement>(null)
  useDialogAccessibility(resetDialog)
  const imageWrites = useRef(new Set<Promise<void>>())
  const imageRevision = useRef(0)
  const [session, setSession] = useState(0)
  const [restoreBlocked, setRestoreBlocked] = useState(saved.blocked)
  const [retrySave, setRetrySave] = useState(0)
  const [regenerating, setRegenerating] = useState<string | null>(null)
  const [regenerationError, setRegenerationError] = useState('')
  const [errorItemId, setErrorItemId] = useState<string | null>(null)
  const requests = useRef(createRequestCoordinator())
  const [generationError, setGenerationError] = useState('')
  const [storageError, setStorageError] = useState(false)
  const persistedImageId = useRef(saved.brief.product.image?.id)
  const { product, draft } = brief
  const image = useImageUrl(product.image?.id)

  useEffect(() => {
    if (restoreBlocked || resetLock.current) return
    const screen: BriefScreen = view.name === 'landing' ? lastStage.current : view.name === 'comparison' ? 'editor'
      : view.name === 'loading' || view.name === 'failure' ? 'input' : view.name
    lastStage.current = screen
    try {
      saveCurrentBrief(brief, screen)
      setStorageError(false)
      const previousId = persistedImageId.current
      persistedImageId.current = product.image?.id
      if (previousId && previousId !== product.image?.id) void removeImage(previousId).catch(() => {})
    } catch {
      setStorageError(true)
    }
  }, [brief, product.image?.id, view.name, restoreBlocked, retrySave, resetPending])

  useEffect(() => {
    const stage = view.name === 'landing' ? '' : view.name === 'comparison' ? 'editor'
      : view.name === 'loading' || view.name === 'failure' ? 'input' : view.name
    const hash = stage ? '#/' + stage : ''
    if (window.location.hash !== hash) window.history.replaceState(null, '', window.location.pathname + window.location.search + hash)
  }, [view.name])

  useEffect(() => {
    function handleHash() {
      requests.current.cancel()
      setRegenerating(null)
      setRegenerationError('')
      const name = entryStage(window.location.hash, brief)
      const hash = name === 'landing' ? '' : '#/' + name
      if (window.location.hash !== hash) window.history.replaceState(null, '', window.location.pathname + window.location.search + hash)
      setView({ name })
    }
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [brief])

  const workflowView = view.name === 'comparison' ? 'editor' : view.name
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('#main-content h1')?.focus({ preventScroll: true })
  }, [workflowView])

  useEffect(() => () => requests.current.cancel(), [])

  function invalidateRequest() {
    requests.current.cancel()
    setRegenerating(null)
  }

  function updateProduct(updated: Product) {
    invalidateRequest()
    setBrief(current => ({ ...current, product: updated }))
  }

  function updateHook(id: string, text: string) {
    if (!text.trim()) return
    invalidateRequest()
    setBrief(current => {
      if (!current.draft) return current
      const hooks = current.draft.hooks.map(item => item.id === id ? { ...item, text } : item)
      return { ...current, draft: { ...current.draft, hooks } }
    })
  }

  function updatePair(id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) {
    if (Object.values(changes).some(value => !value?.trim())) return
    invalidateRequest()
    setBrief(current => {
      if (!current.draft) return current
      const talkingPoints = current.draft.talkingPoints.map(item => item.id === id ? { ...item, ...changes } : item)
      return { ...current, draft: { ...current.draft, talkingPoints } }
    })
  }

  async function uploadImage(file: File) {
    if (resetLock.current) throw new Error('Reset in progress')
    const revision = imageRevision.current
    const id = crypto.randomUUID()
    const write = (async () => {
      await saveImage(id, file)
      if (revision !== imageRevision.current) { await removeImage(id); return }
      setBrief(current => ({ ...current, product: { ...current.product, image: { id, name: file.name, type: file.type } } }))
    })()
    imageWrites.current.add(write)
    try { await write } finally { imageWrites.current.delete(write) }
  }

  async function resetDraft() {
    if (resetBusy.current) return
    resetBusy.current = true
    setResetting(true)
    setResetError('')
    requests.current.cancel()
    try {
      const fresh = beginBriefReset()
      resetLock.current = true
      imageRevision.current++
      setResetPending(true)
      lastStage.current = 'input'
      setBrief(fresh)
      setView({ name: 'input' })
      setSession(value => value + 1)
      setRegenerating(null)
      setRegenerationError('')
      setGenerationError('')
      setStorageError(false)
      resetDialog.current?.close()
      await Promise.allSettled([...imageWrites.current])
      await finishBriefReset(fresh)
      persistedImageId.current = undefined
      resetLock.current = false
      setResetPending(false)
    } catch {
      setRegenerating(null)
      if (!resetLock.current && draft) setView({ name: 'editor' })
      setResetError('The reset could not finish because local storage is unavailable. Retry to finish clearing this draft and its image.')
    } finally {
      resetBusy.current = false
      setResetting(false)
    }
  }

  async function generate() {
    if (!sellingPoints(product.keywords).length) {
      navigate('input')
      return
    }
    const operation = requests.current.begin()
    if (!operation) return
    setGenerationError('')
    const source = generationSource(product)
    // Reuse an unchanged committed draft, including saved edits.
    if (draft?.source === source) {
      operation.finish()
      setView({ name: 'editor' })
      return
    }
    setView({ name: 'loading' })
    try {
      const response = await generateBrief(product, { signal: operation.signal })
      if (!operation.isCurrent()) return
      const generated = assembleBrief(product, response, source)
      setBrief(current => ({ ...current, draft: generated }))
      setView({ name: 'editor' })
    } catch (failure) {
      if (operation.isCurrent()) {
        setGenerationError(failure instanceof Error ? failure.message : 'Mock generation failed. Please retry.')
        setView({ name: 'failure' })
      }
    } finally { operation.finish() }
  }

  function navigate(name: 'input' | 'editor' | 'preview') {
    requests.current.cancel()
    setRegenerating(null)
    setRegenerationError('')
    setView({ name })
  }
  async function regenerate(group: ItemGroup, itemId: string) {
    if (!draft) return
    if (!sellingPoints(product.keywords).length) {
      setErrorItemId(itemId)
      setRegenerationError('Add at least one Selling Point in Product Input before regenerating. Your saved content is still here.')
      return
    }
    const index = draft[group].findIndex(item => item.id === itemId)
    const item = draft[group][index]
    if (!item) return
    const operation = requests.current.begin()
    if (!operation) return
    setErrorItemId(itemId)
    const current = 'text' in item ? { text: item.text } : { title: item.sellingPoint, text: item.talkingPoint }
    setRegenerating(itemId)
    setRegenerationError('')
    try {
      const common = { product: productContext(product), itemId, saved: { hooks: draft.hooks, talkingPoints: draft.talkingPoints } }
      const response = await regenerateContent('text' in item
        ? { ...common, type: 'hook', current: { text: item.text } }
        : { ...common, type: 'pair', current: { sellingPoint: item.sellingPoint, talkingPoint: item.talkingPoint } },
        { signal: operation.signal })
      const suggestion = response.type === 'hook'
        ? { text: response.replacement.text }
        : { title: response.replacement.sellingPoint, text: response.replacement.talkingPoint }
      if (operation.isCurrent()) setView({ name: 'comparison', group, itemId, current, suggestion, index })
    } catch (failure) {
      if (operation.isCurrent()) setRegenerationError(
        (failure instanceof Error ? failure.message : 'This item couldn’t be regenerated.') + ' Your saved content is still here. Try Regenerate again.',
      )
    } finally {
      if (operation.isCurrent()) setRegenerating(null)
      operation.finish()
    }
  }
  const goToInput = () => navigate('input')
  const goToEditor = () => navigate('editor')
  let screen
  switch (view.name) {
    case 'landing':
      screen = <Landing onStart={goToInput} onContinue={() => navigate(resumeStage(brief, lastStage.current))}
        onNew={() => { setResetError(''); resetDialog.current?.showModal() }}
        summary={hasMeaningfulDraft(brief) ? { name: product.name, stage: { input: 'Product Input', editor: 'Edit Content', preview: 'Preview & Export' }[lastStage.current] } : undefined} />
      break
    case 'input':
      screen = <ProductInput product={product} onChange={updateProduct}
        onBack={draft ? goToEditor : () => setView({ name: 'landing' })}
        onReturnToEditor={draft ? goToEditor : undefined} onGenerate={generate} onImage={uploadImage} />
      break
    case 'loading':
      screen = <GenerationLoading product={product} onBack={goToInput} />
      break
    case 'failure':
      screen = <GenerationFailure message={generationError} product={product} onRetry={generate} onBack={goToInput} />
      break
    case 'editor':
    case 'comparison':
      screen = draft && <ContentEditor product={product} draft={draft} onProductChange={updateProduct} onHookChange={updateHook} onPairChange={updatePair}
        onRegenerate={regenerate} regenerating={regenerating} regenerationError={regenerationError} errorItemId={errorItemId} imageUrl={image?.url}
        onBack={goToInput} onPreview={() => navigate('preview')} />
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

  if (resetPending) return <AppShell step={1}><Page className="max-w-[700px] py-12">
    <h1 className="text-2xl font-semibold">{resetting ? 'Starting a new brief…' : 'Finish starting your new brief'}</h1>
    <p className="my-5">The previous draft has been replaced. Its image cleanup must finish before continuing.</p>
    {resetError && <p role="alert" className="mb-4 text-sm">{resetError}</p>}
    <Button disabled={resetting} onClick={resetDraft}>{resetting ? 'Clearing local image…' : 'Retry Reset'}</Button>
  </Page></AppShell>

  return <AppShell step={steps[view.name]} onHome={() => { invalidateRequest(); setView({ name: 'landing' }) }} onCreateNew={draft && view.name !== 'landing' ? () => { setResetError(''); resetDialog.current?.showModal() } : undefined}>
    {storageError && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">This brief couldn’t be saved on this device. Your changes may be lost on refresh. <button className="underline" onClick={() => setRetrySave(value => value + 1)}>Retry Save</button></p>}
    {image?.error && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">The saved product image couldn’t be opened. You can choose it again in Product Input.</p>}
    <Fragment key={session}>{screen}</Fragment>
    {view.name === 'comparison' && <ItemComparison group={view.group} index={view.index} current={view.current} suggestion={view.suggestion} onKeep={goToEditor}
      onUse={() => {
        if (view.group === 'hooks') updateHook(view.itemId, view.suggestion.text)
        else updatePair(view.itemId, { sellingPoint: view.suggestion.title!, talkingPoint: view.suggestion.text })
        goToEditor()
      }} />}

    <dialog ref={resetDialog} aria-labelledby="new-brief-title" aria-describedby="new-brief-copy"
      className="app-modal m-auto w-[calc(100%-32px)] max-w-[500px] border border-line bg-white p-6 text-ink sm:p-7">
      <h2 id="new-brief-title" className="text-2xl font-semibold">Create a new brief?</h2>
      <p id="new-brief-copy" className="mt-3 text-sm text-muted">Your current locally saved draft, product inputs, edits, and uploaded image will be replaced. This cannot be undone.</p>
      {resetError && <p role="alert" className="mt-3 text-sm">{resetError}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button autoFocus disabled={resetting} onClick={() => resetDialog.current?.close()}>Cancel</Button>
        <Button variant="destructive" disabled={resetting} onClick={resetDraft}>Replace Current Brief</Button>
      </div>
    </dialog>
  </AppShell>
}
