import { useEffect, useId, useRef } from 'react'
import { Button } from '../../components/ui'
import type { ItemGroup } from './model'

export function ItemComparison({ group, index, current, suggestion, onKeep, onUse }: {
  group: ItemGroup; index: number; current: { title?: string; text: string }; suggestion: { title?: string; text: string }; onKeep: () => void; onUse: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const keep = useRef(onKeep)
  keep.current = onKeep
  const titleId = useId()
  const descriptionId = useId()
  useEffect(() => {
    const element = dialog.current!
    const triggerLabel = 'Regenerate ' + (group === 'hooks' ? 'Hook option ' : 'Pair ') + (index + 1)
    const focused = document.querySelector<HTMLElement>('[aria-label="' + triggerLabel + '"]') ?? document.activeElement as HTMLElement | null
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.body.style.overflow = scroll
      if (focused?.isConnected) focused.focus({ preventScroll: true })
    }
  }, [])
  const label = (group === 'hooks' ? 'Hook option ' : 'Selling point pair ') + (index + 1)
  return <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId} className="comparison-modal m-auto w-[calc(100%-32px)] max-w-[800px] border border-line bg-white p-5 text-ink sm:p-7"
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length)
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }}
    onCancel={event => { event.preventDefault(); keep.current() }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const box = event.currentTarget.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) keep.current()
    }}>
    <div className="flex items-start justify-between gap-4">
      <div><h2 id={titleId} className="text-2xl font-semibold">Compare versions</h2><p id={descriptionId} className="mt-2 text-sm text-muted">{label} · Choose the version you want to keep.</p></div>
      <Button autoFocus small variant="tertiary" aria-label="Close comparison" onClick={onKeep}>✕</Button>
    </div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {[{ label: 'Current Version', version: current }, { label: 'New Suggestion', version: suggestion }].map(({ label: heading, version }, position) =>
        <section key={heading} className={'min-w-0 rounded-xl p-5 ' + (position ? 'bg-soft-cyan' : 'bg-subtle')}>
          <h3 className="mb-5 text-sm font-semibold">{heading}</h3>
          {group === 'talkingPoints' ? <dl className="grid gap-4">
            <div><dt className="text-xs font-medium text-teal">Selling Point</dt><dd className="mt-1 font-semibold whitespace-pre-wrap wrap-anywhere">{version.title}</dd></div>
            <div><dt className="text-xs font-medium text-muted">Talking Point</dt><dd className="mt-1 text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{version.text}</dd></div>
          </dl> : <p className="text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere">{version.text}</p>}
        </section>)}
    </div>
    <div className="mt-6 flex flex-wrap justify-between gap-3"><Button onClick={onKeep}>Keep Current</Button><Button primary onClick={onUse}>Use New</Button></div>
  </dialog>
}
