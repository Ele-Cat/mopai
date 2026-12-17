import { ref, computed } from 'vue'
import { useWindowSize } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
export type View = 'all' | 'write' | 'preview'
export function useLayout() {
  const { cfg } = storeToRefs(useSettingsStore())
  const windowSize = useWindowSize()
  const width = computed(() => Math.max(1100, windowSize.width.value)),
    fold = ref(false),
    view = ref<View>('all')
  // Leave room for the 375px preview and both 1px dividers at the minimum window width.
  const right = computed(() =>
    Math.min(cfg.value.right, Math.max(280, width.value - 345 - 375 - 2)),
  )
  const available = computed(
    () => width.value - 1 - (fold.value ? 0 : right.value + 1),
  )
  const left = computed(() =>
    Math.max(
      345,
      Math.min(
        available.value - 375,
        cfg.value.left || Math.round((available.value * 6) / 11),
      ),
    ),
  )
  function reset() {
    cfg.value.left = 0
    cfg.value.right = 338
  }
  function adjust(isRight: boolean, delta: number) {
    if (isRight)
      cfg.value.right = Math.min(
        450,
        width.value - 722,
        Math.max(280, right.value - delta),
      )
    else
      cfg.value.left = Math.min(
        2400,
        available.value - 375,
        Math.max(345, left.value + delta),
      )
  }
  function resize(e: PointerEvent, isRight = false) {
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    target.onpointermove = (evt) => {
      adjust(
        isRight,
        evt.clientX - (isRight ? width.value - right.value : left.value),
      )
    }
    target.onlostpointercapture = () => {
      target.onpointermove = null
    }
  }
  function toggle(mode: 'write' | 'preview') {
    view.value = view.value === mode ? 'all' : mode
  }
  function toggleStyles() {
    fold.value = view.value === 'all' ? !fold.value : false
    view.value = 'all'
  }
  return {
    fold,
    view,
    width,
    left,
    right,
    reset,
    adjust,
    resize,
    toggle,
    toggleStyles,
  }
}
