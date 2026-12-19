import { Button, Field } from './ui'
import type { ShootingTip } from '../features/brief/model'
import { blankShootingTip } from '../features/brief/shootingTips'
import { referenceError } from '../features/brief/validation'

export function ShootingTipFields({ cards, onChange, prefix, showErrors }: { cards: ShootingTip[]; onChange: (cards: ShootingTip[]) => void; prefix: string; showErrors: boolean }) {
  return <div className="grid gap-3 shooting-tip-fields">
    {cards.map((card, index) => <fieldset key={card.id} className="grid min-w-0 gap-3 rounded-lg border border-line p-4" aria-label={'Shooting Tip ' + String(index + 1).padStart(2, '0')}>
      <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-muted">SHOT {String(index + 1).padStart(2, '0')}</span><Button small variant="tertiary" aria-label={'Remove Shooting Tip ' + String(index + 1).padStart(2, '0')} onClick={() => onChange(cards.filter(c => c.id !== card.id))}>Remove</Button></div>
      <Field id={prefix + '-' + card.id} label="Reference Video URL (Optional)" type="url" value={card.url}
        error={showErrors ? referenceError(card.url) : undefined} onChange={url => onChange(cards.map(c => c.id === card.id ? { ...c, url } : c))} />
      <Field label="Shooting Tip (Optional)" multiline value={card.instruction} placeholder="Describe how the creator should film this shot..."
        onChange={instruction => onChange(cards.map(c => c.id === card.id ? { ...c, instruction } : c))} />
    </fieldset>)}
    <div><Button small onClick={() => onChange([...cards, blankShootingTip()])}>Add Shooting Tip</Button></div>
  </div>
}
