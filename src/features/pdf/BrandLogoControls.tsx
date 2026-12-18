import { useRef } from 'react'
import type { ImageReference } from '../brief/model'
import { Button } from '../../components/ui'
export interface BrandLogoControlsProps {
  logo?: ImageReference | null
  url?: string
  unavailable?: boolean
  busy: boolean
  error?: string
  onUpload: (file: File) => Promise<void>
  onRemove: () => void
}
export function BrandLogoControls({ logo, url, unavailable, busy, error, onUpload, onRemove }: BrandLogoControlsProps) {
  const input = useRef<HTMLInputElement>(null)
  return <section className="brand-logo-controls" aria-labelledby="brand-logo-heading">
    <div className="flex items-center justify-between gap-2"><h3 id="brand-logo-heading" className="text-sm font-semibold">Brand Logo</h3><span className="text-xs text-muted">Optional</span></div>
    <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" aria-label="Brand Logo file" onChange={event => {
      const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void onUpload(file)
    }} />
    {logo ? <div className="brand-logo-saved">
      <div className="brand-logo-thumbnail">{url ? <img src={url} alt="Uploaded brand logo" /> : <span className="text-xs text-muted">{unavailable ? 'Unavailable' : 'Opening logo…'}</span>}</div>
      <div className="min-w-0 flex-1"><p className="break-all text-xs leading-5">{logo.name}</p><div className="mt-2 flex flex-wrap gap-2">
        <Button small disabled={busy} onClick={() => input.current?.click()}>Replace Logo</Button><Button small variant="tertiary" onClick={onRemove}>Remove Logo</Button>
      </div></div>
    </div> : <button type="button" className="brand-logo-upload" disabled={busy} onClick={() => input.current?.click()}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" /></svg>
      <span>{busy ? 'Saving logo…' : 'Upload Brand Logo'}</span>
    </button>}
    <p className="mt-2 text-xs leading-5 text-muted">PNG, JPG or WebP. Transparent PNG recommended.</p>
    {busy && logo && <p role="status" className="mt-2 text-xs text-muted">Saving logo…</p>}
    {unavailable && <p role="alert" className="mt-2 text-xs text-danger">The saved logo could not be opened. Replace or remove it to continue.</p>}
    {error && <p role="alert" className="mt-2 text-xs leading-5 text-danger">{error}</p>}
  </section>
}
