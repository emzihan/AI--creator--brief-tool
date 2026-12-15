import { useEffect, useState } from 'react'
import type { BriefDraft, ProductInput } from '../brief/model'
import type { generateBriefPdf } from './exportBrief'

export type PdfArtifact = Awaited<ReturnType<typeof generateBriefPdf>> & { url: string }

type State = { source: string; artifact?: PdfArtifact; error?: string }
export function usePdfArtifact(product: ProductInput, draft: BriefDraft, imageUrl?: string, imageUnavailable?: boolean) {
  const source = JSON.stringify({ product, draft, imageUrl })
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState<State>()
  useEffect(() => {
    let active = true
    let url: string | undefined
    setState({ source })
    if (product.image && !imageUrl && !imageUnavailable) return () => { active = false }
    void import('./exportBrief').then(module => module.generateBriefPdf(product, draft, imageUrl)).then(result => {
      if (!active) return
      url = URL.createObjectURL(result.blob)
      setState({ source, artifact: { ...result, url } })
    }).catch(error => {
      if (active) setState({ source, error: error instanceof Error && error.name === 'BriefOverflowError'
        ? error.message : 'The PDF preview couldn’t be prepared. Please retry.' })
    })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [source, product, draft, imageUrl, imageUnavailable, retry])
  return { artifact: state?.source === source ? state.artifact : undefined,
    error: state?.source === source ? state.error : undefined,
    retry: () => setRetry(value => value + 1) }
}
