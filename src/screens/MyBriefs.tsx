import { useEffect, useRef, useState } from 'react'
import { Button, Heading, Page } from '../components/ui'
import { readImage } from '../features/brief/storage'
import { briefStatus, sortedBriefs, type SavedBrief } from '../features/brief/workspace'

function Thumbnail({ record }: { record: SavedBrief }) {
  const id = record.brief.product.image?.id
  const [image, setImage] = useState<{ id: string; url: string }>()
  useEffect(() => {
    if (!id) return
    let active = true, url: string | undefined
    void readImage(id).then(blob => { if (active && blob) { url = URL.createObjectURL(blob); setImage({ id, url }) } }).catch(() => {})
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [id])
  return image?.id === id && image ? <img src={image.url} alt="" className="size-12 shrink-0 rounded-lg bg-subtle object-contain" />
    : <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-lg bg-subtle text-2xl text-muted">▤</span>
}
function BriefMenu({ record, onOpen, onDuplicate, onDelete }: { record: SavedBrief; onOpen: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    wrapper.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const close = (event: PointerEvent) => { if (!wrapper.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  function dismiss() { setOpen(false); trigger.current?.focus() }
  return <div ref={wrapper} className="relative shrink-0" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <button ref={trigger} type="button" aria-label={'Actions for ' + record.displayName} aria-haspopup="menu" aria-expanded={open}
      className="ui-button ui-button-tertiary ui-button-small" onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true) } }}>•••</button>
    {open && <div role="menu" aria-label={'Brief actions for ' + record.displayName} className="brief-menu" onKeyDown={event => {
      const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]')]
      const index = items.indexOf(document.activeElement as HTMLElement)
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault(); items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
      } else if (event.key === 'Escape') { event.preventDefault(); dismiss() }
    }}>
      {[['Open Brief', onOpen], ['Duplicate', onDuplicate], ['Delete', onDelete]].map(([label, action]) => <button key={label as string} type="button" role="menuitem" className={'block w-full rounded-lg px-4 py-2 text-left text-sm hover:bg-subtle ' + (label === 'Delete' ? 'text-danger' : '')}
        onClick={() => { dismiss(); (action as () => void)() }}>{label as string}</button>)}
    </div>}
  </div>
}
export function MyBriefs({ briefs, onNew, onOpen, onDuplicate, onDelete }: { briefs: SavedBrief[]; onNew: () => void; onOpen: (record: SavedBrief) => void; onDuplicate: (record: SavedBrief) => void; onDelete: (record: SavedBrief) => void }) {
  return <Page className="max-w-[1000px] py-10">
    <Heading eyebrow="Your workspace" title="My Briefs" action={<Button primary onClick={onNew}>New Brief</Button>}>Manage and revisit your creator briefs.</Heading>
    <p className="mt-5 text-[13px] text-muted">Your briefs are saved locally in this browser. Clearing browser data may remove them.</p>
    {briefs.length ? <>
      <div className="mt-8 mb-4 flex flex-wrap justify-between gap-2 text-sm text-muted"><p>{briefs.length} {briefs.length === 1 ? 'Brief' : 'Briefs'}</p><p>Recently edited ↓</p></div>
      <ul className="ui-panel divide-y divide-line">{sortedBriefs(briefs).map(record => <li key={record.id} className="flex items-center gap-3 p-4 sm:gap-5 sm:p-5">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-5" aria-label={'Open Brief: ' + record.displayName} onClick={() => onOpen(record)}>
          <Thumbnail record={record} />
          <span className="grid min-w-0 flex-1 gap-1"><span className="font-semibold wrap-anywhere">{record.displayName}</span>
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted"><span className="text-teal">{briefStatus(record)}</span><span>Last edited {new Date(record.modifiedAt).toLocaleString()}</span></span>
          </span><span className="hidden shrink-0 text-sm text-muted sm:block">Open Brief →</span>
        </button>
        <BriefMenu record={record} onOpen={() => onOpen(record)} onDuplicate={() => onDuplicate(record)} onDelete={() => onDelete(record)} />
      </li>)}</ul>
    </> : <div className="ui-panel mt-8 grid justify-items-center gap-4 px-5 py-16 text-center"><span aria-hidden="true" className="text-4xl text-teal">▤</span>
      <h2 className="text-xl font-semibold">No briefs yet</h2><p className="text-sm text-muted">Create your first creator brief to get started.</p><Button primary onClick={onNew}>Create New Brief</Button>
    </div>}
  </Page>
}
