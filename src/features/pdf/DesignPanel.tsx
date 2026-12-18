import { BrandLogoControls, type BrandLogoControlsProps } from './BrandLogoControls'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'
import { normalizeHex, type BriefDesign } from '../brief/design'
import type { AutoPalette } from './palette'

function ColorField({ color, index, onChange, onRemove }: { color: string; index: number; onChange: (color: string) => void; onRemove?: () => void }) {
  const label = ['Primary Color', 'Secondary Color', 'Accent Color'][index]
  const [hex, setHex] = useState(color), [error, setError] = useState(false)
  useEffect(() => { setHex(color); setError(false) }, [color])
  function commit() {
    const normalized = normalizeHex(hex)
    setError(!normalized)
    if (normalized) { setHex(normalized); onChange(normalized) }
  }
  return <div className="design-color-editor" role="group" aria-label={label + ' editor'}>
    <label className="design-picker" title={'Choose ' + label.toLowerCase()}>
      <input aria-label={'Choose ' + label.toLowerCase()} type="color" value={color} onChange={event => onChange(event.target.value.toUpperCase())} />
    </label>
    <div className="min-w-0 flex-1"><label htmlFor={'design-hex-' + index} className="block text-xs font-medium">{label} HEX</label>
      <input id={'design-hex-' + index} aria-label={label + ' HEX'} aria-invalid={error || undefined} aria-describedby={error ? 'design-hex-error-' + index : undefined}
        className="design-hex" value={hex} spellCheck={false} maxLength={7}
        onChange={event => { const value = event.target.value; setHex(value); setError(false); if (/^#?[\da-f]{6}$/i.test(value)) onChange(normalizeHex(value)!) }}
        onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); commit() } }} />
      {error && <p id={'design-hex-error-' + index} role="alert" className="mt-1 text-xs text-danger">Use a 3- or 6-digit HEX color.</p>}
    </div>
    {onRemove && <Button small variant="tertiary" aria-label={'Remove ' + label.toLowerCase()} onClick={onRemove}>×</Button>}
  </div>
}
export function DesignPanel({ design, auto, autoReady, imageId, saving, saveFailed, onChange, onClose, brandLogo }: {
  brandLogo: BrandLogoControlsProps
  design: BriefDesign; auto: AutoPalette; autoReady: boolean; imageId: string | null; saving: boolean; saveFailed: boolean; onChange: (design: BriefDesign) => void; onClose: () => void
}) {
  const [editing, setEditing] = useState<number | null>(null)
  const swatches = useRef<(HTMLButtonElement | null)[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const colors = design.mode === 'manual' ? design.colors : autoReady ? auto.colors : design.colors
  function manual(next: string[]) { onChange({ ...design, mode: 'manual', colors: next, imageId }) }
  return <aside id="edit-design-panel" aria-label="Edit Design" className="design-panel" onKeyDown={event => {
    if (event.key === 'Escape' && editing !== null) { event.stopPropagation(); setEditing(null); swatches.current[editing]?.focus() }
  }}>
    <header className="design-panel-header"><h2 ref={heading} tabIndex={-1} className="text-base font-semibold outline-none">Edit Design</h2><Button small variant="tertiary" aria-label="Close Edit Design" onClick={onClose}>×</Button></header>
    <div className="design-panel-content">
      <section aria-labelledby="design-palette-title"><div className="flex items-center justify-between gap-2"><h3 id="design-palette-title" className="text-sm font-semibold">Color Palette</h3>
        <Button small variant="tertiary" disabled={!autoReady} onClick={() => { setEditing(null); onChange({ ...design, mode: 'auto', colors: [...auto.colors], imageId }) }}>Reset to Auto</Button></div>
        <p className="mt-1 text-xs text-muted">{design.mode === 'manual' ? 'Customized' : 'Automatic'} · Select a color to edit.</p>
        <div className="design-swatch-grid">{colors.map((color, index) => <button key={index} ref={el => { swatches.current[index] = el }} type="button"
          className="design-swatch-control" aria-label={'Edit ' + ['primary', 'secondary', 'accent'][index] + ' color'} aria-expanded={editing === index} aria-controls="design-color-editor"
          onClick={() => setEditing(editing === index ? null : index)}>
          <span className="design-swatch" style={{ backgroundColor: color }} /><span>{['Primary', 'Secondary', 'Accent'][index]}</span>
        </button>)}
        <div className="design-swatch-control" aria-label="Base Color: #FFFFFF · Fixed"><span className="design-swatch design-base" /><span>Base</span></div>
        </div>
        {editing !== null && colors[editing] && <div id="design-color-editor"><ColorField key={editing} color={colors[editing]} index={editing}
          onChange={next => manual(colors.map((value, position) => position === editing ? next : value))}
          onRemove={editing > 0 ? () => { manual(colors.filter((_, position) => position !== editing)); setEditing(null); swatches.current[0]?.focus() } : undefined} /></div>}
        {colors.length < 3 && <Button small variant="tertiary" className="design-add-color" onClick={() => { manual([...colors, auto.colors.find(color => !colors.includes(color)) ?? '#8A94A6']); setEditing(colors.length) }}>+ Add Color</Button>}
        {!autoReady && <p className="mt-2 text-xs text-muted">Reading product colors…</p>}
        {autoReady && auto.fallback && <p className="mt-2 text-xs leading-5 text-muted">A neutral palette is available when product colors can’t be determined.</p>}
      </section>
      <section className="design-softness"><div className="flex items-center justify-between"><label htmlFor="design-softness" className="text-sm font-semibold">Background Softness</label><output htmlFor="design-softness" className="text-xs text-muted">{design.softness}%</output></div>
        <input id="design-softness" type="range" className="mt-4 w-full accent-ink" min={40} max={90} step={5} value={design.softness}
          onChange={event => onChange({ ...design, colors: [...colors], softness: Number(event.target.value), imageId })} />
        <div className="mt-1 flex justify-between text-xs text-muted"><span>Rich</span><span>Soft</span></div>
        <p className="mt-3 text-xs leading-5 text-muted">More white creates softer backgrounds. Readable text contrast is protected.</p>
      </section>
      <BrandLogoControls {...brandLogo} />
    </div>
    <footer className="design-panel-footer"><span aria-live="polite" className="text-xs text-muted">{saveFailed ? 'Not saved. Retry Save above.' : saving ? 'Saving…' : 'Saved locally'}</span><Button primary className="w-full" onClick={onClose}>Done</Button></footer>
  </aside>
}
