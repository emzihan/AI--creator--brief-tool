import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function Button({ primary, small, variant, className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; small?: boolean; variant?: 'secondary' | 'tertiary' | 'destructive' }) {
  return <button type={type} className={[
    'ui-button', small ? 'ui-button-small' : '',
    variant ? 'ui-button-' + variant : primary ? 'ui-button-primary' : 'ui-button-secondary', className,
  ].join(' ')} {...props} />
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main id="main-content" className={'page-container ' + className}>{children}</main>
}

export function Heading({ eyebrow, title, children, action, compact }: { eyebrow: string; title: string; children?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return <div className="flex flex-wrap items-center justify-between gap-5">
    <div className="grid gap-2.5">
      <p className="text-xs font-semibold tracking-[1px] text-muted uppercase">{eyebrow}</p>
      <h1 tabIndex={-1} className={'leading-tight font-semibold focus:outline-none ' + (compact ? 'text-2xl' : 'text-[32px]')}>{title}</h1>
      {children && <p className="text-[15px] leading-[23px] text-muted">{children}</p>}
    </div>
    {action}
  </div>
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-xl leading-7 font-semibold text-ink">{children}</h2>
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'ui-panel ' + className}>{children}</div>
}

export function Actions({ children, divided = false }: { children: ReactNode; divided?: boolean }) {
  return <div className={'action-bar ' + (divided ? 'action-bar-divided' : '')}>{children}</div>
}

export function Field({ id, label, value, onChange, multiline, helper, required, error, disabled, placeholder, type = 'text' }: {
  id?: string; label: string; value: string; onChange: (value: string) => void
  multiline?: boolean; helper?: string; required?: boolean; error?: string; disabled?: boolean; type?: 'text' | 'url'; placeholder?: string
}) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const props = {
    id: fieldId, value, required, disabled, placeholder,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': helper || error ? fieldId + '-hint' : undefined,
  }
  const style = 'ui-input'
  return <div className="grid gap-2">
    <label htmlFor={fieldId} className="text-sm leading-[17px] font-medium">{label}{required && ' *'}</label>
    {multiline
      ? <textarea {...props} className={style + ' min-h-[100px] resize-y'} onChange={event => onChange(event.target.value)} />
      : <input {...props} type={type} className={style + ' h-[45px]'} onChange={event => onChange(event.target.value)} />}
    {(error || helper) && <p id={fieldId + '-hint'} role={error ? 'alert' : undefined} className={'text-xs leading-[18px] ' + (error ? 'text-danger' : 'text-muted')}>{error ?? helper}</p>}
  </div>
}
