import { invoke } from '@tauri-apps/api/core'
import { desktop } from '@/services/desktop'
import { z } from 'zod'

const metadata = z.object({
  id: z.string().regex(/^[\da-f]{64}$/),
  name: z.string(),
  category: z.string(),
  type: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  favorite: z.boolean(),
  used: z.number(),
  width: z.number(),
  height: z.number(),
  size: z.number(),
})
const schema = z.object({
  categories: z.array(z.string()),
  items: z.array(metadata),
})
export type Material = z.infer<typeof metadata>
export type Catalog = z.infer<typeof schema>
const indexKey = 'library.json'
let db: Promise<IDBDatabase> | undefined
async function browserStore(key: string, value?: ArrayBuffer | null) {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('mopai.materials', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
  const conn = await db
  return new Promise<ArrayBuffer | undefined>((resolve, reject) => {
    const tx = conn.transaction(
      'files',
      value === undefined ? 'readonly' : 'readwrite',
    )
    const store = tx.objectStore('files')
    const request =
      value === undefined
        ? store.get(key)
        : value === null
          ? store.delete(key)
          : store.put(value, key)
    tx.oncomplete = () =>
      resolve(value === undefined ? request.result : undefined)
    tx.onabort = () => reject(tx.error)
  })
}
function read(key: string) {
  return desktop
    ? invoke<ArrayBuffer>('library_read', { key })
    : browserStore(key)
}
function write(key: string, bytes: ArrayBuffer) {
  return desktop
    ? invoke('library_write', bytes, { headers: { 'x-material-key': key } })
    : browserStore(key, bytes)
}
export function directory(choose = false) {
  return desktop
    ? invoke<string>('library_dir', { choose })
    : Promise.resolve('当前浏览器 · 本机存储')
}
export async function readCatalog(): Promise<Catalog> {
  const bytes = await read(indexKey)
  if (!bytes?.byteLength)
    return { categories: ['表情包', '常用图片', '公众号素材'], items: [] }
  return schema.parse(JSON.parse(new TextDecoder().decode(bytes)))
}
export function saveCatalog(catalog: Catalog) {
  return write(
    indexKey,
    new TextEncoder().encode(JSON.stringify(catalog)).buffer,
  )
}
export async function original(item: Material) {
  const data = await read(item.id)
  if (!data) throw Error('找不到图片文件')
  return new File([data], item.name, { type: item.type })
}
export async function addFile(
  catalog: Catalog,
  file: File,
  category: string,
  favorite = false,
) {
  const type = metadata.shape.type.parse(file.type)
  if (file.size > 64 * 1024 * 1024) throw Error('单张图片不能超过 64 MB')
  const bytes = await file.arrayBuffer()
  const id = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('')
  const old = catalog.items.find((i) => i.id === id)
  if (old) {
    if (favorite) old.favorite = true
    return false
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    await write(id, bytes)
    catalog.items.unshift({
      id,
      name: file.name,
      category,
      type,
      favorite,
      used: 0,
      width: image.naturalWidth,
      height: image.naturalHeight,
      size: file.size,
    })
    return true
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function discard(id: string) {
  return desktop
    ? invoke('library_delete', { key: id })
    : browserStore(id, null)
}
