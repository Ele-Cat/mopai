import type { Node } from '@/types/document'
import { containsPicture, pictureStyle } from '@/utils/picture'
import { text } from '@/utils/document'
import { escapeHtml as esc } from '@/utils/format'
import { imageURL } from '@/utils/image'
import type { Card } from '@/config/styles'
import { frame, type Page } from './renderer'
export async function paginate(
  doc: Node,
  title: string,
  s: Card,
): Promise<Page[]> {
  const pages: Page[] = [],
    probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;left:-9000px;top:0;visibility:hidden;pointer-events:none'
  probe.innerHTML = frame(s, { cover: false, body: '' }, 0, 1, '')
  document.body.append(probe)
  try {
    const box = probe.querySelector<HTMLElement>('[data-body]')!
    const fits = () =>
      box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth
    const flush = () => {
      if (box.children.length) pages.push({ body: box.innerHTML, cover: false })
      box.replaceChildren()
    }
    const add = (html: string) => {
      box.insertAdjacentHTML('beforeend', html)
      return box.lastElementChild as HTMLElement
    }
    const blocks = [...(doc.content || [])],
      fallback = blocks.map((n) => text(n).trim()).find(Boolean) || '图文笔记'
    if (s.cover) {
      const name = title || Array.from(fallback).slice(0, 24).join('')
      const cover = add(
        `<div style="flex:none;text-align:${[2, 4].includes(s.index) ? 'center' : 'left'};font-weight:800;line-height:1.38;letter-spacing:1px;"><div style="margin-bottom:20px;color:${s.accent};font:italic bold 28px Georgia">${['✳', '—', '✿', '§', '◆', '✎', '✦', '☾'][s.index]}</div>${esc(name)}<div style="width:52px;height:5px;background:${s.accent};margin:21px ${[2, 4].includes(s.index) ? 'auto' : '0'} 0"></div></div>`,
      )
      let size = Math.min(48, s.size * 2.4)
      do {
        cover.style.fontSize = `${size--}px`
      } while (!fits() && size >= 10)
      if (!fits()) throw Error('封面标题太长，请精简标题或关闭封面')
      pages.push({ body: box.innerHTML, cover: true })
      box.replaceChildren()
    }
    if (!s.cover && title)
      blocks.unshift({
        type: 'heading',
        content: [{ type: 'text', text: title }],
      })
    for (const [i, n] of blocks.entries()) {
      if (n.type === 'horizontalRule') {
        flush()
        continue
      }
      if (n.type === 'image' && imageURL(n.attrs?.src)) {
        const img = add(
          `<img style="flex:none;${pictureStyle(n.attrs, false, s.radius)}max-height:${box.clientHeight - 2}px;object-fit:contain;" src="${n.attrs.src}">`,
        ) as HTMLImageElement
        await img.decode()
        if (!fits()) {
          img.remove()
          flush()
          box.append(img)
        }
        continue
      }
      const heading = n.type === 'heading',
        quote = n.type === 'blockquote'
      // Keep each inline sticker atomic during the existing binary-search split.
      const stickers: string[] = []
      let value = text(n)
      if (n.type === 'image') value = '[图片未找到，请重新插入]'
      if (containsPicture(n) && n.type !== 'image') {
        // Preserve list prefixes, line breaks and nested quotes via text().
        function withStickers(node: Node): Node {
          if (node.type === 'inlineImage') {
            if (!imageURL(node.attrs?.src))
              return { type: 'text', text: '[图片未找到]' }
            stickers.push(
              `<img style="${pictureStyle(node.attrs, true)}" src="${node.attrs.src}" alt="${esc(node.attrs.alt || '')}">`,
            )
            return { type: 'text', text: '\uFFFC' }
          }
          if (node.text)
            return { ...node, text: node.text.replaceAll('\uFFFC', '\uFFFD') }
          return { ...node, content: node.content?.map(withStickers) }
        }
        value = text(withStickers(n))
      }
      if (!value.trim()) continue
      const style = heading
        ? `font-size:1.28em;line-height:1.4;font-weight:700;color:${s.accent};`
        : quote
          ? `border-left:3px solid ${s.accent};padding:6px 12px;background:${s.accent}10;`
          : n.type === 'codeBlock'
            ? 'font:0.84em/1.6 Consolas,monospace;'
            : ''
      const el = add(
        `<div style="flex:none;white-space:pre-wrap;${style}"></div>`,
      )
      function paint(part: string, first = 0) {
        if (!stickers.length) {
          el.textContent = part
          return
        }
        let i = first
        el.innerHTML = esc(part).replace(
          /\uFFFC/g,
          () => stickers[i++] ?? '\uFFFC',
        )
      }
      paint(value)
      // Keep a heading with at least one line of its following paragraph.
      if (heading && blocks[i + 1])
        el.style.marginBottom = `${s.gap + s.size * s.line}px`
      // A paragraph after a heading may need to split across pages.
      const followsHeading =
        !heading && el.previousElementSibling?.hasAttribute('data-heading')
      if (heading) el.setAttribute('data-heading', '')
      if (!fits() && box.children.length > 1 && !followsHeading) {
        el.remove()
        flush()
        box.append(el)
      }
      el.style.marginBottom = ''
      if (fits()) continue
      const chars = Array.from(value)
      let start = 0,
        firstSticker = 0
      while (start < chars.length) {
        let lo = start,
          hi = Math.min(chars.length, start + 4096)
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2)
          paint(chars.slice(start, mid).join(''), firstSticker)
          if (fits()) lo = mid
          else hi = mid - 1
        }
        if (lo === start) {
          if (box.children.length === 1)
            throw Error('当前卡片空间不足，请缩小字号或边距')
          el.remove()
          flush()
          box.append(el)
          continue
        }
        if (lo < chars.length) {
          for (let k = lo; k > Math.max(start + 1, lo - 16); k--)
            if (/[。！？；，\n]/.test(chars[k - 1])) {
              lo = k
              break
            }
        }
        const part = chars.slice(start, lo).join('')
        paint(part, firstSticker)
        if (stickers.length) firstSticker += part.split('\uFFFC').length - 1
        start = lo
        if (start < chars.length) {
          flush()
          box.append(el)
        }
      }
    }
    flush()
    return pages
  } finally {
    probe.remove()
  }
}
