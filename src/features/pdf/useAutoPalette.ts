import { useEffect, useState } from 'react'
import { getProductAppearance } from './productAppearance'
import { neutralPalette, type AutoPalette } from './palette'
export function useAutoPalette(imageId: string | null, imageUrl?: string, imageUnavailable?: boolean) {
  const key = JSON.stringify([imageId, imageUrl, imageUnavailable])
  const [state, setState] = useState<{ key: string; auto: AutoPalette }>()
  useEffect(() => {
    let active = true
    if (imageId && !imageUrl && !imageUnavailable) return
    void getProductAppearance(imageUrl).then(result => { if (active) setState({ key, auto: result.auto }) })
      .catch(() => { if (active) setState({ key, auto: neutralPalette() }) })
    return () => { active = false }
  }, [key, imageId, imageUrl, imageUnavailable])
  return { auto: state?.key === key ? state.auto : neutralPalette(), ready: state?.key === key }
}
