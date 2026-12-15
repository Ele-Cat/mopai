import { fonts, recipes, type Article } from './config'
import { escapeHtml as esc, imageURL, text, two, type Node } from './document'

const section = (style: string, body: string) =>
  `<section style="${style}">${body}</section>`
const leaf = (s: string, style = '') =>
  `<span leaf=""${style ? ` style="${style}"` : ''}>${esc(s)}</span>`
const tint = (hex: string) =>
  '#' +
  (hex.slice(1).match(/../g) || [])
    .map((c) => Math.round(parseInt(c, 16) * 0.09 + 232).toString(16))
    .join('')
function inline(n: Node, s: Article): string {
  if (n.type === 'hardBreak') return '<br>'
  if (n.type === 'image') return media(n, s)
  if (!n.text) return (n.content || []).map((v) => inline(v, s)).join('')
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
            丰富: `color:${s.accent};background-color:${tint(s.accent)};`,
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
        style += `background-color:${tint(s.accent)};color:${s.accent};font-family:Consolas,monospace;`
        break
      case 'textStyle':
        if (/^#[\da-f]{6}$|^rgba?\([\d .,]+\)$/i.test(c)) style += `color:${c};`
        break
      case 'link':
        if (/^https?:\/\//i.test(mark.attrs?.href)) href = mark.attrs?.href
        break
    }
  }
  const body = leaf(n.text, style)
  return href
    ? `<a style="color:${s.accent};text-decoration:underline" href="${esc(href)}">${body}</a>`
    : body
}
function media(n: Node, s: Article) {
  const url = n.attrs?.src
  return imageURL(url)
    ? `<img style="display:block;max-width:100%;height:auto;margin:${s.imageGap}px auto;border-radius:${s.radius}px" src="${url}" alt="${esc(n.attrs?.alt || '')}">`
    : leaf(`[请重新插入图片：${n.attrs?.alt || '外部图片'}]`)
}
function titleBlock(n: Node, s: Article, i: number, main: boolean) {
  const a = s.accent
  const label = main
    ? [recipes[s.recipe], s.number ? two(i) : ''].filter(Boolean).join(' ')
    : ''
  const number = label
    ? leaf(
        label,
        `display:inline-block;letter-spacing:1px;font-size:0.82em;margin-right:10px;${s.heading === '色块' ? `padding:1px 7px;background-color:${a};color:#fff;border-radius:4px;` : `color:${a};`}`,
      )
    : ''
  const decoration = {
    色块: '',
    竖线: `border-left:4px solid ${a};padding-left:10px;`,
    下划线: `border-bottom:2px solid ${a};padding-bottom:6px;`,
    居中: 'text-align:center;',
    简约: '',
    标签: `background-color:${tint(a)};padding:7px 10px;border-radius:5px;`,
  }[s.heading]
  return section(
    `font-size:${main ? s.size + 5 : s.size + 2}px;font-weight:bold;line-height:1.55;margin:1.65em 0 .8em;${main ? decoration : `color:${a};`}`,
    number + inline(n, s),
  )
}
function quotation(body: string, s: Article) {
  const a = s.accent
  const decoration = {
    引号: `font-family:${esc(fonts['楷体'])};font-size:1.12em;`,
    边线: `border-left:3px solid ${a};background-color:${tint(a)};`,
    卡片: `background-color:${tint(a)};border-radius:10px;`,
    虚线: `border:1px dashed ${a};border-radius:5px;`,
  }[s.quote]
  return section(
    `margin:${s.gap}px 0;padding:12px 16px;${decoration}`,
    (s.quote === '引号'
      ? leaf('“ ', `font:bold 30px Georgia;color:${a};`)
      : '') + body,
  )
}
export function renderWechat(doc: Node, title: string, s: Article) {
  const nodes = doc.content || [],
    levels = nodes
      .filter((n) => n.type === 'heading')
      .map((n) => Number(n.attrs?.level))
  const main = Math.min(...levels)
  const chapters = nodes.filter(
    (n) => n.type === 'heading' && n.attrs?.level === main,
  )
  let i = 0
  const a = s.accent
  function block(n: Node, nested = false): string {
    const children = n.content || []
    switch (n.type) {
      case 'heading': {
        const isMain = n.attrs?.level === main
        return titleBlock(n, s, isMain ? ++i : i, isMain)
      }
      case 'image':
        return media(n, s)
      case 'blockquote':
        return quotation(children.map((v) => block(v, true)).join(''), s)
      case 'bulletList':
      case 'orderedList':
        return section(
          `margin:0 0 ${s.gap}px;padding-left:6px;`,
          children
            .map((v, j) =>
              section(
                'margin:6px 0;',
                leaf(
                  n.type === 'bulletList'
                    ? '●  '
                    : `${j + (n.attrs?.start || 1)}. `,
                  `color:${a};font-weight:bold;`,
                ) +
                  (v.content || [])
                    .map((item, k) => (k ? block(item, true) : inline(item, s)))
                    .join(''),
              ),
            )
            .join(''),
        )
      case 'codeBlock':
        return section(
          `font-family:Consolas,monospace;white-space:pre-wrap;font-size:.9em;text-align:left;padding:14px;border-radius:7px;margin-bottom:${s.gap}px;${s.darkCode ? 'color:#edf2fa;background-color:#26313d;' : 'color:#333;background-color:#f1f4f6;'}`,
          leaf(text(n)),
        )
      case 'horizontalRule':
        return section(
          `margin:28px auto;text-align:center;color:${a};width:30%;${s.divider === '虚线' ? `border-top:1px dashed ${a};` : ''}`,
          leaf(
            { 短线: '━━━━', 圆点: '•　•　•', 虚线: '', 菱形: '◇' }[s.divider],
          ),
        )
      default:
        return `<p style="margin:${nested ? '3px 0' : `0 0 ${s.gap}px`};${s.indent && !nested ? 'text-indent:2em;' : ''}">${inline(n, s) || '<br>'}</p>`
    }
  }
  const head = title
    ? section(
        `font-size:${s.size + 8}px;font-weight:bold;line-height:1.45;margin-bottom:24px;text-align:left;`,
        leaf(title),
      )
    : ''
  const toc =
    s.toc && chapters.length
      ? section(
          `padding:16px;margin:18px 0;background-color:${tint(a)};border-radius:8px;font-size:.92em;`,
          leaf('文章导读', `font-weight:bold;color:${a};`) +
            chapters
              .map((n, k) =>
                section('margin-top:5px;', leaf(`${two(k + 1)}　${text(n)}`)),
              )
              .join(''),
        )
      : ''
  const sig = s.signature.trim()
    ? section(
        `border-top:1px solid ${tint(a)};margin-top:38px;padding-top:15px;text-align:right;color:${a};font-size:.9em;`,
        leaf(s.signature),
      )
    : ''
  return section(
    `background-color:${s.paper};color:${s.ink};font-family:${esc(fonts[s.font])};font-size:${s.size}px;font-weight:${s.weight};line-height:${s.line};letter-spacing:${s.spacing}px;padding:28px ${s.padding}px;overflow-wrap:anywhere;text-align:${s.justify ? 'justify' : 'left'};`,
    head + toc + nodes.map((n) => block(n)).join('') + sig,
  )
}
export function inspect(html: string) {
  const root = document.createElement('template')
  root.innerHTML = html
  const area = root.content,
    issues: string[] = []
  if (area.querySelector('div,style,script,iframe,[class],[id]'))
    issues.push('包含可能被过滤的标签或属性')
  if (
    [...area.querySelectorAll('[style]')].some((el) =>
      /var\(|position:|grid|gradient/i.test(el.getAttribute('style')!),
    )
  )
    issues.push('存在兼容性较差的 CSS')
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT)
  while (walker.nextNode())
    if (
      walker.currentNode.textContent?.trim() &&
      !walker.currentNode.parentElement?.hasAttribute('leaf')
    ) {
      issues.push('存在未包裹的文本')
      break
    }
  const count = area.querySelectorAll('img').length
  if (count)
    issues.push(`${count} 张内嵌图片，粘贴后请核对，必要时在微信后台重新上传`)
  if (area.textContent?.includes('[请重新插入图片：'))
    issues.push('外部图片未加载，请改用本地图片')
  if (/[\u4e00-\u9fff][,!?;:]/.test(area.textContent || ''))
    issues.push('中文旁有半角标点，请确认')
  if (area.querySelector('a')) issues.push('微信可能限制正文中的外部链接')
  return issues
}
