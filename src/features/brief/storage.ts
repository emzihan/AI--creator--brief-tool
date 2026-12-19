import { shootingTipCards, validShootingTips, nonemptyTips } from './shootingTips.ts'
import { validLogoReference } from './assets.ts'
import { validDesign } from './design.ts'
import { initialBrief, type BriefScreen, type CurrentBrief } from './model.ts'

const storageKey = 'creator-brief.current'
const imageStore = 'images'

type RestoreResult = { brief: CurrentBrief; screen: BriefScreen; blocked: boolean; resetPending?: boolean }
type RecordValue = Record<string, unknown>
const record = (value: unknown): value is RecordValue => typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string')
function items(value: unknown, fields: string[]) {
  if (!Array.isArray(value)) return false
  const ids = new Set<string>()
  return value.every(item => {
    if (!record(item) || typeof item.id !== 'string' || !item.id || ids.has(item.id)
      || !fields.every(field => typeof item[field] === 'string')) return false
    ids.add(item.id)
    return true
  })
}

export function parseBriefSnapshot(raw: string | null): RestoreResult {
  const fallback = { brief: initialBrief, screen: 'landing' as const, blocked: false }
  try {
    if (raw === null) return fallback
    const saved: unknown = JSON.parse(raw)
    if (!record(saved) || !record(saved.brief)) return { ...fallback, blocked: true }
    const brief = saved.brief
    const product = brief.product
    const draft = brief.draft
    const image = record(product) ? product.image : undefined
    const version = brief.version
    const validProduct = record(product)
      && ['name', 'description', 'variants', 'hashtags'].every(key => typeof product[key] === 'string')
      && (product.mustMention === undefined || typeof product.mustMention === 'string')
      && (product.brandName === undefined || typeof product.brandName === 'string')
      && (typeof product.keywords === 'string' || product.keywords === undefined)
      && ['price', 'color', 'size'].every(key => typeof product[key] === 'string' || (version !== 3 && product[key] === undefined))
      && strings(product.referenceUrls)
      && (product.shootingTips === undefined || validShootingTips(product.shootingTips))
      && (image === null || (record(image) && typeof image.id === 'string' && image.id.trim().length > 0
        && ['name', 'type'].every(key => typeof image[key] === 'string')))
    const validDraft = draft === null || (record(draft) && typeof draft.source === 'string'
      && items(draft.hooks, ['text'])
      && items(draft.talkingPoints, version === 1 ? ['text'] : ['sellingPoint', 'talkingPoint'])
      && items(draft.suggestions, ['title', 'description'])
      && (draft.suggestions as RecordValue[]).every(item => item.url === undefined || typeof item.url === 'string'))
    if ((version !== 1 && version !== 2 && version !== 3) || !validProduct || !validDraft || (brief.design !== undefined && !validDesign(brief.design)) || (brief.logo !== undefined && brief.logo !== null && !validLogoReference(brief.logo))) return { ...fallback, blocked: true }
    if (version === 1) {
      if (record(draft)) draft.talkingPoints = (draft.talkingPoints as { id: string; text: string }[]).map((item, index) => ({
        id: item.id, sellingPoint: 'Selling Point ' + String(index + 1).padStart(2, '0'), talkingPoint: item.text,
      }))
    }
    if (record(product) && version !== 3) {
      for (const key of ['price', 'color', 'size']) if (product[key] === undefined) product[key] = ''
      brief.version = 3
    }
    // Missing legacy input remains empty; generated titles are never promoted to user requirements.
    if (record(product) && product.keywords === undefined) product.keywords = ''
    if (record(product) && product.brandName === undefined) product.brandName = ''
    if (record(product)) product.shootingTips = product.shootingTips === undefined
      ? shootingTipCards(product as unknown as CurrentBrief['product'], draft as unknown as CurrentBrief['draft'])
      : nonemptyTips(product.shootingTips as import('./model.ts').ShootingTip[])
    const screen = saved.screen
    return {
      brief: brief as unknown as CurrentBrief,
      screen: screen === 'landing' || screen === 'input' || (draft && (screen === 'editor' || screen === 'preview')) ? screen : 'input',
      blocked: false,
      resetPending: saved.resetPending === true,
    }
  } catch {
    return { ...fallback, blocked: true }
  }
}

export function readCurrentBrief(): RestoreResult {
  try { return parseBriefSnapshot(localStorage.getItem(storageKey)) }
  catch { return { brief: initialBrief, screen: 'landing', blocked: true } }
}

function assertLegacyOnly() {
  if (localStorage.getItem('creator-brief.workspace') !== null) throw new Error('Single-draft reset is disabled for a multi-brief workspace.')
}

export function startNewBriefSafely() {
  assertLegacyOnly()
  const raw = localStorage.getItem(storageKey)
  if (raw !== null) localStorage.setItem(storageKey + '.recovery.' + crypto.randomUUID(), raw)
  saveCurrentBrief(initialBrief, 'landing')
}

export function saveCurrentBrief(brief: CurrentBrief, screen: BriefScreen) {
  assertLegacyOnly()
  localStorage.setItem(storageKey, JSON.stringify({ brief, screen }))
}

function imageOperation<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('creator-brief', 1)
    open.onupgradeneeded = () => open.result.createObjectStore(imageStore)
    open.onerror = () => reject(open.error)
    open.onblocked = () => reject(new Error('Image storage is blocked.'))
    open.onsuccess = () => {
      const db = open.result
      try {
        const transaction = db.transaction(imageStore, mode)
        const request = operation(transaction.objectStore(imageStore))
        transaction.oncomplete = () => { db.close(); resolve(request.result) }
        transaction.onabort = () => { db.close(); reject(transaction.error ?? new Error('Image transaction aborted.')) }
      } catch (error) {
        db.close()
        reject(error)
      }
    }
  })
}

export const readImage = (id: string) => imageOperation<Blob | undefined>('readonly', store => store.get(id))
export const saveImage = (id: string, blob: Blob) => imageOperation('readwrite', store => store.put(blob, id))
export const removeImage = (id: string) => imageOperation('readwrite', store => store.delete(id))

// A durable reset marker prevents a refresh from restoring old data between the two storage operations.
export function beginBriefReset() {
  assertLegacyOnly()
  const fresh: CurrentBrief = structuredClone(initialBrief)
  localStorage.setItem(storageKey, JSON.stringify({ brief: fresh, screen: 'input', resetPending: true }))
  return fresh
}
export async function finishBriefReset(brief: CurrentBrief) {
  assertLegacyOnly()
  await imageOperation('readwrite', store => store.clear())
  saveCurrentBrief(brief, 'input')
}
