import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { win } from '@/services/desktop'
import { useSettingsStore } from '@/stores/settings'
import { useDraftStore } from '@/features/drafts/store'
export function useWindow(busy: Ref<string>) {
  const store = useSettingsStore()
  const draft = useDraftStore()
  if (!win) return
  const current = win
  let listener: Promise<() => void> | undefined
  onMounted(() => {
    listener = current.onCloseRequested(async (e) => {
      e.preventDefault()
      if (busy.value || draft.saving) return
      if (
        draft.dirty &&
        store.cfg.confirm &&
        !window.confirm('原稿有未保存的修改，确定退出墨排吗？')
      )
        return
      if (draft.recovery === draft.id) draft.remember('')
      await store.persist()
      await current.destroy()
    })
  })
  onBeforeUnmount(() => {
    void listener?.then((stop) => stop())
  })
}
