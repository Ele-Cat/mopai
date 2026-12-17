import type { Node } from '@/types/document'

export type ImageOptions = {
  width?: string | null
  align?: 'left' | 'center' | 'right' | null
  radius?: number | null
}
export const isPicture = (type?: string) =>
  type === 'image' || type === 'inlineImage'
export function containsPicture(node: Node): boolean {
  return isPicture(node.type) || !!node.content?.some(containsPicture)
}
export function options(
  attrs: Record<string, unknown> = {},
  inline = false,
): ImageOptions {
  const size = String(attrs.width ?? '')
  const width = inline
    ? /^\d{1,3}px$/.test(size)
      ? `${Math.max(12, Math.min(parseInt(size), 96))}px`
      : '24px'
    : /^(?:[1-9]\d|100)%$/.test(size)
      ? size
      : null
  const align =
    !inline &&
    (attrs.align === 'left' ||
      attrs.align === 'right' ||
      attrs.align === 'center')
      ? attrs.align
      : null
  const radius = Number.isInteger(attrs.radius)
    ? Math.max(0, Math.min(36, Number(attrs.radius)))
    : null
  return { width, align, radius }
}
export function pictureStyle(
  attrs: Record<string, unknown>,
  inline = false,
  defaultRadius = 0,
  gap = 0,
) {
  const { width, align, radius } = options(attrs, inline)
  const base = `max-width:100%;height:auto;border-radius:${radius ?? defaultRadius}px;${width ? `width:${width};` : ''}`
  if (inline)
    return `${base}display:inline-block;vertical-align:middle;object-fit:contain;height:${width};margin:0 2px;`
  return `${base}display:block;margin:${gap}px ${align === 'right' ? '0' : 'auto'} ${gap}px ${align === 'left' ? '0' : 'auto'};`
}
export function pictureMarkdown(node: Node) {
  const attrs = node.attrs ?? {}
  const inline = node.type === 'inlineImage'
  const { width, align, radius } = options(attrs, inline)
  const fields = [
    width && `width=${width}`,
    align && `align=${align}`,
    radius != null && `radius=${radius}`,
    inline && 'inline',
  ].filter(Boolean)
  const alt = String(attrs.alt ?? '')
    .replace(/[\\\[\]]/g, '\\$&')
    .replace(/[\r\n]/g, ' ')
  const title = attrs.title
    ? ` "${String(attrs.title).replace(/[\\"]/g, '\\$&')}"`
    : ''
  return `![${alt}](${attrs.src}${title})${fields.length ? `{${fields.join(' ')}}` : ''}`
}

// Recognize only image suffixes; leave ordinary Markdown, code and unknown syntax to marked.
const extended =
  /^!\[((?:\\.|[^\]\\\n])*)\]\(([^()\s]+)(?:\s+"((?:\\.|[^"\\])*)")?\)\{((?:(?:width=\d{1,3}(?:px|%)|align=(?:left|right|center)|radius=\d{1,2}|inline) *)+)\}/
export function tokenizePicture(src: string) {
  const match = extended.exec(src)
  if (!match) return
  const [raw, alt, href, title, suffix] = match
  const fields = suffix.trim().split(/ +/)
  const inline = fields.includes('inline')
  const attrs = Object.fromEntries(fields.map((field) => field.split('=')))
  return {
    type: inline ? 'inlineImage' : 'image',
    raw,
    href,
    text: alt.replace(/\\(.)/g, '$1'),
    title: title?.replace(/\\(.)/g, '$1'),
    layout: options({ ...attrs, radius: Number(attrs.radius) }, inline),
  }
}
