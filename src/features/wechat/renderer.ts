import type { Node } from '@/types/document'
import { text } from '@/utils/document'
import { escapeHtml as esc } from '@/utils/format'
import { fonts } from '@/config/fonts'
import type { Article, Profile } from '@/config/styles'
import { section, background } from './blocks/base'
import { inline, media, keywordPattern } from './blocks/inline'
import { introduction, directory, ending } from './blocks/frontMatter'
import { heading, quotation, divider, codeBlock, list } from './blocks/content'

export function renderWechat(
  doc: Node,
  title: string,
  s: Article,
  copy: Profile,
  coverImage: string,
  keywords: string,
) {
  const nodes = doc.content ?? []
  const headings = nodes.filter((n) => n.type === 'heading')
  const main = Math.min(...headings.map((n) => Number(n.attrs?.level)))
  const chapters = headings.filter((n) => n.attrs?.level === main)
  const pattern = keywordPattern(keywords, s)
  let chapter = 0,
    sub = 0
  function block(n: Node, nested = false): string {
    const children = n.content ?? []
    switch (n.type) {
      case 'heading': {
        const primary = n.attrs?.level === main
        if (primary) sub = 0
        return heading(inline(n, s), s, primary ? ++chapter : ++sub, primary)
      }
      case 'image':
        return media(n, s)
      case 'blockquote':
        return quotation(children.map((v) => block(v, true)).join(''), s)
      case 'bulletList':
      case 'orderedList': {
        const items = children.map((v) =>
          (v.content ?? [])
            .map((item, k) =>
              !k && item.type === 'paragraph'
                ? inline(item, s, pattern)
                : block(item, true),
            )
            .join(''),
        )
        const start = Number(n.attrs?.start)
        return list(
          items,
          s,
          n.type === 'orderedList',
          Number.isSafeInteger(start) ? start : 1,
        )
      }
      case 'codeBlock':
        return codeBlock(text(n), s)
      case 'horizontalRule':
        return divider(s)
      default:
        return `<p style="margin:${nested ? '3px 0' : `0 0 ${s.gap}px`};${s.indent && !nested ? 'text-indent:2em;' : ''}">${inline(n, s, pattern) || '<br>'}</p>`
    }
  }
  // Scroll sync relies on one outer element per source block, plus the optional front matter.
  const before = [
    introduction(title, s, copy, coverImage),
    directory(chapters, s),
  ].filter(Boolean)
  const html = section(
    `${background(s)}color:${s.ink};font-family:${esc(fonts[s.font])};font-size:${s.size}px;font-weight:${s.weight};line-height:${s.line};letter-spacing:${s.spacing}px;padding:28px ${s.padding}px;overflow-wrap:anywhere;text-align:${s.justify ? 'justify' : 'left'};`,
    before.join('') + nodes.map((n) => block(n)).join('') + ending(s, copy),
  )
  return { html, bodyStart: before.length }
}
