import type { Editor } from '@tiptap/vue-3'
import type { MarkdownToken } from '@tiptap/core'
import type { ImageAssets } from '@/services/imageAssets'
import { imageURL } from '@/utils/image'

// Use the editor lexer to avoid rewriting examples in code fences or inline code.
export function compactImages(
  source: string,
  markdown: NonNullable<Editor['markdown']>,
  assets: ImageAssets,
) {
  if (!/data:image\//i.test(source)) return source
  const replacements: { start: number; end: number; path: string }[] = []
  function replace(data: string, index: number) {
    replacements.push({
      start: index,
      end: index + data.length,
      path: assets.add(data),
    })
  }
  visitImages(source, markdown, (token, index) => {
    if (
      token.type === 'image' ||
      token.type === 'inlineImage' ||
      token.type === 'def'
    ) {
      if (!imageURL(token.href)) return
      const at = token.raw.indexOf(
        token.href,
        token.type === 'image' ? token.raw.lastIndexOf('](') + 2 : 0,
      )
      if (at >= 0) replace(token.href, index + at)
    } else if (token.type === 'html') {
      for (const match of token.raw.matchAll(
        /<img\b[^>]*?\ssrc\s*=\s*["']?(data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+)(?=["'\s>])/gi,
      )) {
        replace(
          match[1],
          index + match.index + match[0].length - match[1].length,
        )
      }
    }
  })
  let result = '',
    cursor = 0
  for (const { start, end, path } of replacements) {
    result += source.slice(cursor, start) + path
    cursor = end
  }
  return result + source.slice(cursor)
}

function visitImages(
  source: string,
  markdown: NonNullable<Editor['markdown']>,
  visit: (token: MarkdownToken & { raw: string }, index: number) => void,
) {
  function walk(tokens: MarkdownToken[], start: number, end: number) {
    let cursor = start
    for (const token of tokens) {
      if (!token.raw) continue
      const index = source.indexOf(token.raw, cursor)
      if (index < 0 || index + token.raw.length > end) continue
      cursor = index + token.raw.length
      visit({ ...token, raw: token.raw }, index)
      if (token.items || token.tokens)
        walk(token.items ?? token.tokens!, index, cursor)
    }
  }
  walk(markdown.instance.lexer(source), 0, source.length)
}
export function imageRanges(
  source: string,
  markdown: NonNullable<Editor['markdown']>,
) {
  const ranges: { path: string; start: number; end: number }[] = []
  visitImages(source, markdown, (token, index) => {
    if (token.type === 'image' || token.type === 'inlineImage')
      ranges.push({
        path: token.href,
        start: index,
        end: index + token.raw.length,
      })
  })
  return ranges
}
