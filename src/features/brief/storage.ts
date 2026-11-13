import { initialBrief, type BriefScreen, type CurrentBrief } from './model'

const storageKey = 'creator-brief.current'
const imageStore = 'images'

export function readCurrentBrief(): { brief: CurrentBrief; screen: BriefScreen } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const saved = JSON.parse(raw)
      const product = saved.brief?.product
      const draft = saved.brief?.draft
      if ((saved.brief?.version === 1 || saved.brief?.version === 2) && typeof product?.name === 'string'
        && typeof product.description === 'string' && Array.isArray(product.referenceUrls)
        && (draft === null || (Array.isArray(draft?.hooks) && Array.isArray(draft?.talkingPoints) && Array.isArray(draft?.suggestions)))) {
        if (saved.brief.version === 1) {
          if (draft) {
            draft.talkingPoints = draft.talkingPoints.map((item: { id: string; text: string }, index: number) => ({
              id: item.id,
              sellingPoint: 'Selling Point ' + String(index + 1).padStart(2, '0'),
              talkingPoint: item.text,
            }))
          }
          saved.brief.version = 2
        }
        const screen = saved.screen
        return {
          brief: saved.brief,
          screen: screen === 'landing' || screen === 'input' || (draft && (screen === 'editor' || screen === 'preview')) ? screen : 'input',
        }
      }
    }
  } catch {
    // A missing, corrupt, or inaccessible snapshot can be replaced by a new draft.
  }
  return { brief: initialBrief, screen: 'landing' }
}

export function saveCurrentBrief(brief: CurrentBrief, screen: BriefScreen) {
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
