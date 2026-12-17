<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Paperclip,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Replace,
  Star,
} from 'lucide-vue-next'
import type { Editor } from '@tiptap/vue-3'
import { useDocumentStore } from '@/stores/document'
import { useToast } from '@/composables/useToast'
import { isPicture } from '@/utils/picture'
import { asData } from '@/utils/image'
import { imageRanges } from '../editor/markdownImages'
const props = defineProps<{
  editor: Editor
  area: HTMLTextAreaElement | null
}>()
const emit = defineEmits<{
  insert: [src: string]
  collect: [data: string, name: string]
  update: []
}>()
const manuscript = useDocumentStore()
const notice = useToast()
const expanded = ref(false),
  selected = ref(''),
  hover = ref(''),
  revision = ref(0)
const replaceFile = ref<HTMLInputElement>()
const dimensions = ref<Record<string, string>>({})
const files = computed(() => {
  void revision.value
  const used = manuscript.images.referenced(manuscript.doc)
  return manuscript.images
    .entries()
    .filter(
      (f) =>
        used.has(f.path) ||
        (f.data !== manuscript.bg && f.data !== manuscript.coverImage),
    )
    .map((item) => ({
      ...item,
      used: used.has(item.path),
      name: item.path.slice(7),
    }))
})
const active = computed(
  () => files.value.find((f) => f.path === selected.value) ?? files.value[0],
)
const preview = computed(() => files.value.find((f) => f.path === hover.value))
watch(
  () => props.editor,
  () => {
    selected.value = ''
    hover.value = ''
    expanded.value = false
    dimensions.value = {}
  },
)
function size(data: string) {
  return (
    Math.max(
      1,
      Math.round(((data.length - data.indexOf(',') - 1) * 0.75) / 1024),
    ) + ' KB'
  )
}
function measure(event: Event, path: string) {
  const el = event.target as HTMLImageElement
  dimensions.value[path] = `${el.naturalWidth} × ${el.naturalHeight}`
}
function range(path: string) {
  const area = props.area
  if (area) {
    const result = imageRanges(area.value, props.editor.markdown!).find(
      (r) => r.path === path,
    )
    if (result) return { start: result.start, end: result.end }
  } else {
    let pos = -1
    props.editor.state.doc.descendants((node, p) => {
      if (pos < 0 && isPicture(node.type.name) && node.attrs.src === path)
        pos = p
    })
    if (pos >= 0) return { start: pos, end: pos + 1 }
  }
}
function locate(path: string) {
  selected.value = path
  const r = range(path)
  if (!r) return
  if (props.area) {
    const el = props.area
    el.focus()
    el.setSelectionRange(r.start, r.end)
    // Measure soft wraps up to the selection in an off-screen copy.
    const mirror = el.cloneNode(false) as HTMLTextAreaElement
    mirror.style.cssText = `position:fixed;left:-9999px;top:0;width:${el.clientWidth}px;height:0;min-height:0;visibility:hidden;overflow:hidden`
    mirror.value = el.value.slice(0, r.start) + '|'
    el.after(mirror)
    el.scrollTop = mirror.scrollHeight - el.clientHeight / 2
    mirror.remove()
  } else {
    props.editor.chain().focus().setNodeSelection(r.start).run()
    const el = props.editor.view.nodeDOM(r.start)
    if (el instanceof HTMLElement) el.scrollIntoView({ block: 'center' })
  }
}
function reinsert(path: string) {
  const area = props.area
  if (area) {
    if (area.selectionStart !== area.selectionEnd)
      area.setSelectionRange(area.selectionEnd, area.selectionEnd)
  } else {
    const { selection } = props.editor.state
    if (!selection.empty) props.editor.commands.setTextSelection(selection.to)
  }
  emit('insert', path)
}
function change(path: string, src?: string) {
  const r = range(path)
  if (!r) return notice('请在富文本模式中操作这张图片')
  if (props.area) {
    const el = props.area
    const raw = el.value.slice(r.start, r.end)
    if (src && !raw.includes('](' + path))
      return notice('请在富文本模式中替换引用式图片')
    el.focus()
    el.setSelectionRange(r.start, r.end)
    const replacement = src ? raw.replace('](' + path, '](' + src) : ''
    if (
      !document.execCommand(src ? 'insertText' : 'delete', false, replacement)
    ) {
      el.setRangeText(replacement, r.start, r.end, 'end')
      manuscript.source = el.value
      emit('update')
    }
  } else {
    const { state, view } = props.editor
    const node = state.doc.nodeAt(r.start)!
    view.dispatch(
      src
        ? state.tr.setNodeMarkup(r.start, undefined, { ...node.attrs, src })
        : state.tr.delete(r.start, r.end),
    )
  }
  selected.value = src ?? path
}
async function replace(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0],
    path = active.value?.path,
    editor = props.editor
  input.value = ''
  if (!file || !path) return
  try {
    const data = await asData(file)
    if (!editor.isDestroyed)
      change(path, manuscript.images.add(data, file.name))
  } catch (e) {
    notice(String(e))
  }
}
function clean() {
  if (
    !window.confirm('清理未引用的图片后，撤销也无法恢复这些图片。确定清理吗？')
  )
    return
  manuscript.images.prune(manuscript.doc, manuscript.bg, manuscript.coverImage)
  revision.value++
}
</script>
<template>
  <div v-if="files.length" class="attachments">
    <div class="summary">
      <button :aria-expanded="expanded" @click="expanded = !expanded">
        <Paperclip />图片附件 · {{ files.length
        }}<ChevronDown v-if="expanded" /><ChevronUp v-else />
      </button>
      <button v-if="files.some((f) => !f.used)" class="link" @click="clean">
        清理未使用
      </button>
    </div>
    <template v-if="expanded && active">
      <div class="strip" @mouseleave="hover = ''">
        <button
          v-for="item in files"
          :key="item.path"
          :class="{ picked: active.path === item.path, unused: !item.used }"
          :title="item.name"
          @mouseenter="hover = item.path"
          @click="locate(item.path)"
        >
          <img
            :src="item.data"
            :alt="item.name"
            @load="measure($event, item.path)"
          />
        </button>
      </div>
      <div class="summary" v-if="active">
        <span :title="active.name"
          >{{ active.used ? dimensions[active.path] : '未使用' }} ·
          {{ size(active.data) }}</span
        >
        <button class="ico" title="再次插入" @click="reinsert(active.path)">
          <Plus />
        </button>
        <button
          class="ico"
          title="替换第一处引用"
          :disabled="!active.used"
          @click="replaceFile?.click()"
        >
          <Replace />
        </button>
        <button
          class="ico"
          title="收藏附件"
          @click="emit('collect', active.data, active.name)"
        >
          <Star />
        </button>
        <button
          class="ico"
          title="删除第一处引用"
          :disabled="!active.used"
          @click="change(active.path)"
        >
          <Trash2 />
        </button>
        <input
          type="file"
          ref="replaceFile"
          hidden
          accept="image/png,image/jpeg,image/webp,image/gif"
          @change="replace"
        />
      </div>
      <div v-if="preview" class="enlarged">
        <img :src="preview.data" alt="" /><span>{{ preview.name }}</span>
      </div>
    </template>
  </div>
