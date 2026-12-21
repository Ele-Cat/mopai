import { z } from 'zod'
import { article, card, theme, components, profile } from './styles'
import { articles } from '@/features/wechat/presets'
import { cards } from '@/features/xiaohongshu/presets'
function presets<T extends z.ZodType>(value: T) {
  return z
    .array(z.object({ name: z.string().trim().min(1).max(24), value }))
    .max(60)
    .default([])
}
const schema = z.object({
  version: z.literal(1),
  appearance: z.enum(['跟随系统', '浅色', '深色']).default('跟随系统'),
  platform: z.enum(['wechat', 'red']).default('wechat'),
  scrollSync: z.enum(['off', 'follow', 'both']).default('both'),
  mode: z.enum(['rich', 'md']).default('rich'),
  autoCheckUpdates: z.boolean().default(true),
  skippedUpdate: z.string().max(64).default(''),
  autoSave: z.boolean().default(false),
  saveInterval: z
    .union([z.literal(15), z.literal(30), z.literal(60), z.literal(300)])
    .default(30),
  closeAction: z.enum(['tray', 'exit']).default('tray'),
  confirm: z.boolean().default(true),
  previewDevice: z.enum(['normal', 'phone', 'desktop']).default('normal'),
  previewTone: z.enum(['默认', '暖白', '深灰']).default('默认'),
  left: z.number().min(0).max(2400).default(0),
  right: z.number().min(280).max(450).default(338),
  wechat: article.default(articles[0].style),
  red: card.default(cards[0].style),
  onlyWechatTheme: z.boolean().default(false),
  themes: presets(theme),
  componentPresets: presets(components),
  profiles: presets(profile),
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
export type Platform = Settings['platform']
