import { fonts } from '@/config/fonts'
import { sizes } from './presets'
import type { Card } from '@/config/styles'
import { escapeHtml as esc, two } from '@/utils/format'
import { imageURL } from '@/utils/image'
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
