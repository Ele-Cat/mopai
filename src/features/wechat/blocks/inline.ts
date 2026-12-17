import type { Node } from '@/types/document'
import type { Article } from '@/config/styles'
import { escapeHtml as esc } from '@/utils/format'
import { isPicture, pictureStyle } from '@/utils/picture'
import { imageURL } from '@/utils/image'
import { leaf, section, tint, contrast } from './base'

export function keywordPattern(words: string, s: Article) {
  if (s.keywordStyle === '关闭') return
  const terms = Array.from(
    new Set(
      words
        .split(/[,，、;；\n]+/)
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  )
  if (!terms.length) return
  const escaped = terms
    .sort((a, b) => b.length - a.length)
    .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`(${escaped.join('|')})`, 'iu')
}
export function keywordStyle(s: Article) {
  switch (s.keywordStyle) {
    case '下划线':
      return `border-bottom:2px solid ${s.accent};padding-bottom:1px;`
    case '主题色':
      return `color:${s.accent};font-weight:600;`
    case '荧光笔':
      return 'background-color:#ffed91;color:#242924;'
    case '背景块':
      return `color:${contrast(s.accent)};background-color:${s.accent};padding:1px 4px;border-radius:3px;`
    default:
      return ''
  }
}
export function inline(n: Node, s: Article, highlight?: RegExp): string {
  if (n.type === 'hardBreak') return '<br>'
  if (isPicture(n.type)) return media(n, s)
  if (!n.text)
    return (n.content || []).map((v) => inline(v, s, highlight)).join('')
  let style = '',
    href = ''
  for (const mark of n.marks || []) {
    const c = mark.attrs?.color
    switch (mark.type) {
      case 'bold':
        style +=
          'font-weight:bold;' +
          {
            原样: '',
            克制: '',
            标准: `color:${s.accent};`,
            丰富: `color:${s.accent};background-color:${tint(s)};`,
          }[s.emphasis]
        break
      case 'italic':
        style += 'font-style:italic;'
        break
      case 'strike':
        style += 'text-decoration:line-through;'
        break
      case 'underline':
        style += 'text-decoration:underline;'
        break
      case 'highlight':
        style += 'background-color:#fff0a1;'
        break
      case 'code':
        style += `background-color:${tint(s)};color:${s.accent};font-family:Consolas,monospace;`
        break
      case 'textStyle':
        if (/^#[\da-f]{6}$|^rgba?\([\d .,]+\)$/i.test(c)) style += `color:${c};`
        break
      case 'link':
        if (/^https?:\/\//i.test(mark.attrs?.href)) href = mark.attrs?.href
        break
    }
  }
  const body =
    highlight && !n.marks?.some((mark) => mark.type === 'code')
      ? n.text
          .split(highlight)
          .map((part, i) =>
            part ? leaf(part, style + (i % 2 ? keywordStyle(s) : '')) : '',
          )
          .join('')
      : leaf(n.text, style)
  return href
    ? `<a style="color:${s.accent};text-decoration:underline" href="${esc(href)}">${body}</a>`
    : body
}
export function media(n: Node, s: Article) {
  const url = n.attrs?.src
  const alt = String(n.attrs?.alt || '')
  if (!imageURL(url)) return leaf(`[请重新插入图片：${alt || '图片未找到'}]`)
  const sticker = n.type === 'inlineImage'
  const decoration = sticker
    ? ''
    : {
        原始: '',
        圆角: '',
        图注: '',
        阴影: 'box-shadow:0 5px 16px rgba(25,39,47,.16);',
        边框: `box-sizing:border-box;border:1px solid ${s.accent};`,
        相框: `box-sizing:border-box;border:1px solid ${tint(s)};padding:7px;background-color:#fff;box-shadow:0 2px 6px rgba(25,39,47,.12);`,
      }[s.picture]
  const caption =
    !sticker && s.picture === '图注' && alt.trim() && alt !== '图片'
  const style = pictureStyle(
    n.attrs ?? {},
    sticker,
    s.picture === '原始' ? 0 : s.radius,
    caption ? 0 : s.imageGap,
  )
  const img = `<img style="${style}${decoration}" src="${url}" alt="${esc(alt)}">`
  return caption
    ? section(
        `margin:${s.imageGap}px 0;text-align:center;`,
        img + section('margin-top:6px;font-size:13px;', leaf(alt)),
      )
    : img
}
