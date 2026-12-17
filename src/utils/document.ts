import { isPicture, containsPicture } from '@/utils/picture'
import type { Node } from '@/types/document'
export const text = (node: Node): string => {
  if (node.type === 'hardBreak') return '\n'
  if (isPicture(node.type)) return node.attrs?.alt || ''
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
    if (
      node.type === 'paragraph' &&
      !text(node).trim() &&
      !containsPicture(node)
    )
      continue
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
