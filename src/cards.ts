import { fonts, sizes, type Card } from './config'
import { text, escapeHtml as esc, imageURL, two, type Node } from './document'

export interface Page {
  body: string
  cover: boolean
}
export function frame(
  s: Card,
  page: Page,
  index: number,
  total: number,
  bg: string,
) {
  const [w, h] = sizes[s.ratio].map((v) => v / 3),
    pad = s.padding
  const background = imageURL(bg)
    ? `url(${bg}) center/cover`
    : s.gradient
      ? `linear-gradient(145deg,${s.paper} 35%,${s.accent}44),${s.paper}`
      : s.paper
  const edge = [3, 4].includes(s.index)
    ? `outline:1px ${s.index === 3 ? 'dashed' : 'solid'} ${s.accent}77;outline-offset:-12px;`
    : ''
  const decor = [0, 6, 7].includes(s.index)
    ? `<div style="position:absolute;width:256px;height:256px;right:-86px;top:-124px;border-radius:50%;background:${s.accent}15;box-shadow:0 0 0 32px ${s.accent}09"></div>`
    : ''
  const label = [
    'MOMENTS',
    'NOTES',
    'DIARY',
    'JOURNAL',
    'EDITION',
    'MEMO',
    'GOOD DAY',
    'MIDNIGHT',
  ][s.index]
  return `<div style="box-sizing:border-box;position:relative;overflow:hidden;width:${w}px;height:${h}px;background:${background};${edge}color:${s.ink};font-family:${esc(fonts[s.font])};font-weight:${s.weight};font-size:${s.size}px;line-height:${s.line};letter-spacing:${s.spacing}px;overflow-wrap:anywhere;">
    ${decor}<div style="position:absolute;left:${pad}px;top:25px;color:${s.accent};font:700 11px Arial;letter-spacing:2px;">${label}　／　${page.cover ? 'COVER' : two(index + 1)}</div>
    <div data-body style="position:absolute;top:58px;left:${pad}px;right:${pad}px;bottom:54px;display:flex;flex-direction:column;justify-content:${page.cover ? 'center' : 'start'};gap:${s.gap}px;">${page.body}</div>
    <div style="position:absolute;bottom:22px;left:${pad}px;right:${pad}px;font:600 12px Arial,sans-serif;letter-spacing:1px;display:flex;justify-content:space-between;"><span style="max-width:75%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(s.watermark)}</span><span>${s.page ? `${two(index + 1)} / ${two(total)}` : ''}</span></div>
  </div>`
}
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
          `<img style="flex:none;display:block;width:100%;max-height:${box.clientHeight - 2}px;object-fit:contain;border-radius:${s.radius}px" src="${n.attrs.src}">`,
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
      const value = n.type === 'image' ? '[请重新插入外部图片]' : text(n)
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
      el.textContent = value
      // Keep a heading with at least one line of its following paragraph.
      if (heading && blocks[i + 1])
        el.style.marginBottom = `${s.gap + s.size * s.line}px`
      // A paragraph after a heading may need to split across pages.
      const followsHeading = !heading && el.previousElementSibling?.hasAttribute('data-heading')
      if (heading) el.setAttribute('data-heading','')
      if (!fits() && box.children.length > 1 && !followsHeading) {
        el.remove()
        flush()
        box.append(el)
      }
      el.style.marginBottom = ''
      if (fits()) continue
      const chars = Array.from(value)
      let start = 0
      while (start < chars.length) {
        let lo = start,
          hi = Math.min(chars.length, start + 4096)
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2)
          el.textContent = chars.slice(start, mid).join('')
          if (fits()) lo = mid
          else hi = mid - 1
        }
        if (lo === start) {
          if (box.children.length === 1) throw Error('当前卡片空间不足，请缩小字号或边距')
          el.remove(); flush(); box.append(el); continue
        }
        if (lo < chars.length) {
          for (let k = lo; k > Math.max(start + 1, lo - 16); k--)
            if (/[。！？；，\n]/.test(chars[k - 1])) {
              lo = k
              break
            }
        }
        el.textContent = chars.slice(start, lo).join('')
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

