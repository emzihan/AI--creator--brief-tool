import { cleanupUnusedAssets } from '../features/brief/workspace'
import { validateLogoFile } from '../features/pdf/logo'
import { defaultDesign, validDesign, type BriefDesign } from '../features/brief/design'
import { entryStage } from '../features/brief/navigation'
import { generateBrief, regenerateContent } from '../features/brief/generationClient'
import { createRequestCoordinator } from '../features/brief/requestCoordinator'
import { productContext, sellingPoints } from '../../shared/aiContracts.ts'
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppShell, type Step } from '../components/AppShell'
import { ItemComparison } from '../features/brief/ItemComparison'
import { type CurrentBrief, type SellingPointPair, type ItemGroup, type ProductInput as Product } from '../features/brief/model'
import { generationSource, assembleBrief } from '../features/brief/generation'
import { readImage, removeImage, saveImage } from '../features/brief/storage'
import { GenerationFailure, GenerationLoading } from '../features/generation/GenerationState'
import { ContentEditor } from '../screens/ContentEditor'
import { WorkspaceApp } from './WorkspaceApp'
import type { SavedBrief, Stage } from '../features/brief/workspace'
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

export default function App() { return <WorkspaceApp Workflow={BriefWorkflow} /> }

export function BriefWorkflow({ record, onSave, onHome, onLibrary, onNew }: {
  record: SavedBrief; onSave: (brief: CurrentBrief, stage: Stage) => Promise<void>; onHome: () => void; onLibrary: () => void; onNew: () => void
}) {
  const saved = { brief: record.brief, screen: record.stage }
  const [brief, setBrief] = useState<CurrentBrief>(saved.brief)
  const [view, setView] = useState<View>(() => ({ name: entryStage('#/' + window.location.hash.split('/').at(-1), saved.brief) }))
  const briefRef = useRef(brief)
  briefRef.current = brief
  const imageRevision = useRef(0)
  const [retrySave, setRetrySave] = useState(0)
  const [regenerating, setRegenerating] = useState<string | null>(null)
  const [regenerationError, setRegenerationError] = useState('')
  const [errorItemId, setErrorItemId] = useState<string | null>(null)
  const requests = useRef(createRequestCoordinator())
  const [generationError, setGenerationError] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [designSaves, setDesignSaves] = useState(0)
  const { product, draft } = brief
  const image = useImageUrl(product.image?.id)
  const logo = useImageUrl(brief.logo?.id)
  const logoRevision = useRef(0)
  const [logoBusy, setLogoBusy] = useState(false)
  const [logoError, setLogoError] = useState('')
  useLayoutEffect(() => () => { logoRevision.current++ }, [])

  useEffect(() => {
    let active = true
    const screen = view.name === 'comparison' ? 'editor' : view.name === 'loading' || view.name === 'failure' || view.name === 'landing' ? 'input' : view.name
    void onSave(briefRef.current, screen).then(() => { if (active) setStorageError(false) }).catch(() => { if (active) setStorageError(true) })
    return () => { active = false }
  }, [view.name, retrySave, onSave])

  useEffect(() => {
    const stage = view.name === 'comparison' ? 'editor' : view.name === 'loading' || view.name === 'failure' || view.name === 'landing' ? 'input' : view.name
    window.history.replaceState(null, '', '#/brief/' + record.id + '/' + stage)
  }, [view.name, record.id])

  const workflowView = view.name === 'comparison' ? 'editor' : view.name
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('#main-content h1')?.focus({ preventScroll: true })
  }, [workflowView])

  useLayoutEffect(() => () => { requests.current.cancel(); imageRevision.current++ }, [])

  function invalidateRequest() {
    requests.current.cancel()
    setRegenerating(null)
  }

  function commitBrief(next: CurrentBrief, stage: Stage = view.name === 'preview' ? 'preview' : view.name === 'input' ? 'input' : 'editor') {
    briefRef.current = next
    setBrief(next)
    return onSave(next, stage).then(() => setStorageError(false)).catch(() => setStorageError(true))
  }
  const updateDesign = useCallback((design: BriefDesign) => {
    if (!validDesign(design) || JSON.stringify(briefRef.current.design) === JSON.stringify(design)) return
    setDesignSaves(count => count + 1)
    void commitBrief({ ...briefRef.current, design }, 'preview').finally(() => setDesignSaves(count => count - 1))
  }, [record.id, onSave])
  const updateAutoPalette = useCallback((imageId: string | null, colors: string[]) => {
    const current = briefRef.current
    if ((current.product.image?.id ?? null) !== imageId || current.design?.mode === 'manual') return
    updateDesign({ ...defaultDesign(), ...current.design, mode: 'auto', colors: [...colors], imageId })
  }, [updateDesign])
  function updateProduct(updated: Product) {
    invalidateRequest()
    commitBrief({ ...briefRef.current, product: updated })
  }
  function updateHook(id: string, text: string) {
    if (!text.trim() || !briefRef.current.draft) return
    invalidateRequest()
    const current = briefRef.current
    commitBrief({ ...current, draft: { ...current.draft!, hooks: current.draft!.hooks.map(item => item.id === id ? { ...item, text } : item) } })
  }
  function updatePair(id: string, changes: Partial<Pick<SellingPointPair, 'sellingPoint' | 'talkingPoint'>>) {
    if (Object.values(changes).some(value => !value?.trim()) || !briefRef.current.draft) return
    invalidateRequest()
    const current = briefRef.current
    commitBrief({ ...current, draft: { ...current.draft!, talkingPoints: current.draft!.talkingPoints.map(item => item.id === id ? { ...item, ...changes } : item) } })
  }

  async function uploadImage(file: File) {
    const revision = imageRevision.current
    const id = crypto.randomUUID()
    const write = (async () => {
      await saveImage(id, file)
      if (revision !== imageRevision.current) { await removeImage(id); return }
      commitBrief({ ...briefRef.current, product: { ...briefRef.current.product, image: { id, name: file.name, type: file.type } } })
    })()
    await write
  }

  async function uploadLogo(file: File) {
    const revision = ++logoRevision.current
    const active = () => revision === logoRevision.current
    let id: string | undefined
    setLogoBusy(true); setLogoError('')
    try {
      await validateLogoFile(file)
      if (!active()) return
      id = crypto.randomUUID(); await saveImage(id, file)
      if (!active()) { await cleanupUnusedAssets([id]); return }
      await commitBrief({ ...briefRef.current, logo: { id, name: file.name, type: file.type } }, 'preview')
    } catch (failure) {
      if (active()) setLogoError(failure instanceof Error ? failure.message : 'The logo could not be saved. Please try again.')
      if (id) await cleanupUnusedAssets([id])
    } finally { if (active()) setLogoBusy(false) }
  }
  function removeLogo() {
    logoRevision.current++; setLogoBusy(false); setLogoError('')
    if (briefRef.current.logo) void commitBrief({ ...briefRef.current, logo: null }, 'preview')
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
      commitBrief({ ...briefRef.current, draft: generated }, 'editor')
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
    case 'input':
      screen = <ProductInput product={product} onChange={updateProduct}
        onBack={draft ? goToEditor : onHome}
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
        onRegenerate={regenerate} regenerating={regenerating} regenerationError={regenerationError} errorItemId={errorItemId} imageUrl={image?.url} persistenceError={storageError}
        onBack={goToInput} onPreview={() => navigate('preview')} />
      break
    case 'preview':
      screen = draft && <VisualPreview product={product} draft={draft} imageUrl={image?.url} imageUnavailable={image?.error} design={brief.design} onDesignChange={updateDesign} onAutoPalette={updateAutoPalette} designSaving={designSaves > 0} storageError={storageError} onEdit={goToEditor} logo={brief.logo} logoUrl={logo?.url} logoUnavailable={logo?.error} logoBusy={logoBusy} logoError={logoError} onLogoUpload={uploadLogo} onLogoRemove={removeLogo} />
      break
  }

  return <AppShell step={steps[view.name]} onHome={onHome} onLibrary={onLibrary} onCreateNew={onNew}>
    {storageError && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">This brief couldn’t be saved on this device. Your changes may be lost on refresh. <button className="underline" onClick={() => setRetrySave(value => value + 1)}>Retry Save</button></p>}
    {image?.error && <p role="alert" className="mx-auto max-w-[1200px] px-5 py-3 text-sm text-red-800 print:hidden">The saved product image couldn’t be opened. You can choose it again in Product Input.</p>}
    <Fragment>{screen}</Fragment>
    {view.name === 'comparison' && <ItemComparison group={view.group} index={view.index} current={view.current} suggestion={view.suggestion} onKeep={goToEditor}
      onUse={() => {
        if (view.group === 'hooks') updateHook(view.itemId, view.suggestion.text)
        else updatePair(view.itemId, { sellingPoint: view.suggestion.title!, talkingPoint: view.suggestion.text })
        goToEditor()
      }} />}

  </AppShell>
}
