<script setup lang="ts">
import { computed, ref } from 'vue'
import { onClickOutside, useEventListener, useScroll } from '@vueuse/core'
import { ListTree, ArrowUp } from 'lucide-vue-next'
import type { Editor } from '@tiptap/vue-3'
import { useDocumentStore } from '@/stores/document'
import { markdownOffsets } from '../markdownOffsets'
const props = defineProps<{
  editor: Editor
  area: HTMLTextAreaElement | null
  writing: HTMLElement | null
}>()
const doc = useDocumentStore()
const root = ref<HTMLElement>(),
  show = ref(false)
const pane = computed(() => props.area ?? props.writing)
const { y, measure } = useScroll(pane, { observe: true })
const progress = computed(() => {
  const el = pane.value
  if (!el || !y.value) return 0
  return Math.min(
    100,
    Math.round(
      (100 * y.value) / Math.max(1, el.scrollHeight - el.clientHeight),
    ),
  )
})
onClickOutside(root, () => (show.value = false))
useEventListener('keydown', (e) => {
  if (e.key === 'Escape') show.value = false
})
const headings = computed(() => {
  if (!show.value) return []
  const list: { label: string; level: number; pos: number; index: number }[] =
    []
  props.editor.state.doc.forEach((node, pos, index) => {
    if (node.type.name === 'heading')
      list.push({
        label: node.textContent || '无标题',
        level: node.attrs.level,
        pos,
        index,
      })
  })
  return list
})
function top() {
  show.value = false
  pane.value?.scrollTo(0, 0)
}
function jump(pos: number, index: number) {
  show.value = false
  const { area, editor, writing } = props
  if (area) {
    const offsets = markdownOffsets(
      area,
      doc.doc.content ?? [],
      (text) => editor.markdown?.instance.lexer(text) ?? [],
    )
    area.scrollTop =
      offsets.get(index) ??
      (area.scrollHeight * index) / (doc.doc.content?.length || 1)
  } else if (writing) {
    const el = editor.view.nodeDOM(pos)
    if (el instanceof HTMLElement)
      writing.scrollTop +=
        el.getBoundingClientRect().top -
        writing.getBoundingClientRect().top -
        16
  }
  measure()
}
</script>
<template>
  <footer class="foot" ref="root">
    <button aria-label="文章大纲" :aria-expanded="show" @click="show = !show">
      <ListTree />大纲</button
    ><i class="sep" />
    <span>{{ doc.words }} 字　·　约 {{ Math.ceil(doc.words / 400) }} 分钟</span>
    <button
      class="progress"
      :disabled="!progress"
      title="返回顶部"
      @click="pane?.scrollTo(0, 0)"
    >
      <ArrowUp v-if="progress" />{{ progress }}%
    </button>
    <div class="flyout" v-if="show">
      <button @click="top">{{ doc.title || '文章顶部' }}</button>
      <button
        v-for="h in headings"
        :key="h.pos"
        :style="{ paddingLeft: 10 + 10 * (h.level - 1) + 'px' }"
        @click="jump(h.pos, h.index)"
      >
        {{ h.label }}
      </button>
      <p v-if="!headings.length" class="muted">添加章节标题后可从这里跳转</p>
    </div>
  </footer>
</template>
<style scoped>
.foot {
  position: relative;
  height: 44px;
  border-top: 1px solid var(--line);
  font-size: 13px;
  color: var(--soft);
  padding: 0 14px;
  white-space: nowrap;
}
.foot button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px;
  border-radius: 5px;
}
.foot button:enabled:hover {
  color: var(--accent);
  background: var(--bg);
}
.progress {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
.progress:disabled {
  opacity: 1;
}
.flyout {
  bottom: 40px;
  left: 12px;
  min-width: 224px;
  max-width: calc(100% - 24px);
}
.flyout button {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
.flyout button:first-child {
  font-weight: 600;
}
.flyout p {
  padding: 8px;
}
</style>
