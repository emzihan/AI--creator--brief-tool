import { imageAssetIds } from './assets.ts'
import { semanticDesign } from './design.ts'
import { initialBrief, type CurrentBrief } from './model.ts'
import { hasMeaningfulDraft } from './navigation.ts'
import { parseBriefSnapshot, readCurrentBrief, removeImage } from './storage.ts'
import { sellingPoints } from '../../../shared/aiContracts.ts'

export const workspaceKey = 'creator-brief.workspace'
export type Stage = 'input' | 'editor' | 'preview'
export interface SavedBrief { id: string; displayName: string; createdAt: string; modifiedAt: string; stage: Stage; revision: string; brief: CurrentBrief }
export interface Workspace { version: 1; revision: string; briefs: SavedBrief[] }
const stamp = () => new Date().toISOString()
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
export function validStage(brief: CurrentBrief, stage: string): Stage {
  const valid = brief.product.name.trim() && brief.product.description.trim() && sellingPoints(brief.product.keywords).length
    && brief.draft?.hooks.length === 3 && brief.draft.talkingPoints.length === 3
    && brief.draft.hooks.every(item => item.text.trim()) && brief.draft.talkingPoints.every(item => item.sellingPoint.trim() && item.talkingPoint.trim())
  return valid && stage === 'preview' ? 'preview' : valid && stage === 'editor' ? 'editor' : 'input'
}
export function briefStatus(record: SavedBrief) { return validStage(record.brief, 'editor') !== 'editor' ? 'Draft' : record.stage === 'preview' ? 'Ready to export' : 'In progress' }
export function sortedBriefs(briefs: SavedBrief[]) { return [...briefs].sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt) || a.id.localeCompare(b.id)) }
export function newBrief(): SavedBrief { const now = stamp(); return { id: crypto.randomUUID(), displayName: 'Untitled brief', createdAt: now, modifiedAt: now, stage: 'input', revision: crypto.randomUUID(), brief: structuredClone(initialBrief) } }
export function parseWorkspace(raw: string): Workspace {
  const data: unknown = JSON.parse(raw)
  if (!object(data) || data.version !== 1 || typeof data.revision !== 'string' || !data.revision.trim() || !Array.isArray(data.briefs)) throw new Error('Your saved workspace needs recovery. Its original data has been preserved.')
  const ids = new Set<string>()
  const briefs = data.briefs.map((value): SavedBrief => {
    if (!object(value) || !['id', 'revision', 'displayName', 'createdAt', 'modifiedAt'].every(key => typeof value[key] === 'string' && (value[key] as string).trim())
      || !['input', 'editor', 'preview'].includes(value.stage as string) || !Number.isFinite(Date.parse(value.createdAt as string)) || !Number.isFinite(Date.parse(value.modifiedAt as string))
      || ids.has(value.id as string)) throw new Error('A saved brief is invalid. The original workspace is preserved. Restore browser storage or use your recovery copy.')
    ids.add(value.id as string)
    const parsed = parseBriefSnapshot(JSON.stringify({ brief: value.brief, screen: value.stage }))
    if (parsed.blocked) throw new Error('A saved brief is invalid. The original workspace is preserved.')
    return { ...value, brief: parsed.brief, stage: validStage(parsed.brief, value.stage as string) } as unknown as SavedBrief
  })
  return { version: 1, revision: data.revision, briefs }
}
async function locked<T>(work: () => Promise<T> | T): Promise<T> {
  if (!navigator.locks) throw new Error('Safe local saving needs a browser with Web Locks support. Use a current browser on HTTPS or localhost. Your data is unchanged.')
  return navigator.locks.request(workspaceKey, work)
}
function write(workspace: Workspace) {
  const raw = JSON.stringify(workspace)
  parseWorkspace(raw)
  localStorage.setItem(workspaceKey, raw)
  if (localStorage.getItem(workspaceKey) !== raw) throw new Error('The workspace changed during saving. Reload to recover the saved version.')
  return parseWorkspace(raw)
}
export async function loadWorkspace(): Promise<Workspace> {
  return locked(() => {
    const raw = localStorage.getItem(workspaceKey)
    if (raw !== null) return parseWorkspace(raw)
    const legacy = readCurrentBrief()
    if (legacy.blocked) throw new Error('Your saved brief needs attention. The original single-draft snapshot is preserved. Repair it or restore a valid browser backup, then Retry Restore.')
    const workspace: Workspace = { version: 1, revision: crypto.randomUUID(), briefs: [] }
    if (hasMeaningfulDraft(legacy.brief)) {
      const record = newBrief()
      workspace.briefs.push({ ...record, displayName: legacy.brief.product.name.trim() || 'Untitled brief', brief: legacy.brief, stage: validStage(legacy.brief, legacy.screen) })
    }
    // One atomic envelope write; a failed/interrupted write is retried without duplicating migration.
    // The legacy snapshot and image blobs are deliberately retained as a recovery source.
    return write(workspace)
  })
}
function currentWorkspace() { const raw = localStorage.getItem(workspaceKey); if (raw === null) throw new Error('The workspace was removed in another tab. Reload before saving.'); return parseWorkspace(raw) }
export async function saveBrief(record: SavedBrief, expected: string | undefined): Promise<Workspace> {
  return locked(async () => {
    const workspace = currentWorkspace()
    const previous = workspace.briefs.find(item => item.id === record.id)
    if (previous?.revision !== expected) throw new Error('This brief changed in another tab. Reload the workspace before saving to avoid overwriting it.')
    // Compare canonical snapshots on both sides. Adding the optional cards field
    // during migration is not a user edit, including on preview-only saves.
    const restored = parseBriefSnapshot(JSON.stringify({ brief: record.brief, screen: record.stage }))
    if (restored.blocked) throw new Error('This brief is invalid. The original workspace is preserved.')
    record = { ...record, brief: restored.brief }
    if (!previous && !hasMeaningfulDraft(record.brief)) return workspace
    const serializedChanged = !previous || JSON.stringify(previous.brief) !== JSON.stringify(record.brief)
    const semantic = (brief: CurrentBrief) => JSON.stringify({ ...brief, design: semanticDesign(brief.design) })
    const changed = !previous || semantic(previous.brief) !== semantic(record.brief)
    const stage = validStage(record.brief, record.stage)
    if (previous && !serializedChanged && stage === previous.stage) return workspace
    const displayName = !previous || previous.displayName === previous.brief.product.name.trim() || previous.displayName === 'Untitled brief'
      ? record.brief.product.name.trim() || 'Untitled brief' : previous.displayName
    const next = { ...record, displayName, stage, modifiedAt: changed ? new Date(Math.max(Date.now(), previous ? Date.parse(previous.modifiedAt) + 1 : Date.parse(record.createdAt))).toISOString() : previous!.modifiedAt, revision: crypto.randomUUID() }
    workspace.briefs = previous ? workspace.briefs.map(item => item.id === record.id ? next : item) : [...workspace.briefs, next]
    workspace.revision = crypto.randomUUID()
    const saved = write(workspace)
    if (previous?.brief.logo?.id && previous.brief.logo.id !== record.brief.logo?.id) await cleanAssets([previous.brief.logo.id], saved)
    return saved
  })
}
export async function duplicateBrief(id: string): Promise<{ workspace: Workspace; record: SavedBrief }> {
  return locked(() => {
    const workspace = currentWorkspace()
    const source = workspace.briefs.find(item => item.id === id)
    if (!source) throw new Error('This brief no longer exists. Reload My Briefs.')
    const base = source.displayName + ' (Copy)'
    let name = base, suffix = 2
    while (workspace.briefs.some(item => item.displayName === name)) name = base + ' ' + suffix++
    const record = { ...newBrief(), brief: structuredClone(source.brief), displayName: name, stage: validStage(source.brief, 'editor') }
    workspace.briefs.push(record); workspace.revision = crypto.randomUUID()
    return { workspace: write(workspace), record }
  })
}
export async function deleteBrief(id: string, expected: string): Promise<Workspace> {
  return locked(async () => {
    const workspace = currentWorkspace()
    const record = workspace.briefs.find(item => item.id === id)
    if (!record || record.revision !== expected) throw new Error('This brief changed in another tab. Reload before deleting it.')
    workspace.briefs = workspace.briefs.filter(item => item.id !== id); workspace.revision = crypto.randomUUID()
    const saved = write(workspace)
    await cleanAssets(imageAssetIds(record.brief), saved)
    return saved
  })
}

async function cleanAssets(ids: string[], workspace: Workspace) {
  const legacy = readCurrentBrief()
  if (legacy.blocked) return
  const referenced = new Set([...workspace.briefs.flatMap(record => imageAssetIds(record.brief)), ...imageAssetIds(legacy.brief)])
  for (const id of new Set(ids)) if (!referenced.has(id)) await removeImage(id).catch(() => { /* Retaining an orphan is safer than deleting an owned image. */ })
}
/** Revision writes and reference checks share the workspace lock, including duplication. */
export async function cleanupUnusedAssets(ids: string[]) {
  await locked(() => cleanAssets(ids, currentWorkspace())).catch(() => { /* Invalid/recovery data must never trigger destructive cleanup. */ })
}
