import { z } from 'zod'
const color = z.string().regex(/^#[a-f\d]{6}$/i)
const common = z.object({
  index: z.number().int().min(0).max(7),
  accent: color,
  ink: color,
  paper: color,
  font: z.enum(['黑体', '宋体', '楷体', '等宽']).default('黑体'),
  line: z.number().min(1.2).max(2.6).default(1.85),
  size: z.number().min(12).max(24).default(16),
  gap: z.number().min(0).max(40).default(18),
  padding: z.number().min(0).max(48).default(18),
  spacing: z.number().min(0).max(4).default(0.5),
  weight: z.enum(['400', '500', '600']).default('400'),
  radius: z.number().min(0).max(36).default(6),
})
export const theme = common.extend({
  texture: z
    .enum(['纯色', '网格', '纸感', '点阵', '雾白', '青绿'])
    .default('纯色'),
  textureColor: color.default('#507d73'),
  intensity: z.number().int().min(0).max(100).default(18),
})
export const quoteStyles = z.enum(['引号', '边线', '卡片', '虚线', '便签'])
export const endingStyles = z.enum([
  '简约署名',
  '作者卡片',
  '互动引导',
  '结束分隔',
])
export const components = z.object({
  intro: z.enum(['极简', '居中', '杂志', '色块', '信息卡']).default('极简'),
  contents: z
    .enum(['卡片目录', '简约目录', '数字目录', '时间轴'])
    .default('卡片目录'),
  subheading: z
    .enum(['简约', '下划线', '圆点', '短线', '编号'])
    .default('简约'),
  bullets: z
    .enum(['普通圆点', '胶囊要点', '圆点卡片', '勾选清单'])
    .default('普通圆点'),
  ordered: z
    .enum(['普通编号', '数字卡片', '步骤导轨', '圆标编号'])
    .default('普通编号'),
  picture: z
    .enum(['原始', '圆角', '阴影', '边框', '相框', '图注'])
    .default('圆角'),
  // Map previously saved standalone gradients to the corresponding cards.
  ending: z
    .preprocess(
      (value) => (value === '渐变作者卡片' ? '作者卡片' : value),
      endingStyles,
    )
    .default('简约署名'),
  keywordStyle: z
    .enum(['下划线', '主题色', '荧光笔', '背景块', '关闭'])
    .default('下划线'),
  codeStyle: z.enum(['深色', '浅色', '终端']).optional(),
  heading: z.enum([
    '色块',
    '竖线',
    '下划线',
    '居中',
    '简约',
    '标签',
    '编号',
    '渐变',
  ]),
  quote: z.preprocess(
    (value) => (value === '渐变' ? '卡片' : value),
    quoteStyles,
  ),
  divider: z.enum(['短线', '圆点', '虚线', '菱形', '双线', '星号']),
  recipe: z
    .enum(['通用', '教程', '盘点', '测评', '观点', '随笔', '案例'])
    .default('通用'),
  emphasis: z.enum(['原样', '克制', '标准', '丰富']).default('标准'),
  number: z.boolean().default(true),
  toc: z.boolean().default(false),
  darkCode: z.boolean().default(true),
  imageGap: z.number().min(0).max(48).default(20),
})
export const profile = z.object({
  label: z.string().max(36).default(''),
  subtitle: z.string().max(120).default(''),
  tags: z.string().max(100).default(''),
  author: z.string().max(48).default(''),
  bio: z.string().max(120).default(''),
  signature: z.string().max(100).default(''),
  interaction: z.string().max(180).default(''),
})
export type Profile = z.infer<typeof profile>
export const article = theme.extend({
  ...components.shape,
  indent: z.boolean().default(false),
  justify: z.boolean().default(true),
  // Kept for reading version 1 templates and drafts.
  signature: z.string().max(100).default(''),
})
export const card = common.extend({
  ratio: z.enum(['3:4', '1:1', '4:3', '9:16']).default('3:4'),
  cover: z.boolean().default(true),
  page: z.boolean().default(true),
  watermark: z.string().max(36).default(''),
  gradient: z.boolean().default(false),
})
export type Article = z.infer<typeof article>
export type Card = z.infer<typeof card>
