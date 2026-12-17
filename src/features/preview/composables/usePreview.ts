import {
  computed,
  ref,
  reactive,
  provide,
  inject,
  watch,
  type InjectionKey,
} from 'vue'
import { usePagination } from '@/features/xiaohongshu/composables/usePagination'
import { renderWechat } from '@/features/wechat/renderer'
import { inspect } from '@/features/wechat/inspector'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
// Share one pagination job and the same rendered output across preview and export.
const previewKey: InjectionKey<ReturnType<typeof providePreview>> =
  Symbol('preview')
export function providePreview() {
  const { cfg, red } = storeToRefs(useSettingsStore())
  const { title, renderDoc, copy, coverImage, keywords } =
    storeToRefs(useDocumentStore())
  const copyMode = ref(false)
  const pagination = usePagination()
  watch([red, copyMode], () => {
    pagination.index.value = 0
  })
  const article = computed(() =>
    renderWechat(
      renderDoc.value,
      title.value,
      cfg.value.wechat,
      copy.value,
      coverImage.value,
      keywords.value,
    ),
  )
  const html = computed(() => article.value.html)
  const bodyStart = computed(() => article.value.bodyStart)
  const issues = computed(() => inspect(html.value))
  const preview = reactive({ ...pagination, copyMode, html, bodyStart, issues })
  provide(previewKey, preview)
  return preview
}
export function usePreview() {
  const preview = inject(previewKey)
  if (!preview) throw new Error('Preview provider missing')
  return preview
}
