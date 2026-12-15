import { useEffect, useId, useRef, useState } from 'react'
import { Button, Field } from '../../components/ui'

export function EditableUnit({ label, savedTitle, savedText, busy, error, persistenceError, onSave, onRegenerate }: {
  label: string; savedTitle?: string; savedText: string; busy: boolean; error?: string; persistenceError?: boolean
  onSave: (text: string, title?: string) => void; onRegenerate: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(savedTitle ?? '')
  const [text, setText] = useState(savedText)
  const [validate, setValidate] = useState(false)
  const [status, setStatus] = useState('')
  const localSave = useRef(false)
  const previous = useRef({ savedTitle, savedText })
  const headingId = useId()
  const errorId = useId()
  const dirty = text !== savedText || title !== (savedTitle ?? '')
  const paired = savedTitle !== undefined
  useEffect(() => {
    if (previous.current.savedText === savedText && previous.current.savedTitle === savedTitle) return
    previous.current = { savedTitle, savedText }
    setText(savedText); setTitle(savedTitle ?? ''); setEditing(false); setValidate(false)
    setStatus(localSave.current ? 'Saved' : 'New version applied')
    localSave.current = false
  }, [savedText, savedTitle])
  useEffect(() => {
    if (editing) document.getElementById(headingId + (paired ? '-title' : '-text'))?.focus()
  }, [editing, headingId, paired])
  function finishEditing() {
    setEditing(false); setValidate(false)
    requestAnimationFrame(() => document.getElementById(headingId + '-edit')?.focus({ preventScroll: true }))
  }
  return <div className={'ui-panel editor-unit grid ' + (paired ? 'editor-unit-pair gap-3 p-4 sm:p-5' : 'editor-unit-hook gap-4 p-5 sm:p-6')} role="group" aria-label={label} aria-busy={busy} data-unsaved={editing && dirty ? true : undefined}>
    <div className={'flex flex-wrap items-center justify-between gap-2 ' + (paired ? 'border-b border-line pb-3' : '')}>
      <h3 id={headingId} className="text-sm font-semibold text-muted">{paired ? label.replace(/^Pair (\d+)$/, (_, number: string) => 'POINT ' + number.padStart(2, '0')) : label}</h3>
      <div className="flex gap-1">
        {!editing && <Button id={headingId + '-edit'} small variant="tertiary" disabled={busy} aria-label={'Edit ' + label}
          onClick={() => { setText(savedText); setTitle(savedTitle ?? ''); setStatus(''); setEditing(true) }}>Edit</Button>}
        <Button small variant="tertiary" disabled={dirty || busy} onClick={onRegenerate} aria-label={'Regenerate ' + label}>{busy ? 'Generating…' : '↻ Regenerate'}</Button>
      </div>
    </div>
    {editing ? <>
      {paired ? <div className="point-split">
        <div className="point-selling"><Field id={headingId + '-title'} label={label + ' Selling Point'} multiline disabled={busy} value={title} onChange={setTitle} error={validate && !title.trim() ? 'Enter a selling point.' : undefined} /></div>
        <div className="point-talking"><Field id={headingId + '-text'} label={label + ' Talking Point'} multiline disabled={busy} value={text} onChange={setText}
          error={validate && !text.trim() ? 'Enter non-empty content.' : undefined} /></div>
      </div>        : <div className="grid gap-2">
          <textarea id={headingId + '-text'} aria-labelledby={headingId} disabled={busy} value={text} onChange={event => setText(event.target.value)}
            aria-invalid={validate && !text.trim() ? true : undefined} aria-describedby={validate && !text.trim() ? errorId : undefined}
            className="ui-input min-h-[100px] resize-y" />
          {validate && !text.trim() && <p id={errorId} role="alert" className="text-xs text-danger">Enter non-empty content.</p>}
        </div>}
      <div className="flex flex-wrap items-center gap-2">
        <Button small primary disabled={!dirty || busy} onClick={() => {
          setValidate(true)
          if (!text.trim() || (paired && !title.trim())) return
          localSave.current = text.trim() !== savedText || (paired && title.trim() !== savedTitle)
          onSave(text.trim(), paired ? title.trim() : undefined)
          setText(text.trim()); setTitle(title.trim()); setStatus('Saved'); finishEditing()
        }}>Save</Button>
        <Button small disabled={busy} onClick={() => { setText(savedText); setTitle(savedTitle ?? ''); finishEditing() }}>Cancel</Button>
        {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
      </div>
    </> : paired ? <dl className="point-split">
      <div className="point-selling"><dt className="text-xs font-medium text-teal">Selling Point</dt><dd className="mt-1 font-semibold whitespace-pre-wrap wrap-anywhere">{savedTitle}</dd></div>
      <div className="point-talking"><dt className="text-xs font-medium text-muted">Talking Point</dt><dd className="mt-1 text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere">{savedText}</dd></div>
    </dl> : <p className="text-base leading-7 whitespace-pre-wrap wrap-anywhere">{savedText}</p>}
    {busy && <p role="status" className="text-xs text-teal">Creating an alternative for this item…</p>}
    {error && <p role="alert" className="rounded-lg bg-soft-pink p-3 text-sm text-danger">{error}</p>}
    {status && (persistenceError ? <p role="alert" className="text-xs text-danger">Changes are in this tab but could not be saved to browser storage. Use Retry Save above.</p> : <p role="status" className="text-xs text-teal">✓ {status}</p>)}
  </div>
}
