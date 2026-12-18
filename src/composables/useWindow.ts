import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { confirm } from '@tauri-apps/plugin-dialog'
import { win } from '@/services/desktop'
import { useSettingsStore } from '@/stores/settings'
import { useDraftStore } from '@/features/drafts/store'
export function useWindow(busy: Ref<string>, openSettings: () => void) {
  const store = useSettingsStore()
  const draft = useDraftStore()
  if (!win) return
  const current = win
  let closing = false
  async function close(toTray: boolean) {
    if (busy.value || draft.saving || closing) return
    closing = true
    try {
      if (toTray) {
        const hidden = await invoke<boolean>('hide_to_tray').catch(() => false)
        if (hidden) return
      }
      const unsaved = draft.dirty && store.cfg.confirm
      if (toTray || unsaved) {
        const message =
          (toTray ? '系统托盘不可用。' : '') +
          (unsaved ? '原稿有未保存的修改，' : '') +
          '确定退出墨排吗？'
        const accepted = await confirm(message, {
          title: '退出墨排',
          kind: 'warning',
          okLabel: '退出',
          cancelLabel: '取消',
        })
        if (!accepted || busy.value || draft.saving) return
      }
      if (draft.recovery === draft.id) draft.remember('')
      await store.persist()
      await current.destroy()
    } finally {
      closing = false
    }
  }
  const listeners: Promise<() => void>[] = []
  onMounted(() => {
    listeners.push(
      current.onCloseRequested((event) => {
        event.preventDefault()
        return close(store.cfg.closeAction === 'tray')
      }),
      current.listen<'settings' | 'quit'>('tray-action', ({ payload }) => {
        if (payload === 'quit') void close(false)
        else if (payload === 'settings' && !busy.value) openSettings()
      }),
    )
  })
  onBeforeUnmount(() => {
    for (const listener of listeners) void listener.then((stop) => stop())
  })
}
