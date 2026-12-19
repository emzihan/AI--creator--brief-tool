import { shootingReferences } from '../features/brief/shootingTips'
import type { BrandLogoControlsProps } from '../features/pdf/BrandLogoControls'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Toast } from '../components/Toast'
import { Button, Heading, Page } from '../components/ui'
import type { BriefDraft, ProductInput } from '../features/brief/model'
import { defaultDesign, type BriefDesign } from '../features/brief/design'
import { useAutoPalette } from '../features/pdf/useAutoPalette'
import { DesignPanel } from '../features/pdf/DesignPanel'
import { usePdfArtifact } from '../features/pdf/usePdfArtifact'

const PdfViewer = lazy(() => import('../components/PdfViewer').then(module => ({ default: module.PdfViewer })))

export function VisualPreview({ product, draft, imageUrl, imageUnavailable, design, onDesignChange, onAutoPalette, designSaving, storageError, onEdit, logo, logoUrl, logoUnavailable, logoBusy, logoError, onLogoUpload, onLogoRemove }: {
  logo?: BrandLogoControlsProps['logo']; logoUrl?: string; logoUnavailable?: boolean; logoBusy: boolean; logoError?: string
  onLogoUpload: BrandLogoControlsProps['onUpload']; onLogoRemove: () => void
  product: ProductInput; draft: BriefDraft; imageUrl?: string; imageUnavailable?: boolean; design?: BriefDesign
  onDesignChange: (design: BriefDesign) => void; onAutoPalette: (imageId: string | null, colors: string[]) => void
  designSaving: boolean; storageError: boolean; onEdit: () => void
}) {
  const imageId = product.image?.id ?? null
  const automatic = useAutoPalette(imageId, imageUrl, imageUnavailable)
  const settings = design ?? defaultDesign()
  useEffect(() => { if (automatic.ready) onAutoPalette(imageId, automatic.auto.colors) }, [automatic.ready, automatic.auto.colors, imageId, onAutoPalette])
  const { artifact, error, retry, updating, markDisplayed } = usePdfArtifact(product, draft, imageUrl, imageUnavailable, design, logo, logoUrl, logoUnavailable)
  const [designOpen, setDesignOpen] = useState(false)
  const designButton = useRef<HTMLButtonElement>(null)
  function closeDesign() { setDesignOpen(false); requestAnimationFrame(() => designButton.current?.focus({ preventScroll: true })) }
  const [readyUrl, setReadyUrl] = useState('')
  const [viewerError, setViewerError] = useState<{ url: string; message: string }>()
  const [downloadError, setDownloadError] = useState('')
  const [exporting, setExporting] = useState<'pdf' | 'pptx' | null>(null)
  const exportLock = useRef(false)
  const [toast, setToast] = useState<'pdf' | 'pptx' | null>(null)
  const [zoom, setZoom] = useState<'page' | 'width' | number>('page')
  const workspace = useRef<HTMLElement>(null)
  const actions = useRef<HTMLDivElement>(null)
  const [workspaceHeight, setWorkspaceHeight] = useState(560)
  useEffect(() => {
    const resize = () => {
      const top = (workspace.current?.getBoundingClientRect().top ?? 250) + window.scrollY
      const actionHeight = actions.current?.getBoundingClientRect().height ?? 76
      setWorkspaceHeight(Math.max(260, window.innerHeight - top - actionHeight - 28))
    }
    resize()
    const observer = new ResizeObserver(resize)
    if (actions.current) observer.observe(actions.current)
    for (const selector of ['.preview-heading', '.progress-nav', '.app-header']) {
      const element = document.querySelector(selector)
      if (element) observer.observe(element)
    }
    window.addEventListener('resize', resize)
    return () => { observer.disconnect(); window.removeEventListener('resize', resize) }
  }, [designOpen])
  const onReady = useCallback((url: string) => { setReadyUrl(url); markDisplayed(url) }, [markDisplayed])
  const onViewerError = useCallback((url: string, message: string) => setViewerError({ url, message }), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const failure = (logo && logoUnavailable ? 'The saved brand logo could not be opened. Replace or remove it in Edit Design.' : undefined) || error || (viewerError?.url === artifact?.url ? viewerError?.message : undefined)
  const ready = Boolean(artifact && artifact.url === readyUrl && !updating && !failure && !designSaving && !logoBusy && !storageError)
  const currentArtifact = useRef<typeof artifact>(undefined)
  currentArtifact.current = ready ? artifact : undefined
  useEffect(() => () => { currentArtifact.current = undefined }, [])
  function retryPreview() { setViewerError(undefined); setDownloadError(''); setReadyUrl(''); retry() }
  async function downloadBrief() {
    if (!artifact || !ready || exportLock.current) return
    exportLock.current = true; setExporting('pdf'); setToast(null); setDownloadError('')
    try {
      const { initiatePdfDownload } = await import('../features/pdf/exportBrief')
      if (currentArtifact.current?.url !== artifact.url) return
      initiatePdfDownload(artifact.url, artifact.fileName)
      setToast('pdf')
    } catch { setDownloadError('The download couldn’t be initiated. Please try again.') }
    finally { exportLock.current = false; setExporting(null) }
  }
  async function downloadPptx() {
    const snapshot = currentArtifact.current
    if (!snapshot || exportLock.current) return
    exportLock.current = true; setExporting('pptx'); setToast(null); setDownloadError('')
    try {
      const { generateBriefPptx } = await import('../features/pptx/exportBrief')
      if (currentArtifact.current !== snapshot) return
      const output = await generateBriefPptx(snapshot, imageUrl, logoUrl)
      // Any content/design/asset/save change invalidates this export attempt.
      if (currentArtifact.current !== snapshot) return
      const url = URL.createObjectURL(output.blob)
      try {
        const link = document.createElement('a'); link.href = url; link.download = output.fileName; document.body.append(link)
        try { link.click() } finally { link.remove() }
        setToast('pptx')
      } finally { setTimeout(() => URL.revokeObjectURL(url), 60_000) }
    } catch { if (currentArtifact.current === snapshot) setDownloadError('The PowerPoint export couldn’t be prepared. Please try Export PPTX again. Your saved brief is unchanged.') }
    finally { exportLock.current = false; setExporting(null) }
  }
  return <Page className="preview-page max-w-[1200px] py-4">
    <div className={"preview-design-layout" + (designOpen ? " is-design-open" : "")}><div className="preview-main">
    <div className="preview-heading"><Heading compact eyebrow="Preview & Export" title="Your creator brief." /></div>
    <section ref={workspace} style={{ '--preview-compact-height': workspaceHeight + 'px' } as CSSProperties} className="pdf-workspace mt-4" aria-label="PDF preview workspace" aria-busy={!ready && !failure}>
      <div className="pdf-toolbar">
        <p className="text-xs font-medium text-muted">9:16 · PDF{ready && artifact ? ' · Page 1 of ' + artifact.pageCount : ''}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button ref={designButton} type="button" className="ui-button ui-button-secondary ui-button-small" aria-expanded={designOpen} aria-controls="edit-design-panel" onClick={() => designOpen ? closeDesign() : setDesignOpen(true)}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1-2.5H17a4 4 0 0 0 4-4C21 6.8 17 3 12 3Z"/><circle cx="8" cy="9" r="1"/><circle cx="13" cy="7" r="1"/><circle cx="17" cy="10" r="1"/></svg>
            Edit Design
          </button>
        <label className="flex items-center gap-2 text-xs text-muted">Zoom
          <select className="rounded-lg border border-line bg-white px-2 py-2 text-ink" value={zoom} onChange={event => setZoom(['page', 'width'].includes(event.target.value) ? event.target.value as 'page' | 'width' : Number(event.target.value))}>
            <option value="page">Fit page</option><option value="width">Fit width</option>{typeof zoom === 'number' && ![.25, .5, .75, 1, 1.5, 2, 3, 4].includes(zoom) && <option value={zoom}>{Math.round(zoom * 100)}%</option>}
            <option value={.25}>25%</option><option value={.5}>50%</option><option value={.75}>75%</option><option value={1}>100%</option><option value={1.5}>150%</option><option value={2}>200%</option><option value={3}>300%</option><option value={4}>400%</option>
          </select>
        </label></div>
      </div>
      <div className="pdf-editor-body">
        <div className="pdf-canvas-area">
          {artifact && <p role="status" className="pdf-update-status">{storageError ? 'Design not saved. Retry Save above.' : logoBusy ? 'Saving logo…' : designSaving ? 'Saving design…' : updating || artifact.url !== readyUrl ? 'Updating preview…' : 'All changes saved'}</p>}
          {failure && <div className="pdf-render-error"><p role="alert" className="text-sm text-danger">{failure}</p><Button small onClick={retryPreview}>Retry</Button></div>}
          {!artifact && !failure && <p role="status" className="p-8 text-center text-sm text-muted">Preparing your preview...</p>}
          <div className="pdf-scroll" tabIndex={0} role="region" aria-label="9:16 PDF document. Use Zoom to enlarge and scroll to read." aria-describedby="pdf-navigation-help">
            {artifact && <Suspense fallback={null}><PdfViewer artifact={artifact} zoom={zoom} onZoom={setZoom} name={product.name} onReady={onReady} onError={onViewerError} /></Suspense>}
          </div>
        </div>
      </div>
    </section>
    </div>
    {designOpen && <DesignPanel design={settings} auto={automatic.auto} autoReady={automatic.ready} imageId={imageId} saving={designSaving} saveFailed={storageError} onChange={onDesignChange} onClose={closeDesign} brandLogo={{ logo, url: logoUrl, unavailable: logoUnavailable, busy: logoBusy, error: logoError, onUpload: onLogoUpload, onRemove: onLogoRemove }} />}
    </div>
    <p id="pdf-navigation-help" className="sr-only">Use Command or Control plus mouse wheel to zoom at the pointer. Hold Space and drag to pan. Without modifiers, scroll normally. The Zoom menu is keyboard accessible.</p>
    <div className="sr-only" role="document" aria-label="Creator brief text alternative">
      <h2>{product.brandName} {product.name}</h2><p>{product.description}</p>
      {[product.price, product.color, product.size, product.variants].filter(Boolean).map((value, index) => <p key={index}>{value}</p>)}
      <h3>Hooks</h3>{draft.hooks.map(item => <p key={item.id}>{item.text}</p>)}
      <h3>Selling Points and Talking Points</h3>{draft.talkingPoints.map(item => <div key={item.id}><h4>{item.sellingPoint}</h4><p>{item.talkingPoint}</p></div>)}
      {shootingReferences(product, draft).length > 0 && <section aria-label="Shooting Tips"><h3>Shooting Tips</h3>{shootingReferences(product, draft).map(item => <p key={item.id}>{item.title}{item.title && item.description ? ': ' : ''}{item.description}</p>)}</section>}
      <h3>Hashtags</h3><p>{product.hashtags}</p>
    </div>
    {downloadError && <p role="alert" className="mt-4 text-sm text-danger">{downloadError}</p>}
    <div ref={actions} className="preview-actions"><Button onClick={onEdit}>← Back to Editor</Button><div className="preview-export-buttons"><Button disabled={!ready || Boolean(exporting)} onClick={downloadPptx}>{exporting === 'pptx' ? 'Preparing PPTX…' : 'Export PPTX'}</Button><Button primary disabled={!ready || Boolean(exporting)} onClick={downloadBrief}>{exporting === 'pdf' ? 'Starting download…' : 'Export PDF'}</Button></div></div>
    {toast && <Toast title={toast === 'pptx' ? 'PPTX ready' : 'PDF ready'} message="Your download has been initiated." onDismiss={dismissToast} />}
  </Page>
}
