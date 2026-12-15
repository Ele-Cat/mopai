import { z } from 'zod'
import { defineStore } from 'pinia'
import { ref, watch, toRaw } from 'vue'
import { isTauri } from '@tauri-apps/api/core'
import { load } from '@tauri-apps/plugin-store'

export const desktop = isTauri()
export const fonts = {
  黑体: '"Microsoft YaHei", "PingFang SC", sans-serif',
  宋体: '"Songti SC", SimSun, serif',
  楷体: 'KaiTi, STKaiti, serif',
  等宽: 'Consolas, "Microsoft YaHei", monospace',
}
export const sizes = {
  '3:4': [1080, 1440],
  '1:1': [1080, 1080],
  '4:3': [1440, 1080],
  '9:16': [1080, 1920],
}
export const recipes = {
  通用: '',
  教程: 'STEP',
  盘点: 'TOOL',
  测评: 'TEST',
  观点: '观点',
  随笔: '',
  案例: 'CASE',
}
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
const article = common.extend({
  heading: z.enum(['色块', '竖线', '下划线', '居中', '简约', '标签']),
  quote: z.enum(['引号', '边线', '卡片', '虚线']),
  divider: z.enum(['短线', '圆点', '虚线', '菱形']),
  recipe: z
    .enum(['通用', '教程', '盘点', '测评', '观点', '随笔', '案例'])
    .default('通用'),
  emphasis: z.enum(['原样', '克制', '标准', '丰富']).default('标准'),
  number: z.boolean().default(true),
  toc: z.boolean().default(false),
  indent: z.boolean().default(false),
  justify: z.boolean().default(true),
  darkCode: z.boolean().default(true),
  imageGap: z.number().min(0).max(48).default(20),
  signature: z.string().max(100).default(''),
})
const card = common.extend({
  ratio: z.enum(['3:4', '1:1', '4:3', '9:16']).default('3:4'),
  cover: z.boolean().default(true),
  page: z.boolean().default(true),
  watermark: z.string().max(36).default(''),
  gradient: z.boolean().default(false),
})
export type Article = z.infer<typeof article>
export type Card = z.infer<typeof card>
const wechatSeeds = [
  ['微信经典', '#07966b', '色块', '边线', '圆点'],
  ['极简白', '#30343b', '简约', '引号', '短线'],
  ['知识蓝', '#326bd2', '标签', '卡片', '虚线'],
  ['松林绿', '#47755d', '居中', '引号', '菱形'],
  ['奶油咖', '#a36e42', '下划线', '卡片', '圆点'],
  ['胭脂红', '#bf4356', '竖线', '虚线', '短线'],
  ['科技紫', '#7451cf', '色块', '卡片', '菱形'],
  ['高级灰', '#596d82', '下划线', '边线', '虚线'],
]
export const articles = wechatSeeds.map(
  ([name, accent, heading, quote, divider], index) => ({
    name,
    style: article.parse({
      index,
      accent,
      heading,
      quote,
      divider,
      ink: '#343b40',
      paper: index === 4 ? '#fffcf7' : '#ffffff',
      font: index === 3 ? '宋体' : '黑体',
      number: index !== 1,
      line: index === 3 ? 2.1 : 1.85,
    }),
  }),
)
const cardSeeds = [
  ['清新薄荷', '#097d63', '#e3f6ec', '#113d34'],
  ['极简白纸', '#212733', '#ffffff', '#232630'],
  ['奶油日记', '#ab6643', '#fff2dc', '#543b2a'],
  ['复古手账', '#855432', '#ede2c7', '#43382c'],
  ['黑金杂志', '#e6c382', '#22211e', '#fff8eb'],
  ['知识便签', '#2259bb', '#edf3ff', '#102855'],
  ['多巴胺彩色', '#d63665', '#fff092', '#451c41'],
  ['深夜阅读', '#bda5fc', '#212339', '#f5efff'],
]
export const cards = cardSeeds.map(([name, accent, paper, ink], index) => ({
  name,
  style: card.parse({
    index,
    accent,
    paper,
    ink,
    font: [3, 4].includes(index) ? '宋体' : '黑体',
    size: 17,
    line: 1.65,
    padding: 28,
    gradient: index === 7,
  }),
}))
const schema = z.object({
  version: z.literal(1),
  appearance: z.enum(['跟随系统', '浅色', '深色']).default('跟随系统'),
  platform: z.enum(['wechat', 'red']).default('wechat'),
  mode: z.enum(['rich', 'md']).default('rich'),
  confirm: z.boolean().default(true),
  left: z.number().min(0).max(2400).default(0),
  right: z.number().min(280).max(450).default(324),
  wechat: article.default(articles[0].style),
  red: card.default(cards[0].style),
  myArticles: z
    .array(z.object({ name: z.string().max(24), style: article }))
    .max(60)
    .default([]),
  myCards: z
    .array(z.object({ name: z.string().max(24), style: card }))
    .max(60)
    .default([]),
  directory: z.string().max(1024).default(''),
})
export type Settings = z.infer<typeof schema>
export function parseConfig(value: unknown) {
  return structuredClone(schema.parse(value))
}
export function defaults() {
  return parseConfig({ version: 1 })
}
export const useConfig = defineStore('settings', () => {
  const cfg = ref(defaults()),
    error = ref('')
  let store: Awaited<ReturnType<typeof load>> | undefined
  let pending = Promise.resolve()
  function persist() {
    const safe = schema.parse(toRaw(cfg.value))
    pending = pending
      .then(async () => {
        if (desktop) {
          if (!store) throw Error('配置文件不可用')
          await store.set('settings', safe)
          await store.save()
        } else localStorage.setItem('mopai.settings', JSON.stringify(safe))
      })
      .catch(() => {
        error.value = '配置保存失败，请导出配置备份'
      })
    return pending
  }
  async function init() {
    try {
      if (desktop)
        store = await load('settings.json', { autoSave: false, defaults: {} })
      const saved = store
        ? await store.get('settings')
        : JSON.parse(localStorage.getItem('mopai.settings') || 'null')
      if (saved) cfg.value = parseConfig(saved)
    } catch {
      error.value = '无法读取配置，已使用默认样式'
    }
    let timer: number
    watch(
      cfg,
      () => {
        clearTimeout(timer)
        timer = window.setTimeout(persist, 260)
      },
      { deep: true },
    )
  }
  return { cfg, error, init, persist }
})
