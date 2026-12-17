<script setup lang="ts">
import { computed, ref, watch, watchEffect, onBeforeUnmount } from 'vue'
import { NodeSelection } from '@tiptap/pm/state'
import type { Editor } from '@tiptap/vue-3'
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Star,
  Trash2,
  Replace,
  Settings2,
  Maximize2,
} from 'lucide-vue-next'
import { isPicture, options } from '@/utils/picture'
import { useDocumentStore } from '@/stores/document'
import { asData } from '@/utils/image'
import { useToast } from '@/composables/useToast'
const props = defineProps<{
  editor: Editor
  revision: number
  pane: HTMLElement | null
}>()
const emit = defineEmits<{ collect: [data: string, name: string] }>()
const documentStore = useDocumentStore()
const notice = useToast()
const file = ref<HTMLInputElement>(),
  bar = ref<HTMLElement>()
const more = ref(false),
  coords = ref<{
    x: number
    y: number
    right: number
    bottom: number
    handle: boolean
  }>()
const current = computed(() => {
  void props.revision
  const { selection } = props.editor.state
  if (
    !(selection instanceof NodeSelection) ||
    !isPicture(selection.node.type.name)
  )
    return
  const node = selection.node,
    inline = node.type.name === 'inlineImage'
  return {
    at: selection.from,
    node,
    inline,
    layout: options(node.attrs, inline),
    data: documentStore.images.resolve(node.attrs.src),
  }
})
watch(
  () => current.value?.at,
  () => (more.value = false),
)
function target() {
  return (
    current.value &&
    (props.editor.view.nodeDOM(current.value.at) as HTMLImageElement | null)
  )
}
function place() {
  const image = target(),
    pane = props.pane
  if (!image || !pane) {
    coords.value = undefined
    return
  }
  const r = image.getBoundingClientRect(),
    b = pane.getBoundingClientRect()
  if (r.bottom <= b.top || r.top >= b.bottom) {
    coords.value = undefined
    return
  }
  const w = bar.value?.offsetWidth ?? 300,
    h = bar.value?.offsetHeight ?? 40
  const x = Math.max(
    b.left + 6,
    Math.min(r.left + (r.width - w) / 2, b.right - w - 6),
  )
  const y =
    r.top - h - 8 > b.top
      ? r.top - h - 8
      : Math.min(b.bottom - h - 4, Math.max(b.top + 4, r.bottom + 8))
  coords.value = {
    x,
    y,
    right: (current.value?.layout.align === 'right' ? r.left : r.right) - 10,
    bottom: r.bottom - 10,
    handle: r.bottom < b.bottom + 2 || !!cancelDrag,
  }
}
watchEffect(
  (cleanup) => {
    const el = target(),
      pane = props.pane
    if (!el || !pane) {
      coords.value = undefined
      return
    }
    const observer = new ResizeObserver(place)
    for (const node of [el, pane, bar.value]) if (node) observer.observe(node)
    pane.addEventListener('scroll', place)
    place()
    cleanup(() => {
      observer.disconnect()
      pane.removeEventListener('scroll', place)
    })
  },
  { flush: 'post' },
)
function update(attrs: Record<string, unknown>) {
  const item = current.value
  if (!item) return
  const { state, view } = props.editor
  const tr = state.tr.setNodeMarkup(item.at, undefined, {
    ...item.node.attrs,
    ...attrs,
  })
  view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, item.at)))
}
function width(value: string) {
  const inline = current.value?.inline
  const n = Math.round(
    Math.min(inline ? 96 : 100, Math.max(inline ? 12 : 10, Number(value))),
  )
  update({ width: value ? n + (inline ? 'px' : '%') : null })
}
async function replace(e: Event) {
  const input = e.target as HTMLInputElement,
    next = input.files?.[0],
    item = current.value
  input.value = ''
  if (!item || !next) return
  try {
    const data = await asData(next)
    if (item.node === current.value?.node)
      update({ src: documentStore.images.add(data, next.name) })
  } catch (e) {
    notice(String(e))
  }
}
function collect() {
  const item = current.value
  if (item?.data)
    emit('collect', item.data, item.node.attrs.src.split('/').pop())
}
let cancelDrag: (() => void) | undefined
onBeforeUnmount(() => cancelDrag?.())
function resize(event: PointerEvent) {
  const img = target(),
    item = current.value
  if (!img || !item) return
  const button = event.currentTarget as HTMLElement
  const original = img.style.width,
    start = img.getBoundingClientRect().width
  const unit = item.inline ? 1 : (img.parentElement?.clientWidth || 1) / 100
  const anchor = item.inline ? 'left' : item.layout.align || 'center'
  const factor = anchor === 'center' ? 2 : anchor === 'right' ? -1 : 1
  let size = 0
  function move(e: PointerEvent) {
    size = Math.round(
      Math.min(
        item!.inline ? 96 : 100,
        Math.max(
          item!.inline ? 12 : 10,
          (start + (e.clientX - event.clientX) * factor) / unit,
        ),
      ),
    )
    img!.style.width = size + (item!.inline ? 'px' : '%')
    place()
  }
  function finish(e?: PointerEvent) {
    button.removeEventListener('pointermove', move)
    button.removeEventListener('pointerup', finish)
    button.removeEventListener('lostpointercapture', finish)
    img!.style.width = original
    cancelDrag = undefined
    if (e?.type === 'pointerup' && size && item?.node === current.value?.node)
      width(String(size))
  }
  cancelDrag = finish
  button.setPointerCapture(event.pointerId)
  button.addEventListener('pointermove', move)
  button.addEventListener('pointerup', finish)
  button.addEventListener('lostpointercapture', finish)
}
</script>
<template>
  <template v-if="current && coords">
    <div
      ref="bar"
      class="picture-bar"
      :style="{ left: coords.x + 'px', top: coords.y + 'px' }"
      @mousedown.self.prevent
    >
      <div class="commands" @mousedown.prevent>
        <template v-if="!current.inline">
          <button
            v-for="(icon, align) in {
              left: AlignLeft,
              center: AlignCenter,
              right: AlignRight,
            }"
            :key="align"
            class="ico"
            :class="{ active: (current.layout.align || 'center') === align }"
            :title="
              { left: '图片左对齐', center: '图片居中', right: '图片右对齐' }[
                align
              ]
            "
            @click="update({ align })"
          >
            <component :is="icon" />
          </button>
        </template>
        <button
          class="size"
          title="图片尺寸与描述"
          :aria-expanded="more"
          @click="more = !more"
        >
          <Settings2 />{{ current.layout.width || '原图' }}
        </button>
        <button class="ico" title="替换图片" @click="file?.click()">
          <Replace />
        </button>
        <button
          class="ico"
          title="收藏到素材库"
          :disabled="!current.data"
          @click="collect"
        >
          <Star />
        </button>
        <button
          class="ico"
          title="删除图片"
          @click="editor.chain().focus().deleteSelection().run()"
        >
          <Trash2 />
        </button>
      </div>
      <div v-if="more" class="details">
        <div v-if="!current.inline" class="presets-row">
          <button
            v-for="n in [20, 50, 80, 100]"
            :key="n"
            @click="width(String(n))"
          >
            {{ n }}%</button
          ><button @click="width('')">原图</button>
        </div>
        <label
          >宽度<input
            aria-label="图片宽度"
            type="range"
            :min="current.inline ? 12 : 10"
            :max="current.inline ? 96 : 100"
            :value="parseInt(current.layout.width || '100')"
            @input="width(($event.target as HTMLInputElement).value)"
          />{{ current.layout.width || '自动' }}</label
        >
        <label
          >圆角<input
            aria-label="图片圆角"
            type="range"
            min="0"
            max="36"
            :value="current.layout.radius ?? 0"
            @input="
              update({ radius: +($event.target as HTMLInputElement).value })
            "
          />{{ current.layout.radius ?? '默认'
          }}<button class="link" @click="update({ radius: null })">
            重置
          </button></label
        >
        <input
          class="field w-full"
          placeholder="图片描述"
          maxlength="120"
          :value="current.node.attrs.alt || ''"
          @input="update({ alt: ($event.target as HTMLInputElement).value })"
        />
      </div>
    </div>
    <button
      v-if="coords.handle && !more"
      class="resize-picture"
      title="拖动调整图片宽度"
      :style="{ left: coords.right + 'px', top: coords.bottom + 'px' }"
      @pointerdown.prevent.stop="resize"
      @keydown.enter="more = true"
    >
      <Maximize2 />
    </button>
  </template>
  <input
    ref="file"
    hidden
    type="file"
    accept="image/png,image/jpeg,image/webp,image/gif"
    @change="replace"
  />
</template>
<style scoped>
.picture-bar,
.resize-picture {
  position: fixed;
  z-index: 5;
  border-radius: 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: 0 4px 18px #0b253324;
  padding: 4px;
  font-size: 12px;
}
.details input:focus-visible {
  outline: 2px solid var(--accent);
}
.commands,
.size,
.details label,
.presets-row {
  display: flex;
  align-items: center;
}
.commands {
  justify-content: center;
}
.size {
  gap: 5px;
  padding: 6px 8px;
  min-width: 75px;
}
.commands .active,
.size:hover,
.presets-row button:hover {
  color: var(--accent);
  background: var(--selected);
}
.details {
  padding: 5px 8px 8px;
  min-width: 240px;
}
.details label {
  gap: 10px;
  height: 32px;
}
.presets-row {
  justify-content: space-between;
}
.presets-row button {
  padding: 4px 6px;
  border-radius: 4px;
}
.resize-picture {
  touch-action: none;
  cursor: nwse-resize;
  color: var(--accent);
  padding: 3px;
  border-radius: 4px;
}
.resize-picture svg {
  width: 13px;
  height: 13px;
  transform: rotate(90deg);
}
</style>
