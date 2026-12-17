<script setup lang="ts">
import { ref, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { Editor } from '@tiptap/vue-3'
import { Bold, Italic, Underline, Highlighter } from 'lucide-vue-next'
const props = defineProps<{ editor: Editor; pane: HTMLElement | null }>()
const position = ref<{ top: string; left: string }>()
const tools = [
  ['bold', '加粗', Bold],
  ['italic', '斜体', Italic],
  ['underline', '下划线', Underline],
  ['highlight', '高亮', Highlighter],
] as const
function hide() {
  position.value = undefined
}
function place() {
  const { editor, pane } = props
  const selection = window.getSelection()
  if (
    !pane ||
    !selection?.rangeCount ||
    selection.isCollapsed ||
    !editor.isFocused ||
    !editor.view.dom.contains(selection.anchorNode) ||
    !editor.state.selection.$from.parent.inlineContent
  )
    return hide()
  const bounds = pane.getBoundingClientRect(),
    r = selection.getRangeAt(0).getBoundingClientRect()
  if (r.bottom <= bounds.top || r.top >= bounds.bottom) return hide()
  const top = r.top - 48 > bounds.top ? r.top - 48 : r.bottom + 6
  if (top + 42 > bounds.bottom) return hide()
  position.value = {
    top: top + 'px',
    left:
      Math.max(
        bounds.left + 6,
        Math.min(bounds.right - 146, r.left + r.width / 2 - 70),
      ) + 'px',
  }
}
watch(() => props.editor, hide)
useEventListener(() => props.pane, 'scroll', hide)
useEventListener('resize', hide)
useEventListener('pointerup', place)
useEventListener('keyup', (e) => {
  if (e.key === 'Escape') hide()
  else place()
})
useEventListener(document, 'selectionchange', () => {
  if (window.getSelection()?.isCollapsed) hide()
})
useEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('.selection-tools')) hide()
})
</script>
<template>
  <div
    v-if="position"
    class="selection-tools"
    :style="position"
    @mousedown.prevent
  >
    <button
      class="ico"
      v-for="[mark, label, icon] in tools"
      :key="mark"
      :aria-pressed="editor.isActive(mark)"
      :title="label"
      @click="editor.chain().focus().toggleMark(mark).run()"
    >
      <component :is="icon" />
    </button>
  </div>
</template>
<style scoped>
.selection-tools {
  display: flex;
  position: fixed;
  z-index: 6;
  box-shadow: 0 4px 18px #0b253328;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 4px;
}
.selection-tools .ico[aria-pressed='true'] {
  background: var(--selected);
  color: var(--accent);
}
</style>
