import { useEffect, useState } from 'react'

/** Dev-only status from the backend, never inferred from frontend environment values. */
export function DevelopmentProvider() {
  const [label, setLabel] = useState('Checking backend…')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/development/provider', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Unavailable')
      const data: unknown = await response.json()
      if (typeof data !== 'object' || data === null || !('provider' in data) || !('readiness' in data)) throw new Error('Invalid')
      if (data.provider === 'mock' && data.readiness === 'ready') setLabel('Dev · Mock generation')
      else if (data.provider === 'openrouter' && data.readiness === 'infrastructure-only') setLabel('Dev · OpenRouter infrastructure only · generation unavailable')
      else throw new Error('Invalid')
    }).catch(() => { if (!controller.signal.aborted) setLabel('Dev · Backend status unavailable') })
    return () => controller.abort()
  }, [])
  return <span className="text-xs text-slate-500" role="status">{label}</span>
}
