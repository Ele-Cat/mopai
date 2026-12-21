import { shortcutKey } from '@/services/desktop'
import type { Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { ExportAction } from './useExport'
import type { View } from './useLayout'
import { useSettingsStore } from '@/stores/settings'
interface Shortcuts {
  busy: Ref<string>
  view: Ref<View>
  toggle: (mode: 'write' | 'preview') => void
  save: (as: boolean) => void
  open: () => void
  settings: () => void
  output: (action?: ExportAction) => Promise<void>
}
export function useShortcuts({
  busy,
  view,
  toggle,
  open,
  save,
  settings,
  output,
}: Shortcuts) {
  const store = useSettingsStore()
  function keys(e: KeyboardEvent) {
    if (busy.value || document.querySelector('dialog[open]')) return
    if (e.key === 'Escape') {
      view.value = 'all'
      return
    }
    if (e.key === 'F11') {
      e.preventDefault()
      toggle('write')
      return
    }
    if (!shortcutKey(e)) return
    switch (e.key.toLowerCase()) {
      case 's':
        save(e.shiftKey)
        break
      case 'o':
        open()
        break
      case '1':
        store.cfg.platform = 'wechat'
        break
      case '2':
        store.cfg.platform = 'red'
        break
      case ',':
        settings()
        break
      case 'c':
        if (!e.shiftKey) return
        void output()
        break
      case 'e':
        void output(store.red ? 'all' : 'html')
        break
      case 'r':
        break
      default:
        return
    }
    e.preventDefault()
  }
  useEventListener(window, 'keydown', keys)
}
