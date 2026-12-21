import { defineStore } from 'pinia'
import { computed, ref, watch, onScopeDispose } from 'vue'
import { defaults, parseConfig } from '@/config/schema'
import { saveSettings } from '@/services/storage'
export const useSettingsStore = defineStore('settings', () => {
  const cfg = ref(defaults()),
    error = ref('')
  const red = computed(() => cfg.value.platform === 'red')
  const current = computed(() => cfg.value[cfg.value.platform])
  let ready = false
  let timer: number
  let pending = Promise.resolve()
  function persist() {
    clearTimeout(timer)
    const safe = parseConfig(cfg.value)
    pending = pending
      .then(async () => {
        await saveSettings(safe)
        error.value = ''
      })
      .catch(() => {
        error.value = '配置保存失败，请导出配置备份'
      })
    return pending
  }
  function init(saved: unknown) {
    try {
      if (saved !== undefined) cfg.value = parseConfig(saved)
    } catch {
      error.value = '无法读取配置，已使用默认样式'
    }
    ready = true
  }
  watch(
    cfg,
    () => {
      if (!ready) return
      clearTimeout(timer)
      timer = window.setTimeout(persist, 260)
    },
    { deep: true, flush: 'sync' },
  )
  onScopeDispose(() => clearTimeout(timer))
  return { cfg, error, red, current, init, persist }
})
