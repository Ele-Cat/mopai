import type { JSONContent as Node } from '@tiptap/core'
export type { Node }
export const two = (i: number) => String(i).padStart(2, '0')
export const escapeHtml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const imageURL = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^data:image\/(?:png|jpeg|webp|gif);base64,[\da-z+/=]+$/i.test(s)
export const text = (node: Node): string => {
  if (node.type === 'hardBreak') return '\n'
  if (node.type === 'image') return node.attrs?.alt || ''
  if (node.type === 'horizontalRule') return '——'
  if (node.text) return node.text
  const ordered = node.type === 'orderedList'
  return (node.content || [])
    .map((n, i) => {
      const prefix = ordered
        ? `${(node.attrs?.start || 1) + i}. `
        : node.type === 'bulletList'
          ? '• '
          : ''
      return prefix + text(n)
    })
    .join(
      ['heading', 'paragraph', 'codeBlock'].includes(node.type || '')
        ? ''
        : node.type === 'doc'
          ? '\n\n'
          : '\n',
    )
}
export function clean(doc: Node): Node {
  const blocks: Node[] = []
  for (const node of doc.content || []) {
    if (node.type === 'paragraph' && !text(node).trim()) continue
    if (node.type !== 'codeBlock')
      for (const span of node.content || []) {
        if (span.text) span.text = span.text.replace(/[ \t\u00a0]{2,}/g, ' ')
      }
    blocks.push(node)
  }
  return {
    type: 'doc',
    content: blocks.length ? blocks : [{ type: 'paragraph' }],
  }
}
export function asData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      imageURL(reader.result)
        ? resolve(reader.result)
        : reject(Error('请使用 PNG、JPG、WebP 或 GIF 图片'))
    reader.onerror = () => reject(Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}
export interface WritingAssistant {
  suggest(source: Readonly<Node>, signal: AbortSignal): Promise<Node>
}
