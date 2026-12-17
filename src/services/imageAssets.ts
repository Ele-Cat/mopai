import { isPicture } from '@/utils/picture'
import { imageURL } from '@/utils/image'
import type { Node } from '@/types/document'

export const imagePath = /^images\/[\p{L}\p{N}_-]{1,64}\.(png|jpg|webp|gif)$/u

// One registry per manuscript. Keep unreferenced images for undo, never in preferences.
export function createImageAssets() {
  const dataByPath = new Map<string, string>()
  const pathByData = new Map<string, string>()
  const names = new Set<string>()
  let next = 1

  function add(data: string, filename = '') {
    if (!imageURL(data)) throw Error('不支持的图片格式')
    const known = pathByData.get(data)
    if (known) return known
    const ext = data
      .slice(11, data.indexOf(';'))
      .toLowerCase()
      .replace('jpeg', 'jpg')
    const stem = Array.from(
      filename
        .replace(/\.[^.]*$/, '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{N}_-]+/gu, '-')
        .replace(/^-+|-+$/g, ''),
    )
      .slice(0, 36)
      .join('')
    const base =
      stem && !/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(stem)
        ? stem
        : `img-${String(next++).padStart(3, '0')}`
    let path = `images/${base}.${ext}`
    for (let i = 2; names.has(path.toLowerCase()); i++)
      path = `images/${base}-${i}.${ext}`
    restore(path, data)
    return path
  }

  function restore(path: string, data: string) {
    if (
      !imageURL(data) ||
      names.has(path.toLowerCase()) ||
      !imagePath.test(path)
    )
      throw Error('无效或重复的图片路径')
    names.add(path.toLowerCase())
    dataByPath.set(path, data)
    pathByData.set(data, path)
  }

  function resolve(src: unknown) {
    if (typeof src !== 'string') return undefined
    return dataByPath.get(src) ?? (imageURL(src) ? src : undefined)
  }

  // Only renderers need embedded data. Keep editor JSON and history compact.
  function forRender(node: Node): Node {
    if (isPicture(node.type)) {
      const src = resolve(node.attrs?.src)
      return { ...node, attrs: { ...node.attrs, src } }
    }
    if (!node.content || !dataByPath.size) return node
    return { ...node, content: node.content.map(forRender) }
  }

  // Export only images still referenced in the document, not the undo history.
  function referenced(doc: Node) {
    const files = new Map<string, string>()
    function visit(node: Node) {
      if (isPicture(node.type)) {
        const path = node.attrs?.src
        const data = dataByPath.get(path)
        if (data) files.set(path, data)
      }
      node.content?.forEach(visit)
    }
    visit(doc)
    return files
  }
  function prune(doc: Node, bg: string, coverImage: string) {
    const active = referenced(doc)
    for (const [path, data] of dataByPath) {
      if (active.has(path) || data === bg || data === coverImage) continue
      dataByPath.delete(path)
      pathByData.delete(data)
      // Reserve old names: undo must never silently show an unrelated image.
    }
  }
  function entries() {
    return Array.from(dataByPath, ([path, data]) => ({ path, data }))
  }
  return { add, restore, resolve, forRender, referenced, entries, prune }
}
export type ImageAssets = ReturnType<typeof createImageAssets>
