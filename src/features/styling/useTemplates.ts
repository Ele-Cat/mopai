import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { articles } from '@/features/wechat/presets'
import { cards } from '@/features/xiaohongshu/presets'
import type { Card, Article } from '@/config/styles'
export function useTemplates() {
  const { cfg, red, current } = storeToRefs(useSettingsStore())
  const { bg } = storeToRefs(useDocumentStore())
  const library = computed(() => (red.value ? cards : articles))
  const mine = computed(() =>
    red.value ? cfg.value.myCards : cfg.value.myArticles,
  )
  function apply(v: Card | Article) {
    if ('cover' in v) cfg.value.red = { ...v }
    else cfg.value.wechat = { ...v }
    if (red.value) bg.value = ''
  }
  return { cfg, red, current, library, mine, apply }
}
