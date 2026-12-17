import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'
import { createImageAssets, imagePath } from './imageAssets'
import { asData } from '@/utils/image'

const maxSize = 128 * 1024 * 1024
const maxEntries = 1024
const sizeError = '文件超过 128 MB'

type Entry = 'article.md' | 'document.json'
export function markdownBundle(
  body: string,
  images: Map<string, string>,
  entry: Entry = 'article.md',
) {
  const files: Record<string, Uint8Array> = { [entry]: strToU8(body) }
  if (images.size >= maxEntries) throw Error('图片数量超过 1023 张')
  let size = files[entry].length
  for (const [path, data] of images) {
    const binary = atob(data.slice(data.indexOf(',') + 1))
    size += binary.length
    if (size > maxSize) throw Error(sizeError)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    files[path] = bytes
  }
  // Images are already compressed. Store bytes unchanged, including animated GIFs.
  const archive = zipSync(files, { level: 0 })
  if (archive.length > maxSize) throw Error(sizeError)
  return new Blob([archive as Uint8Array<ArrayBuffer>], {
    type: 'application/zip',
  })
}

export async function readMarkdownBundle(
  file: Blob,
  entry: Entry = 'article.md',
) {
  const names = new Set<string>()
  let total = 0
  if (file.size > maxSize) throw Error(sizeError)
  // Accept only the layout written above. Never extract files onto disk.
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(member) {
      const { name, size, originalSize, compression } = member
      total += size
      if (
        compression !== 0 ||
        size !== originalSize ||
        total > maxSize ||
        names.has(name) ||
        names.size >= maxEntries ||
        (name !== entry && !imagePath.test(name))
      ) {
        throw Error('文件结构无效，请选择墨排保存的文件')
      }
      names.add(name)
      return true
    },
  })
  if (!files[entry]) throw Error('文件缺少正文')
  const body = strFromU8(files[entry])
  const assets = createImageAssets()
  for (const [name, bytes] of Object.entries(files)) {
    if (name === entry) continue
    const ext = name.split('.').pop()!
    const image = new File([bytes as Uint8Array<ArrayBuffer>], name, {
      type: 'image/' + (ext === 'jpg' ? 'jpeg' : ext),
    })
    assets.restore(name, await asData(image))
  }
  return { body, assets }
}
