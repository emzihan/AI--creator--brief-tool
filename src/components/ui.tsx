import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function Button({ primary, small, className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; small?: boolean }) {
  return <button type={type} className={[
    'inline-flex shrink-0 items-center justify-center rounded-sm border font-medium transition-colors disabled:opacity-50',
    small ? 'min-h-8 px-3 text-[13px]' : 'min-h-11 px-5 text-sm',
    primary ? 'border-action bg-action text-white hover:bg-black' : 'border-control bg-white hover:bg-subtle',
    className,
  ].join(' ')} {...props} />
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main id="main-content" className={'mx-auto w-[calc(100%-40px)] md:w-[calc(100%-96px)] ' + className}>{children}</main>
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
  return <h2 className="text-[22px] leading-[27px] font-semibold text-black">{children}</h2>
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'border border-line bg-surface ' + className}>{children}</div>
}

export function Actions({ children, divided = false }: { children: ReactNode; divided?: boolean }) {
  return <div className={'flex flex-wrap items-center justify-between gap-3 ' + (divided ? 'border-t border-line pt-7' : '')}>{children}</div>
}

export function Field({ id, label, value, onChange, multiline, helper, required, error, disabled, type = 'text' }: {
  id?: string; label: string; value: string; onChange: (value: string) => void
  multiline?: boolean; helper?: string; required?: boolean; error?: string; disabled?: boolean; type?: 'text' | 'url'
}) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const props = {
    id: fieldId, value, required, disabled,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': helper || error ? fieldId + '-hint' : undefined,
  }
  const style = 'block w-full rounded-sm border border-control bg-white px-3 py-3 text-[14px] leading-[19px] aria-invalid:border-red-700'
  return <div className="grid gap-2">
    <label htmlFor={fieldId} className="text-sm leading-[17px] font-medium">{label}{required && ' *'}</label>
    {multiline
      ? <textarea {...props} className={style + ' min-h-[100px] resize-y'} onChange={event => onChange(event.target.value)} />
      : <input {...props} type={type} className={style + ' h-[45px]'} onChange={event => onChange(event.target.value)} />}
    {(error || helper) && <p id={fieldId + '-hint'} role={error ? 'alert' : undefined} className={'text-xs leading-[18px] ' + (error ? 'text-red-800' : 'text-muted')}>{error ?? helper}</p>}
  </div>
}
