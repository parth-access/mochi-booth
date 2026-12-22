// Strips the visitor chose to keep, stored in this browser only (IndexedDB). Never sent anywhere.

export interface Kept {
  id: number
  at: number
  blob: Blob
  w: number
  h: number
}

/** Stored as raw bytes: Safari refuses to put Blobs in IndexedDB in private windows. */
interface Row extends Omit<Kept, 'blob'> {
  png: ArrayBuffer
}

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('mochibooth', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('strips', { keyPath: 'id' })
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = d.transaction('strips', mode)
      const req = run(t.objectStore('strips'))
      t.oncomplete = () => resolve(req.result)
      t.onerror = () => reject(t.error)
      t.onabort = () => reject(t.error)
    })
  } finally {
    d.close()
  }
}

export const keepStrip = async (blob: Blob, w: number, h: number) => {
  const at = Date.now()
  const png = await blob.arrayBuffer()
  return tx('readwrite', (s) => s.put({ id: at, at, png, w, h } satisfies Row))
}
export const dropStrip = (id: number) => tx('readwrite', (s) => s.delete(id))
/** Newest first. Empty when storage is blocked (private windows). */
export const keptStrips = async (): Promise<Kept[]> => {
  try {
    const rows = await tx<Row[]>('readonly', (s) => s.getAll())
    return rows.reverse().map(({ png, ...r }) => ({ ...r, blob: new Blob([png], { type: 'image/png' }) }))
  } catch {
    return []
  }
}
