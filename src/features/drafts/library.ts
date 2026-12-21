// The library is local to this WebView. Keep the search index separate from binary versions.
export interface DraftEntry {
  id: string
  name: string
  title: string
  text: string
  updated: number
  versions: { key: string; time: number; automatic: boolean }[]
}
let database: Promise<IDBDatabase> | undefined
function connect() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('mopai.drafts', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('entries', { keyPath: 'id' })
      request.result.createObjectStore('versions')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      database = undefined
      reject(request.error)
    }
  }))
}
async function read<T>(
  store: string,
  query: (s: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await connect()
  return new Promise<T>((resolve, reject) => {
    const req = query(db.transaction(store).objectStore(store))
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}
export async function drafts() {
  const list = await read<DraftEntry[]>('entries', (s) => s.getAll())
  return list.sort((a, b) => b.updated - a.updated)
}
export async function version(key: string) {
  const file = await read<Blob | ArrayBuffer | undefined>('versions', (s) =>
    s.get(key),
  )
  if (!file) throw Error('这个版本已被删除')
  return file instanceof Blob ? file : new Blob([file])
}

async function change(
  id: string,
  edit: (
    old: DraftEntry | undefined,
    entries: IDBObjectStore,
    versions: IDBObjectStore,
  ) => void,
) {
  const db = await connect()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['entries', 'versions'], 'readwrite')
    const entries = tx.objectStore('entries')
    const req = entries.get(id)
    req.onsuccess = () => {
      try {
        edit(req.result, entries, tx.objectStore('versions'))
      } catch (error) {
        tx.abort()
        reject(error)
      }
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? Error('草稿保存失败'))
  })
}
export async function storeVersion(
  entry: Omit<DraftEntry, 'versions' | 'updated'>,
  file: Blob,
  automatic: boolean,
) {
  // WebKit can abort an IndexedDB transaction when it contains a Blob.
  // Read before opening the transaction; older records remain readable as Blobs.
  const bytes = await file.arrayBuffer()
  return change(entry.id, (old, entries, versions) => {
    const time = Date.now(),
      key = crypto.randomUUID()
    const history = [{ key, time, automatic }, ...(old?.versions ?? [])]
    for (const previous of history.splice(10)) versions.delete(previous.key)
    versions.add(bytes, key)
    entries.put({
      ...entry,
      name: old?.name ?? entry.name,
      updated: time,
      versions: history,
    })
  })
}
export function renameDraft(id: string, name: string) {
  return change(id, (old, entries) => {
    if (old) entries.put({ ...old, name })
  })
}
export function removeDraft(id: string) {
  return change(id, (old, entries, versions) => {
    if (!old) return
    for (const v of old.versions) versions.delete(v.key)
    entries.delete(id)
  })
}