</template>
<style scoped>
.attachments {
  position: relative;
  border-top: 1px solid var(--line);
  padding: 0 16px;
  flex: none;
  font-size: 12px;
}
.summary,
.summary button,
.strip {
  display: flex;
  align-items: center;
  gap: 6px;
}
.summary {
  min-height: 36px;
}
.summary span {
  margin-right: auto;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.summary .link {
  margin-left: auto;
}
.strip {
  overflow-x: auto;
  padding: 4px 2px;
  gap: 8px;
}
.strip button {
  flex: none;
  border-radius: 6px;
  border: 1px solid var(--line);
  padding: 2px;
}
.strip img {
  width: 50px;
  height: 46px;
  object-fit: contain;
}
.strip .picked {
  outline: 2px solid var(--accent);
}
.unused {
  opacity: 0.6;
}
.enlarged {
  position: absolute;
  left: 18px;
  bottom: calc(100% + 4px);
  max-width: 230px;
  pointer-events: none;
  background: var(--panel);
  padding: 8px;
  box-shadow: 0 4px 18px #0b253330;
  z-index: 6;
  border-radius: 8px;
  overflow-wrap: anywhere;
}
.enlarged img {
  max-height: 200px;
  object-fit: contain;
  margin-bottom: 4px;
}
</style>
