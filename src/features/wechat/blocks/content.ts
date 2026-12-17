import type { Article } from '@/config/styles'
import { fonts } from '@/config/fonts'
import { escapeHtml as esc, two } from '@/utils/format'
import { recipes } from '../presets'
import { section, leaf, tint, contrast, mix } from './base'

export function heading(body: string, s: Article, i: number, main: boolean) {
  const a = s.accent
  const common = `font-size:${main ? s.size + 5 : s.size + 2}px;font-weight:bold;line-height:1.55;margin:1.65em 0 .8em;`
  if (!main) {
    const marker = { 简约: '', 下划线: '', 圆点: '●', 短线: '—', 编号: two(i) }[
      s.subheading
    ]
    const line =
      s.subheading === '下划线'
        ? `border-bottom:1px solid ${a};padding-bottom:4px;`
        : ''
    return section(
      common + `color:${a};${line}`,
      (marker ? leaf(marker, 'margin-right:8px;font-size:.85em;') : '') + body,
    )
  }
  const label = [recipes[s.recipe], s.number ? two(i) : '']
    .filter(Boolean)
    .join(' ')
  const badge =
    s.heading === '色块'
      ? `padding:1px 7px;background-color:${a};color:${contrast(a)};border-radius:4px;`
      : s.heading === '编号'
        ? `font-size:1.25em;color:${a};border-right:1px solid ${a};padding-right:10px;`
        : `color:${a};`
  const number = label
    ? leaf(
        label,
        `display:inline-block;font-size:.82em;letter-spacing:1px;margin-right:10px;${badge}`,
      )
    : ''
  const decoration = {
    色块: label
      ? ''
      : `background-color:${a};color:${contrast(a)};padding:5px 10px;`,
    竖线: `border-left:4px solid ${a};padding-left:10px;`,
    下划线: `border-bottom:2px solid ${a};padding-bottom:6px;`,
    居中: 'text-align:center;',
    简约: '',
    编号: '',
    标签: `background-color:${tint(s)};padding:7px 10px;border-radius:5px;`,
    渐变: `padding:7px 12px;background-color:${tint(s)};background-image:linear-gradient(90deg,${mix(s.paper, a, 0.22)},transparent);`,
  }[s.heading]
  return section(common + decoration, number + body)
}
export function quotation(body: string, s: Article) {
  const a = s.accent
  const decoration = {
    引号: `font-family:${esc(fonts['楷体'])};font-size:1.12em;`,
    边线: `border-left:3px solid ${a};background-color:${tint(s)};`,
    卡片: `background-color:${tint(s)};border-radius:10px;`,
    虚线: `border:1px dashed ${a};border-radius:5px;`,
    便签: `background-color:#fff7d7;color:#403c2d;border-top:3px solid ${a};`,
  }[s.quote]
  return section(
    `margin:${s.gap}px 0;padding:12px 16px;${decoration}`,
    (s.quote === '引号'
      ? leaf('“ ', `font:bold 30px Georgia;color:${a};`)
      : '') + body,
  )
}
export function divider(s: Article) {
  const line =
    s.divider === '虚线'
      ? '1px dashed'
      : s.divider === '双线'
        ? '4px double'
        : ''
  const symbol = {
    短线: '━━━━',
    圆点: '•　•　•',
    虚线: '',
    菱形: '◇',
    双线: '',
    星号: '✳　✳　✳',
  }[s.divider]
  return section(
    `margin:28px auto;text-align:center;color:${s.accent};width:40%;${line ? `border-top:${line} ${s.accent};` : ''}`,
    leaf(symbol),
  )
}
export function codeBlock(value: string, s: Article) {
  const style = s.codeStyle ?? (s.darkCode ? '深色' : '浅色')
  const terminal = style === '终端'
  const decoration =
    style === '浅色'
      ? 'color:#333;background-color:#f1f4f6;'
      : terminal
        ? 'color:#b7f7d0;background-color:#152420;border-radius:8px;'
        : 'color:#edf2fa;background-color:#26313d;'
  const label = terminal
    ? section(
        'margin-bottom:8px;border-bottom:1px solid #506b60;padding-bottom:6px;',
        leaf('● ● ●   TERMINAL', 'color:#91b6a2;font-size:12px;'),
      )
    : ''
  return section(
    `font-family:Consolas,monospace;white-space:pre-wrap;font-size:.9em;text-align:left;padding:14px;margin-bottom:${s.gap}px;${decoration}`,
    label + leaf(value),
  )
}
export function list(items: string[], s: Article, ordered: boolean, start = 1) {
  const kind = ordered ? s.ordered : s.bullets
  const a = s.accent,
    bg = tint(s)
  return section(
    `margin:0 0 ${s.gap}px;padding-left:6px;text-align:left;`,
    items
      .map((body, i) => {
        const n = String(start + i)
        let marker = ordered ? n + '.' : '●',
          wrap = 'margin:6px 0;',
          badge = `color:${a};font-weight:bold;margin-right:8px;`
        switch (kind) {
          case '胶囊要点':
            wrap += `background-color:${bg};padding:5px 14px;border-radius:18px;`
            break
          case '圆点卡片':
          case '数字卡片':
            wrap += `border:1px solid ${mix(s.paper, a, 0.3)};border-radius:7px;padding:10px;`
            if (ordered) marker = two(start + i)
            break
          case '勾选清单':
            marker = '✓'
            badge += `padding:0 3px;border:1px solid ${a};border-radius:3px;`
            break
          case '步骤导轨':
            marker = `步骤 ${n}`
            wrap = `border-left:2px solid ${a};padding:6px 0 10px 14px;`
            badge += 'display:block;font-size:.85em;'
            break
          case '圆标编号':
            marker = n
            badge += `display:inline-block;background-color:${a};color:${contrast(a)};border-radius:18px;min-width:1.65em;line-height:1.65;text-align:center;padding:0 4px;font-size:.9em;`
            break
        }
        return section(wrap, leaf(marker, badge) + body)
      })
      .join(''),
  )
}
