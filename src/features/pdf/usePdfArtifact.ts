import { useCallback, useEffect, useRef, useState } from 'react'
import type { BriefDraft, ImageReference, ProductInput } from '../brief/model'
import { semanticDesign, type BriefDesign } from '../brief/design'
import type { generateBriefPdf } from './exportBrief'

export type PdfArtifact = Awaited<ReturnType<typeof generateBriefPdf>> & { url: string }
type State = { source: string; artifact?: PdfArtifact; error?: string }
export function usePdfArtifact(product: ProductInput, draft: BriefDraft, imageUrl?: string, imageUnavailable?: boolean, design?: BriefDesign, logo?: ImageReference | null, logoUrl?: string, logoUnavailable?: boolean) {
  const source = JSON.stringify({ product, draft, imageUrl, design: semanticDesign(design), logo, logoUrl })
  const latest = useRef({ product, draft, imageUrl, design, logoUrl }); latest.current = { product, draft, imageUrl, design, logoUrl }
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState<State>()
  const [pending, setPending] = useState(true)
  const urls = useRef(new Set<string>()), displayed = useRef(''), candidate = useRef('')
  const markDisplayed = useCallback((url: string) => {
    if (candidate.current !== url) return
    displayed.current = url
    for (const old of urls.current) if (old !== url) { URL.revokeObjectURL(old); urls.current.delete(old) }
  }, [])
  useEffect(() => () => { for (const url of urls.current) URL.revokeObjectURL(url); urls.current.clear() }, [])
  const started = useRef(false)
  useEffect(() => {
    let active = true
    setPending(true)
    setState(previous => previous ? { ...previous, error: undefined } : previous)
    if (product.image && !imageUrl && !imageUnavailable) return () => { active = false }
    if (logo && !logoUrl && !logoUnavailable) return () => { active = false }
    const input = latest.current
    const timer = setTimeout(() => {
      started.current = true
      void import('./exportBrief').then(module => module.generateBriefPdf(input.product, input.draft, input.imageUrl, input.design, input.logoUrl)).then(result => {
        if (!active) return
        const url = URL.createObjectURL(result.blob)
        for (const old of urls.current) if (old !== displayed.current) { URL.revokeObjectURL(old); urls.current.delete(old) }
        urls.current.add(url); candidate.current = url
        setState({ source, artifact: { ...result, url } }); setPending(false)
      }).catch(error => {
        if (!active) return
        setState(previous => ({ source, artifact: previous?.artifact, error: error instanceof Error && ['BriefOverflowError', 'PdfFontError', 'ShootingTipValidationError'].includes(error.name)
          ? error.message : 'The PDF preview couldn’t be prepared. Please retry.' }))
        setPending(false)
      })
    }, started.current ? 240 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [source, imageUnavailable, logoUnavailable, retry])
  return { artifact: state?.artifact, updating: pending || state?.source !== source,
    error: state?.source === source ? state.error : undefined, markDisplayed,
    retry: () => setRetry(value => value + 1) }
}
