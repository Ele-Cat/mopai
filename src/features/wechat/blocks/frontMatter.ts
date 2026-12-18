import type { Article, Profile } from '@/config/styles'
import type { Node } from '@/types/document'
import { imageURL } from '@/utils/image'
import { text } from '@/utils/document'
import { two } from '@/utils/format'
import { section, leaf, contrast, tint, mix, gradientCard } from './base'

export function introduction(
  title: string,
  s: Article,
  p: Profile,
  hero: string,
) {
  const { intro, accent } = s
  const filled = intro === '色块'
  const ink = filled ? contrast(accent) : s.ink
  const color = filled ? ink : accent
  const wrap = {
    极简: '',
    居中: 'text-align:center;padding:12px 0;',
    杂志: `border-top:4px solid ${accent};padding:14px 0;border-bottom:1px solid ${accent};`,
    色块: `background-color:${accent};padding:20px;`,
    信息卡: `background-color:${tint(s)};border-radius:12px;padding:18px;`,
  }[intro]
  const picture = imageURL(hero)
    ? `<img alt="" src="${hero}" style="display:block;width:100%;height:auto;border-radius:${s.radius}px;">`
    : ''
  if (
    intro === '极简' &&
    !picture &&
    !p.label.trim() &&
    !p.subtitle.trim() &&
    !p.tags.trim()
  ) {
    return title.trim()
      ? section(
          `font-size:${s.size + 8}px;font-weight:bold;line-height:1.45;margin-bottom:24px;text-align:left;`,
          leaf(title),
        )
      : ''
  }
  const fields = [
    p.label.trim()
      ? leaf(
          p.label,
          `font-size:12px;font-weight:bold;color:${color};letter-spacing:1px;`,
        )
      : '',
    title.trim()
      ? leaf(
          title,
          `font-size:${s.size + (intro === '杂志' ? 12 : 8)}px;font-weight:bold;line-height:1.45;`,
        )
      : '',
    p.subtitle.trim()
      ? leaf(p.subtitle, 'font-size:.96em;line-height:1.65;')
      : '',
    p.tags.trim()
      ? leaf(
          p.tags
            .split(/[,，、|·]+/)
            .map((tag) => tag.trim())
            .filter(Boolean)
            .join('  ·  '),
          `color:${color};font-size:13px;`,
        )
      : '',
  ]
  if (intro === '杂志') fields.splice(2, 0, picture)
  else fields.unshift(picture)
  const items = fields.filter(Boolean)
  if (!items.length) return ''
  return section(
    `margin-bottom:24px;text-align:left;color:${ink};${wrap}`,
    items.map((v, i) => section(i ? 'margin-top:10px;' : '', v)).join(''),
  )
}
export function directory(chapters: Node[], s: Article) {
  if (!s.toc || !chapters.length) return ''
  const { contents, accent } = s
  const card = contents === '卡片目录'
  const line = contents === '时间轴'
  const simple = contents === '简约目录'
  const entries = chapters
    .map((n, k) => {
      const number = leaf(
        line ? '●' : simple ? '—' : two(k + 1),
        `color:${accent};margin-right:10px;font-weight:600;${contents === '数字目录' ? `background-color:${tint(s)};padding:2px 6px;border-radius:4px;` : ''}`,
      )
      return section(
        line
          ? `border-left:1px solid ${accent};padding:4px 0 4px 12px;`
          : 'margin-top:6px;',
        number + leaf(text(n)),
      )
    })
    .join('')
  return section(
    `margin:18px 0;font-size:.92em;text-align:left;${card ? `padding:16px;background-color:${tint(s)};border-radius:8px;` : ''}`,
    section(
      'margin-bottom:8px;',
      leaf('文章导读', `font-weight:bold;color:${accent};`),
    ) + entries,
  )
}
function authorCard(s: Article, p: Profile, signature: string) {
  const author = p.author.trim()
  const bio = p.bio.trim()
  const edge = mix(s.paper, s.accent, 0.28)
  const items: string[] = []
  if (author || bio) {
    const name = author
      ? leaf(
          author,
          `font-weight:bold;border-bottom:1px dashed ${edge};padding-bottom:2px;`,
        )
      : ''
    const intro =
      author && bio
        ? leaf('我是 ') + name + leaf('，' + bio)
        : name || leaf(bio)
    items.push(
      section(
        `margin-bottom:6px;font:bold 11px/1.7 Arial,sans-serif;letter-spacing:1.6px;color:${s.accent};`,
        leaf('ABOUT AUTHOR'),
      ) + section('font-weight:500;', intro),
    )
  }
  if (signature) items.push(leaf(signature, `color:${s.accent};`))
  if (p.interaction.trim())
    items.push(leaf(p.interaction, 'white-space:pre-wrap;'))
  if (!items.length) return ''
  return section(
    `margin-top:38px;padding:16px 18px;font-size:.92em;text-align:left;${gradientCard(s)}`,
    items.map((v, i) => section(i ? 'margin-top:10px;' : '', v)).join(''),
  )
}
export function ending(s: Article, p: Profile) {
  const a = s.accent
  const signature = p.signature.trim() || s.signature.trim()
  if (s.ending === '作者卡片') return authorCard(s, p, signature)
  const center = s.ending === '互动引导'
  const divider = s.ending === '结束分隔'
  const items = [
    divider
      ? section(
          'text-align:center;margin-bottom:16px;',
          leaf('—  END  —', `letter-spacing:2px;color:${a};`),
        )
      : '',
    p.author.trim()
      ? section(
          '',
          leaf(p.author, `font-weight:bold;color:${a};font-size:1.08em;`),
        )
      : '',
    p.bio.trim() ? section('margin-top:4px;', leaf(p.bio)) : '',
    signature ? section(`color:${a};`, leaf(signature)) : '',
    p.interaction.trim()
      ? section(
          `margin-top:12px;white-space:pre-wrap;${center ? `padding:12px;background-color:${a};color:${contrast(a)};font-weight:bold;` : ''}`,
          leaf(p.interaction),
        )
      : '',
  ].join('')
  if (!items) return ''
  return section(
    `margin-top:38px;font-size:.9em;text-align:${center || divider ? 'center' : 'right'};border-top:1px solid ${mix(s.paper, a, 0.3)};padding-top:15px;`,
    items,
  )
}
