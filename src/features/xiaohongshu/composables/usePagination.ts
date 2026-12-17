import { computed, watch, ref, shallowRef } from 'vue'
import { sizes } from '../presets'
import { paginate } from '../pagination'
import { frame, type Page } from '../renderer'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
export function usePagination() {
  const { cfg, red } = storeToRefs(useSettingsStore())
  const { title, renderDoc, bg, has } = storeToRefs(useDocumentStore())
  const pages = shallowRef<Page[]>([])
  const index = ref(0),
    paginating = ref(false),
    pageError = ref('')
  watch(
    [renderDoc, title, () => ({ ...cfg.value.red }), red],
    ([source, heading, style], _, cleanup) => {
      let cancelled = false
      pages.value = []
      pageError.value = ''
      paginating.value = red.value && has.value
      if (!paginating.value) return
      const id = window.setTimeout(async () => {
        try {
          await document.fonts.ready
          if (cancelled) return
          const result = await paginate(source, heading, style)
          if (!cancelled) {
            pages.value = result
            index.value = Math.max(0, Math.min(index.value, result.length - 1))
          }
        } catch (e) {
          if (!cancelled) pageError.value = String(e)
        } finally {
          if (!cancelled) paginating.value = false
        }
      }, 100)
      cleanup(() => {
        cancelled = true
        clearTimeout(id)
      })
    },
    { immediate: true },
  )
  const cardHTML = (i: number) =>
    frame(cfg.value.red, pages.value[i], i, pages.value.length, bg.value)
  const dims = computed(() => sizes[cfg.value.red.ratio].map((n) => n / 3))
  return { pages, index, paginating, pageError, cardHTML, dims }
}
