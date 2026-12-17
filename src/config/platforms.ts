import type { Component } from 'vue'
import type { Platform } from './schema'
import WechatPreview from '@/features/wechat/components/WechatPreview.vue'
import WechatSettings from '@/features/wechat/components/WechatSettings.vue'
import WechatActions from '@/features/wechat/components/WechatActions.vue'
import CardPreview from '@/features/xiaohongshu/components/CardPreview.vue'
import CardSettings from '@/features/xiaohongshu/components/CardSettings.vue'
import CardActions from '@/features/xiaohongshu/components/CardActions.vue'

interface PlatformViews {
  label: string
  preview: Component
  settings: Component
  actions: Component
}
export const platforms = {
  wechat: {
    label: '公众号',
    preview: WechatPreview,
    settings: WechatSettings,
    actions: WechatActions,
  },
  red: {
    label: '小红书',
    preview: CardPreview,
    settings: CardSettings,
    actions: CardActions,
  },
} satisfies Record<Platform, PlatformViews>
