import { useId, useState } from 'react'
import { Button, Field } from '../../components/ui'

export function EditableUnit({ label, savedTitle, savedText, busy, onSave, onRegenerate }: {
  label: string; savedTitle?: string; savedText: string; busy: boolean
  onSave: (text: string, title?: string) => void; onRegenerate: () => void
}) {
  const [title, setTitle] = useState(savedTitle ?? '')
  const [text, setText] = useState(savedText)
  const [validate, setValidate] = useState(false)
  const headingId = useId()
  const errorId = useId()
  const dirty = text !== savedText || title !== (savedTitle ?? '')
  const paired = savedTitle !== undefined
  return <div className="grid gap-3 border border-line p-[15px]" role="group" aria-label={label}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id={headingId} className="text-sm font-semibold">{label}</h3>
      <Button small disabled={dirty || busy} onClick={onRegenerate} aria-label={'Regenerate ' + label}>{busy ? 'Generating…' : '↻ Regenerate'}</Button>
    </div>
    {paired && <Field label={label + ' Selling Point'} disabled={busy} value={title} onChange={setTitle} error={validate && !title.trim() ? 'Enter a selling point.' : undefined} />}
    {paired ? <Field label={label + ' Talking Point'} multiline disabled={busy} value={text} onChange={setText}
      error={validate && !text.trim() ? 'Enter non-empty content.' : undefined} />
      : <div className="grid gap-2">
        <textarea aria-labelledby={headingId} disabled={busy} value={text} onChange={event => setText(event.target.value)}
          aria-invalid={validate && !text.trim() ? true : undefined}
          aria-describedby={validate && !text.trim() ? errorId : undefined}
          className="block w-full rounded-sm border border-control bg-white px-3 py-3 text-[14px] leading-[19px] aria-invalid:border-red-700 min-h-[100px] resize-y" />
        {validate && !text.trim() && <p id={errorId} role="alert" className="text-xs leading-[18px] text-red-800">Enter non-empty content.</p>}
      </div>}
    <div className="flex gap-2">
      <Button small primary disabled={!dirty || busy} onClick={() => {
        setValidate(true)
        if (!text.trim() || (paired && !title.trim())) return
        setText(text.trim())
        setTitle(title.trim())
        onSave(text.trim(), paired ? title.trim() : undefined)
        setValidate(false)
      }}>Save</Button>
      <Button small disabled={!dirty || busy} onClick={() => {
        setText(savedText); setTitle(savedTitle ?? ''); setValidate(false)
      }}>Cancel</Button>
      {dirty && <span className="self-center text-xs text-muted">Unsaved changes</span>}
    </div>
  </div>
}
