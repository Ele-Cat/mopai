<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import { escapeHtml } from '@/utils/format'
const props = defineProps<{
  area: HTMLTextAreaElement | null
  source: string
}>()
const mirror = ref<HTMLElement>()
// Only paint text. Leave selection, IME, native undo and clipboard in the textarea.
const painted = computed(() => {
  let fence = ''
  return (
    props.source
      .split('\n')
      .map((line) => {
        const safe = escapeHtml(line)
        const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
        if (fence || marker) {
          if (!fence) fence = marker!
          else if (marker?.startsWith(fence) && line.trim() === marker)
            fence = ''
          return `<span class="code">${safe}</span>`
        }
        if (/^#{1,6}\s/.test(line))
          return `<span class="heading">${safe}</span>`
        return safe.replace(
          /^(?:\s*(?:&gt;|[-*+]|\d+\.)\s+)|`[^`]+`|\*\*[^*]+\*\*|!?\[[^\]]*\]\([^)]+\)/g,
          (match) =>
            `<span class="${match.startsWith('`') ? 'code' : 'markup'}">${match}</span>`,
        )
      })
      .join('\n') + '\u200b'
  )
})
function scroll() {
  if (mirror.value && props.area) mirror.value.scrollTop = props.area.scrollTop
}
useEventListener(() => props.area, 'scroll', scroll, { passive: true })
watch(painted, scroll, { flush: 'post' })
</script>
<template>
  <div aria-hidden="true" ref="mirror" class="md-mirror" v-html="painted" />
</template>
<style scoped>
.md-mirror {
  color: var(--ink);
  pointer-events: none;
  user-select: none;
  scrollbar-color: transparent transparent;
}
.md-mirror :deep(.heading),
.md-mirror :deep(.markup) {
  color: var(--accent);
}
.md-mirror :deep(.heading) {
  text-shadow: 0.4px 0 currentColor;
}
.md-mirror :deep(.code) {
  color: #87502d;
  background: var(--bg);
}
.dark .md-mirror :deep(.code) {
  color: #f4c99e;
}
</style>
