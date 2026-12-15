import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { AppShell } from '../components/AppShell'
import { Button, Page } from '../components/ui'
import { Toast } from '../components/Toast'
import { useDialogAccessibility } from '../components/useDialogAccessibility'
import { Landing } from '../screens/Landing'
import { MyBriefs } from '../screens/MyBriefs'
import type { CurrentBrief } from '../features/brief/model'
import { deleteBrief, duplicateBrief, loadWorkspace, newBrief, saveBrief, sortedBriefs, validStage, workspaceKey, type SavedBrief, type Stage, type Workspace } from '../features/brief/workspace'

type WorkflowProps = { record: SavedBrief; onSave: (brief: CurrentBrief, stage: Stage) => Promise<void>; onHome: () => void; onLibrary: () => void; onNew: () => void }
export function WorkspaceApp({ Workflow }: { Workflow: ComponentType<WorkflowProps> }) {
  const [workspace, setWorkspace] = useState<Workspace>()
  const store = useRef<Workspace | undefined>(undefined)
  const [active, setActive] = useState<SavedBrief>()
  const [session, setSession] = useState(0)
  const activeRef = useRef<SavedBrief | undefined>(undefined)
  const [page, setPage] = useState<'landing' | 'briefs' | 'workflow'>('landing')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(0)
  const loadRevision = useRef(0)
  const [deleted, setDeleted] = useState(false)
  const [deleting, setDeleting] = useState<SavedBrief>()
  const deletion = useRef<HTMLDialogElement>(null)
  const unsaved = useRef<HTMLDialogElement>(null)
  useDialogAccessibility(deletion); useDialogAccessibility(unsaved)
  const pendingNavigation = useRef<(() => void) | undefined>(undefined)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const failed = useRef(false)
  const revisions = useRef(new Map<string, string>())
  const conflicted = useRef(false)
  function accept(value: Workspace) { store.current = value; setWorkspace(value) }
  function showError(failure: unknown) {
    const message = failure instanceof Error ? failure.message : 'Local storage is unavailable.'
    setError(failure instanceof Error && ['QuotaExceededError', 'SecurityError'].includes(failure.name)
      ? 'Browser storage is full or unavailable. Keep this tab open, free browser storage or allow local storage, then Retry Save. The last saved version is unchanged.' : message)
  }
  function changePage(next: 'landing' | 'briefs') {
    setPage(next); setActive(undefined); activeRef.current = undefined
    window.history.replaceState(null, '', next === 'landing' ? window.location.pathname + window.location.search : '#/briefs')
  }
  function open(record: SavedBrief, stage = record.stage) {
    record = store.current?.briefs.find(item => item.id === record.id) ?? record
    if (store.current?.briefs.some(item => item.id === record.id)) revisions.current.set(record.id, record.revision)
    else revisions.current.delete(record.id)
    const restored = { ...record, stage: validStage(record.brief, stage) }
    activeRef.current = restored; setActive(restored); setSession(value => value + 1); setPage('workflow')
    window.history.replaceState(null, '', '#/brief/' + restored.id + '/' + restored.stage)
  }
  async function reload() {
    const revision = ++loadRevision.current
    setBusy(true)
    try {
      const value = await loadWorkspace()
      if (revision !== loadRevision.current) return
      accept(value)
      failed.current = false; conflicted.current = false; setConflict(false); setError('')
      const hash = window.location.hash
      const match = hash.match(/^#\/brief\/([^/]+)\/([^/]+)$/)
      const record = match && value.briefs.find(item => item.id === match[1])
      if (record) open(record, match![2] as Stage)
      else if (hash === '#/briefs') changePage('briefs')
      else if (hash && !match && value.briefs.length) open(sortedBriefs(value.briefs)[0], hash.slice(2) as Stage)
      else changePage('landing')
    } catch (failure) { if (revision === loadRevision.current) showError(failure) }
    finally { if (revision === loadRevision.current) setBusy(false) }
  }
  useEffect(() => { void reload() }, [])
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if ((event.key === workspaceKey || event.key === null) && event.newValue !== JSON.stringify(store.current)) {
        conflicted.current = true; setConflict(true)
      }
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  const saveFor = useCallback((id: string, brief: CurrentBrief, stage: Stage) => {
    const record = store.current?.briefs.find(item => item.id === id) ?? (activeRef.current?.id === id ? activeRef.current : undefined)
    if (!record) return Promise.resolve()
    setSaving(value => value + 1)
    const work = queue.current.catch(() => {}).then(async () => {
      if (conflicted.current) throw new Error('Another tab changed the workspace. Reload before saving. Unsaved changes remain in this tab.')
      const current = store.current?.briefs.find(item => item.id === record.id) ?? record
      const value = await saveBrief({ ...current, brief, stage }, revisions.current.get(record.id))
      const saved = value.briefs.find(item => item.id === record.id)
      if (saved) revisions.current.set(record.id, saved.revision)
      accept(value); failed.current = false; setError('')
    }).catch(failure => { failed.current = true; showError(failure); throw failure }).finally(() => setSaving(value => value - 1))
    queue.current = work
    return work
  }, [])
  const onSave = useMemo(() => (brief: CurrentBrief, stage: Stage) => active ? saveFor(active.id, brief, stage) : Promise.resolve(), [active?.id, saveFor])
  function navigate(action: () => void) {
    if (conflicted.current) { setConflict(true); return }
    const proceed = () => {
      void queue.current.then(() => {
        if (failed.current) return
        action(); setError('')
      }).catch(showError)
    }
    if (document.querySelector('[data-unsaved=true]')) { pendingNavigation.current = proceed; unsaved.current?.showModal() }
    else proceed()
  }
  const home = () => navigate(() => changePage('landing'))
  const library = () => navigate(() => changePage('briefs'))
  const create = () => navigate(() => open(newBrief()))
  useEffect(() => {
    const hash = () => {
      const location = window.location.hash
      navigate(() => {
        const match = location.match(/^#\/brief\/([^/]+)\/([^/]+)$/)
        const record = match && store.current?.briefs.find(item => item.id === match[1])
        if (record) open(record, match![2] as Stage)
        else if (location === '#/briefs' || match) changePage('briefs')
        else if (location && activeRef.current) open(activeRef.current, 'input')
        else changePage('landing')
      })
    }
    const unload = (event: BeforeUnloadEvent) => { if (failed.current || document.querySelector('[data-unsaved=true]')) event.preventDefault() }
    window.addEventListener('hashchange', hash); window.addEventListener('beforeunload', unload)
    return () => { window.removeEventListener('hashchange', hash); window.removeEventListener('beforeunload', unload) }
  })
  async function duplicate(record: SavedBrief) {
    if (busy || conflict) return
    setBusy(true)
    try { const result = await duplicateBrief(record.id); accept(result.workspace); open(result.record) }
    catch (failure) { showError(failure) } finally { setBusy(false) }
  }
  async function remove() {
    if (!deleting || busy || conflict) return
    setBusy(true)
    try { const value = await deleteBrief(deleting.id, deleting.revision); accept(value); deletion.current?.close(); setDeleting(undefined); setDeleted(true); setError(''); changePage('briefs') }
    catch (failure) { showError(failure) } finally { setBusy(false) }
  }
  const latest = workspace && sortedBriefs(workspace.briefs)[0]
  if (!workspace) return <AppShell step={0} onHome={home} onLibrary={library}><Page className="max-w-[800px] py-12">
    <h1 className="text-2xl font-semibold">{error ? 'Your saved brief needs attention' : 'Opening your workspace…'}</h1>
    {error && <><p role="alert" className="my-5 text-sm text-danger">{error}</p><Button onClick={() => void reload()} disabled={busy}>Retry Restore</Button></>}
  </Page></AppShell>
  return <div data-saving={saving > 0}>
    {error && <div role="alert" className="mx-auto max-w-[1000px] px-5 py-4 text-sm text-danger">{error}</div>}
    {conflict && <div role="alert" className="mx-auto max-w-[1000px] p-5 text-sm text-danger">The workspace changed in another tab. Saving is paused to protect both versions. Copy any unsaved text before reloading. <Button small onClick={() => { setActive(undefined); activeRef.current = undefined; void reload() }}>Reload Workspace</Button></div>}
    {page === 'workflow' && active ? <Workflow key={active.id + ':' + session} record={active} onSave={onSave} onHome={home} onLibrary={library} onNew={create} />
      : <AppShell step={0} onHome={home} onLibrary={library}>
        {page === 'briefs' ? <MyBriefs briefs={workspace.briefs} onNew={create} onOpen={record => navigate(() => open(record))} onDuplicate={record => void duplicate(record)} onDelete={record => { setError(''); setDeleting(record); deletion.current?.showModal() }} />
          : <Landing onStart={create} onNew={create} onContinue={() => latest && navigate(() => open(latest))}
            summary={latest ? { name: latest.displayName, stage: { input: 'Product Input', editor: 'Edit Content', preview: 'Preview & Export' }[latest.stage], modified: new Date(latest.modifiedAt).toLocaleString() } : undefined} />}
      </AppShell>}
    <dialog ref={unsaved} aria-labelledby="unsaved-title" className="app-modal m-auto w-[calc(100%-32px)] max-w-[500px] border border-line bg-white p-6 sm:p-7">
      <h2 id="unsaved-title" className="text-2xl font-semibold">Discard unsaved edits?</h2><p className="mt-3 text-sm text-muted">Your saved brief is safe. Changes you have not saved in the editor will be discarded.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3"><Button autoFocus onClick={() => unsaved.current?.close()}>Cancel</Button><Button primary onClick={() => { unsaved.current?.close(); pendingNavigation.current?.() }}>Discard Changes</Button></div>
    </dialog>
    <dialog ref={deletion} aria-labelledby="delete-title" className="app-modal m-auto w-[calc(100%-32px)] max-w-[500px] border border-line bg-white p-6 sm:p-7">
      <h2 id="delete-title" className="text-2xl font-semibold">Delete this brief?</h2><p className="mt-3 text-sm text-muted wrap-anywhere">{deleting?.displayName} will be permanently deleted from this browser. This action cannot be undone.</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3"><Button autoFocus disabled={busy} onClick={() => deletion.current?.close()}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>Delete Brief</Button></div>
    </dialog>
    {deleted && <Toast title="Brief deleted" message="The brief was removed from this browser." onDismiss={() => setDeleted(false)} />}
  </div>
}
