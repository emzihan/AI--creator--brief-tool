import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Toast } from '../components/Toast'
import { Actions, Button, Heading, Page } from '../components/ui'
import type { BriefDraft, ProductInput } from '../features/brief/model'
import { usePdfArtifact } from '../features/pdf/usePdfArtifact'

const PdfViewer = lazy(() => import('../components/PdfViewer').then(module => ({ default: module.PdfViewer })))

export function VisualPreview({ product, draft, imageUrl, imageUnavailable, onEdit }: { product: ProductInput; draft: BriefDraft; imageUrl?: string; imageUnavailable?: boolean; onEdit: () => void }) {
  const { artifact, error, retry } = usePdfArtifact(product, draft, imageUrl, imageUnavailable)
  const [readyUrl, setReadyUrl] = useState('')
  const [viewerError, setViewerError] = useState<{ url: string; message: string }>()
  const [downloadError, setDownloadError] = useState('')
  const [exporting, setExporting] = useState(false)
  const exportLock = useRef(false)
  const [toast, setToast] = useState(false)
  const [zoom, setZoom] = useState(1)
  const onReady = useCallback((url: string) => setReadyUrl(url), [])
  const onViewerError = useCallback((url: string, message: string) => setViewerError({ url, message }), [])
  const dismissToast = useCallback(() => setToast(false), [])
  const failure = error || (viewerError?.url === artifact?.url ? viewerError?.message : undefined)
  const ready = Boolean(artifact && artifact.url === readyUrl && !failure)
  const currentArtifact = useRef<typeof artifact>(undefined)
  currentArtifact.current = ready ? artifact : undefined
  useEffect(() => () => { currentArtifact.current = undefined }, [])
  function retryPreview() { setViewerError(undefined); setDownloadError(''); setReadyUrl(''); retry() }
  async function downloadBrief() {
    if (!artifact || !ready || exportLock.current) return
    exportLock.current = true; setExporting(true); setToast(false); setDownloadError('')
    try {
      const { initiatePdfDownload } = await import('../features/pdf/exportBrief')
      if (currentArtifact.current?.url !== artifact.url) return
      initiatePdfDownload(artifact.url, artifact.fileName)
      setToast(true)
    } catch { setDownloadError('The download couldn’t be initiated. Please try again.') }
    finally { exportLock.current = false; setExporting(false) }
  }
  return <Page className="max-w-[1200px] py-10">
    <Heading eyebrow="Preview & Export" title="Your creator brief.">Review your final brief before sharing it with creators.</Heading>
    <section className="pdf-workspace mt-7" aria-label="PDF preview workspace" aria-busy={!ready && !failure}>
      <div className="pdf-toolbar">
        <p className="text-xs font-medium text-muted">A4 · PDF{ready && artifact ? ' · Page 1 of ' + artifact.pageCount : ''}</p>
        <label className="flex items-center gap-2 text-xs text-muted">Zoom
          <select className="rounded-lg border border-line bg-white px-2 py-2 text-ink" value={zoom} onChange={event => setZoom(Number(event.target.value))}>
            <option value={1}>Fit width</option><option value={1.5}>150%</option><option value={2}>200%</option>
          </select>
        </label>
      </div>
      {failure ? <div className="mx-auto grid max-w-[560px] gap-4 px-5 py-12">
        <p role="alert" className="text-sm text-danger">{failure}</p>
        <div><Button onClick={retryPreview}>Retry</Button></div>
      </div> : <>
        {!ready && <p role="status" className="p-8 text-center text-sm text-muted">Preparing your preview...</p>}
        <div className="pdf-scroll" tabIndex={0} role="region" aria-label="A4 PDF document. Use Zoom to enlarge and scroll to read.">
          {artifact && <Suspense fallback={null}><PdfViewer artifact={artifact} zoom={zoom} name={product.name} onReady={onReady} onError={onViewerError} /></Suspense>}
        </div>
      </>}
    </section>
    <div className="sr-only" role="document" aria-label="Creator brief text alternative">
      <h2>{product.name}</h2><p>{product.description}</p>
      {[product.price, product.color, product.size, product.variants].filter(Boolean).map((value, index) => <p key={index}>{value}</p>)}
      <h3>Hooks</h3>{draft.hooks.map(item => <p key={item.id}>{item.text}</p>)}
      <h3>Selling Points and Talking Points</h3>{draft.talkingPoints.map(item => <div key={item.id}><h4>{item.sellingPoint}</h4><p>{item.talkingPoint}</p></div>)}
      {!product.referenceUrls.some(url => url.trim()) && draft.suggestions.map(item => <p key={item.id}>{item.title}: {item.description}</p>)}
      <h3>Brand Requirements</h3><p>{product.mustMention}</p><p>{product.hashtags}</p>
    </div>
    {downloadError && <p role="alert" className="mt-4 text-sm text-danger">{downloadError}</p>}
    <Actions><Button onClick={onEdit}>← Back to Editor</Button><Button primary disabled={!ready || exporting} onClick={downloadBrief}>{exporting ? 'Starting download…' : 'Export PDF'}</Button></Actions>
    {toast && <Toast title="PDF ready" message="Your download has been initiated." onDismiss={dismissToast} />}
  </Page>
}
