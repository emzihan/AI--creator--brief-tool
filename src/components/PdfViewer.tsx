import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions, TextLayer, type RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { usePdfNavigation } from '../features/pdf/usePdfNavigation'
import type { PdfArtifact } from '../features/pdf/usePdfArtifact'

GlobalWorkerOptions.workerSrc = workerUrl

type Link = { href: string; left: number; top: number; width: number; height: number }
export function PdfViewer({ artifact, zoom, onZoom, name, onReady, onError }: {
  artifact: PdfArtifact; zoom: 'page' | 'width' | number; onZoom: (zoom: number) => void; name: string; onReady: (url: string) => void; onError: (url: string, message: string) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const textContainer = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState({ width: 540, height: 960 })
  useEffect(() => {
    const parent = paper.current?.parentElement
    if (!parent) return
    const resize = () => {
      const style = getComputedStyle(parent)
      setAvailable({ width: Math.max(1, parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)),
        height: Math.max(1, parent.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) })
    }
    const observer = new ResizeObserver(resize); observer.observe(parent); resize()
    return () => observer.disconnect()
  }, [])
  const [links, setLinks] = useState<Link[]>([])
  const [rendered, setRendered] = useState(false)
  const [displayedUrl, setDisplayedUrl] = useState('')
  const width = zoom === 'page' ? Math.min(available.width, available.height * artifact.width / artifact.height) : zoom === 'width' ? available.width : artifact.width * zoom
  const renderScale = Math.max(2, Math.min(4, Math.ceil(width / artifact.width * window.devicePixelRatio)))
  useEffect(() => {
    let active = true
    setRendered(false)
    // PDF.js transfers its input buffer to the worker. Keep the export bytes intact.
    const task = getDocument({ data: artifact.bytes.slice() })
    let render: RenderTask | undefined
    let textLayer: TextLayer | undefined
    void task.promise.then(async pdf => {
      if (!active) return
      if (pdf.numPages !== 1) throw new Error('The brief must contain exactly one 9:16 page.')
      const page = await pdf.getPage(1)
      if (!active) return
      const viewport = page.getViewport({ scale: 1 })
      const ratio = viewport.width / viewport.height
      if (Math.abs(ratio - 9 / 16) > .001) throw new Error('The PDF page dimensions are invalid.')
      const element = document.createElement('canvas')
      const display = page.getViewport({ scale: renderScale })
      element.width = Math.ceil(display.width); element.height = Math.ceil(display.height)
      render = page.render({ canvas: element, viewport: display })
      await render.promise
      const annotations = await page.getAnnotations({ intent: 'display' })
      const text = document.createElement('div'); text.className = 'pdf-text-layer'
      text.style.setProperty('--total-scale-factor', '1')
      textLayer = new TextLayer({ textContentSource: await page.getTextContent(), container: text, viewport })
      await textLayer.render()
      if (!active) return
      const nextLinks = annotations.flatMap(annotation => {
        if (annotation.subtype !== 'Link' || !annotation.url || !Array.isArray(annotation.rect)) return []
        let url: URL
        try { url = new URL(annotation.url) } catch { return [] }
        if (!['https:', 'http:'].includes(url.protocol)) return []
        const [x1, y1] = viewport.convertToViewportPoint(annotation.rect[0], annotation.rect[1])
        const [x2, y2] = viewport.convertToViewportPoint(annotation.rect[2], annotation.rect[3])
        return [{ href: url.href, left: Math.min(x1, x2) / viewport.width * 100,
          top: Math.min(y1, y2) / viewport.height * 100, width: Math.abs(x2 - x1) / viewport.width * 100,
          height: Math.abs(y2 - y1) / viewport.height * 100 }]
      })
      const visible = canvas.current!
      const output = visible.getContext('2d')
      if (!output) throw new Error('The PDF canvas is unavailable.')
      if (visible.width !== element.width || visible.height !== element.height) { visible.width = element.width; visible.height = element.height }
      output.drawImage(element, 0, 0)
      textContainer.current?.replaceChildren(text)
      setLinks(nextLinks); setDisplayedUrl(artifact.url)
      setRendered(true); onReady(artifact.url)
    }).catch(() => { if (active) onError(artifact.url, 'The PDF viewer couldn’t display this brief. Please retry.') })
    return () => { active = false; render?.cancel(); textLayer?.cancel(); void task.destroy().catch(() => {}) }
  }, [artifact, renderScale, onReady, onError])
  usePdfNavigation(paper, width, artifact.width, onZoom)
  return <div ref={paper} className="pdf-paper" data-zoom={zoom} data-pdf-url={displayedUrl || artifact.url} data-rendered={rendered} style={{ width: width + 'px', aspectRatio: artifact.width / artifact.height }}>
    <canvas ref={canvas} role="img" aria-label={'Creator brief PDF for ' + name + '. Page 1 of ' + artifact.pageCount} className="block w-full" />
    <div ref={textContainer} className="pdf-text-container" aria-label="Selectable PDF text" style={{ width: artifact.width, height: artifact.height, transform: `scale(${width / artifact.width})` }} />
    {displayedUrl && <div className="pdf-links" aria-label="PDF reference links">{links.map((link, index) => <a key={index} href={link.href} target="_blank" rel="noopener noreferrer"
      aria-label={'Open reference video ' + String(index + 1).padStart(2, '0') + ' in a new tab'}
      style={{ position: 'absolute', left: link.left + '%', top: link.top + '%', width: link.width + '%', height: link.height + '%' }} />)}</div>}
  </div>
}
