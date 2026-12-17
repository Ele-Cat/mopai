import { computed } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
export function useTheme() {
  const { cfg } = storeToRefs(useSettingsStore())
  const darkSystem = usePreferredDark(),
    dark = computed(() =>
      cfg.value.appearance === '跟随系统'
        ? darkSystem.value
        : cfg.value.appearance === '深色',
    )
  return { dark }
}
