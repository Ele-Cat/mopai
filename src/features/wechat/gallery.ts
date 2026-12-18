import {
  components,
  endingStyles,
  profile,
  quoteStyles,
  type Article,
} from '@/config/styles'
import { heading, quotation, divider, codeBlock, list } from './blocks/content'
import { introduction, directory, ending } from './blocks/frontMatter'
import { leaf } from './blocks/base'
import { keywordStyle, media } from './blocks/inline'

const fields = components.shape
export const groups = [
  ['intro', '封面信息卡', fields.intro.unwrap().options],
  ['contents', '文章目录', fields.contents.unwrap().options],
  ['heading', '章节标题', fields.heading.options],
  ['subheading', '二级标题', fields.subheading.unwrap().options],
  ['quote', '引用样式', quoteStyles.options],
  ['divider', '分隔线', fields.divider.options],
  ['bullets', '无序列表', fields.bullets.unwrap().options],
  ['ordered', '有序列表', fields.ordered.unwrap().options],
  ['picture', '图片样式', fields.picture.unwrap().options],
  ['codeStyle', '代码块', fields.codeStyle.unwrap().options],
  ['keywordStyle', '关键词强调', fields.keywordStyle.unwrap().options],
  ['ending', '文章结尾', endingStyles.options],
] as const
export type Part = (typeof groups)[number][0]
export function choice(s: Article, key: Part) {
  return s[key] ?? (s.darkCode ? '深色' : '浅色')
}
const sample = profile.parse({
  label: '生活随笔',
  subtitle: '沿着河岸慢慢走',
  author: '墨排编辑部',
  interaction: '欢迎留言交流',
})
const sampleList = ['收集灵感', '整理笔记']
// Reuse production blocks so the thumbnails reflect the active palette and typography.
export function thumbnail(key: Part, option: string, style: Article) {
  const s = {
    ...style,
    [key]: option,
    gap: 0,
    number: true,
    toc: true,
    signature: '',
    recipe: '通用' as const,
    size: 19,
    line: 1.6,
  }
  switch (key) {
    case 'intro':
      return introduction('慢下来的时光', s, sample, '')
    case 'contents':
      return directory(
        sampleList.map((text) => ({ type: 'heading', text })),
        s,
      )
    case 'heading':
    case 'subheading':
      return heading(leaf('留一点空白'), s, 1, key === 'heading')
    case 'quote':
      return quotation(leaf('好的文字，会呼吸。'), s)
    case 'divider':
      return divider(s)
    case 'bullets':
    case 'ordered':
      return list(
        sampleList.map((x) => leaf(x)),
        s,
        key === 'ordered',
      )
    case 'codeStyle':
      return codeBlock('const day = 1', s)
    case 'keywordStyle':
      return leaf('一次') + leaf('散步', keywordStyle(s)) + leaf('的时间')
    case 'ending':
      return ending(s, sample)
    case 'picture':
      return media(
        {
          type: 'image',
          attrs: { src: sampleImage(), alt: '山间日落', width: '64%' },
        },
        s,
      )
  }
}
let picture = ''
function sampleImage() {
  if (picture) return picture
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 86
  const g = canvas.getContext('2d')!
  g.fillStyle = '#e0edea'
  g.fillRect(0, 0, 160, 86)
  g.fillStyle = '#f6b361'
  g.beginPath()
  g.arc(110, 26, 13, 0, Math.PI * 2)
  g.fill()
  for (const [i, fill] of ['#97bcb1', '#387e72'].entries()) {
    g.fillStyle = fill
    g.beginPath()
    g.moveTo(0, 66 - i * 17)
    g.lineTo(64 - i * 28, 16 + i * 21)
    g.lineTo(108, 61 + i * 10)
    g.lineTo(160, 29 + i * 12)
    g.lineTo(160, 86)
    g.lineTo(0, 86)
    g.fill()
  }
  picture = canvas.toDataURL()
  return picture
}
