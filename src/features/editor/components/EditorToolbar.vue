<script setup lang="ts">
import { modifier } from '@/services/desktop'
import { computed, ref, watch } from 'vue'
import { onClickOutside, useElementSize, useEventListener } from '@vueuse/core'
import type { Editor } from '@tiptap/vue-3'
import LinkDialog from './LinkDialog.vue'
import {
  Undo2,
  Redo2,
  ChevronDown,
  Ellipsis,
  Pilcrow,
  Heading1,
  Heading2,
  Heading3,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  Quote,
  List,
  ListOrdered,
  Code,
  SquareCode,
  Link2,
  ImagePlus,
  Smile,
  Minus,
  RemoveFormatting,
  Paintbrush,
  LetterText,
} from 'lucide-vue-next'
const props = defineProps<{
  editor: Editor
  md: boolean
  revision: number
}>()
const emit = defineEmits<{
  history: [redo: boolean]
  image: []
  library: []
  tidy: []
}>()
const editor = computed(() => props.editor)
const dialog = ref<InstanceType<typeof LinkDialog>>()
const chain = () => editor.value.chain().focus()
const root = ref<HTMLElement>()
const menu = ref<'heading' | 'more'>()
const { width } = useElementSize(root)
function close() {
  menu.value = undefined
}
function closeOnAction(e: MouseEvent) {
  if (!(e.target as Element).closest('[aria-expanded],.flyout')) close()
}
onClickOutside(root, close)
useEventListener('keydown', (e) => {
  if (e.key === 'Escape') close()
})
watch(() => props.md, close)
const headings = [
  {
    icon: Pilcrow,
    name: '正文',
    key: 'paragraph',
    level: 0,
    run: () => chain().setParagraph().run(),
  },
  ...[Heading1, Heading2, Heading3].map((icon, i) => ({
    icon,
    name: `${i + 1} 级标题`,
    key: 'heading',
    level: i + 1,
    run: () =>
      chain()
        .setHeading({ level: (i + 1) as 1 | 2 | 3 })
        .run(),
  })),
]
const tools = [
  {
    icon: Bold,
    name: `加粗 ${modifier}+B`,
    key: 'bold',
    run: () => chain().toggleBold().run(),
  },
  {
    icon: Italic,
    name: `斜体 ${modifier}+I`,
    key: 'italic',
    run: () => chain().toggleItalic().run(),
  },
  {
    icon: Underline,
    name: `下划线 ${modifier}+U`,
    key: 'underline',
    run: () => chain().toggleUnderline().run(),
  },
  {
    icon: Strikethrough,
    name: '删除线',
    key: 'strike',
    run: () => chain().toggleStrike().run(),
  },
  {
    icon: Highlighter,
    name: '高亮',
    key: 'highlight',
    run: () => chain().toggleHighlight().run(),
  },
  {
    icon: Quote,
    name: '引用',
    key: 'blockquote',
    run: () => chain().toggleBlockquote().run(),
  },
  {
    icon: List,
    name: '无序列表',
    key: 'bulletList',
    run: () => chain().toggleBulletList().run(),
  },
  {
    icon: ListOrdered,
    name: '有序列表',
    key: 'orderedList',
    run: () => chain().toggleOrderedList().run(),
  },
  {
    icon: Code,
    name: '行内代码',
    key: 'code',
    run: () => chain().toggleCode().run(),
  },
  {
    icon: SquareCode,
    name: '代码块',
    key: 'codeBlock',
    run: () => chain().toggleCodeBlock().run(),
  },
  {
    icon: Link2,
    name: '链接',
    key: 'link',
    run: () => dialog.value?.open(),
  },
  {
    icon: Minus,
    name: '分隔线 / 图卡分页',
    key: 'horizontalRule',
    run: () => chain().setHorizontalRule().run(),
  },
  {
    icon: RemoveFormatting,
    name: '清除格式',
    key: 'none',
    run: () => chain().unsetAllMarks().clearNodes().run(),
  },
]
// Leave the two history buttons, paragraph picker, media and overflow controls in place.
const primary = [
  'bold',
  'italic',
  'underline',
  'highlight',
  'blockquote',
  'bulletList',
  'link',
]
const visible = computed(() =>
  primary.slice(
    0,
    Math.max(1, Math.min(7, Math.floor((width.value - 275) / 35))),
  ),
)
const extra = computed(() =>
  tools.filter((t) => !visible.value.includes(t.key)),
)
function selectedHeading() {
  return headings.find(
    (h) => h.level && editor.value.isActive('heading', { level: h.level }),
  )?.level
}
function run(action: () => unknown) {
  close()
  action()
}
function tidy() {
  close()
  emit('tidy')
}
function color(e: Event) {
  chain()
    .setColor((e.target as HTMLInputElement).value)
    .run()
  close()
}
</script>
<template>
  <div
    class="tools"
    ref="root"
    :data-version="revision"
    role="group"
    aria-label="编辑工具栏"
    @click="closeOnAction"
    @focusout="!root?.contains($event.relatedTarget as Node | null) && close()"
  >
    <button
      class="ico"
      title="撤销"
      aria-keyshortcuts="Control+Z"
      :disabled="!md && !editor.can().undo()"
      @mousedown.prevent
      @click="$emit('history', false)"
    >
      <Undo2 />
    </button>
    <button
      class="ico"
      title="重做"
      aria-keyshortcuts="Control+Y"
      :disabled="!md && !editor.can().redo()"
      @mousedown.prevent
      @click="$emit('history', true)"
    >
      <Redo2 />
    </button>
    <i class="sep" />
    <span v-if="md" class="muted mr-auto">Markdown 源码</span>
    <template v-else>
      <div class="relative">
        <button
          class="blocktype"
          title="段落样式"
          :aria-expanded="menu === 'heading'"
          @mousedown.prevent
          @click="menu = menu === 'heading' ? undefined : 'heading'"
        >
          {{ selectedHeading() ? 'H' + selectedHeading() : '正文'
          }}<ChevronDown />
        </button>
        <div v-if="menu === 'heading'" class="flyout" @click="close">
          <button
            v-for="h in headings"
            :key="h.level"
            :class="{ active: (selectedHeading() || 0) === h.level }"
            @mousedown.prevent
            @click="h.run"
          >
            <component :is="h.icon" />{{ h.name }}
          </button>
        </div>
      </div>
      <i class="sep" />
      <template v-for="t in tools" :key="t.key">
        <i
          v-if="t.key === 'blockquote' && visible.includes(t.key)"
          class="sep"
        />
        <button
          v-if="visible.includes(t.key)"
          class="ico"
          :title="t.name"
          :aria-pressed="editor.isActive(t.key)"
          @mousedown.prevent
          @click="t.run"
        >
          <component :is="t.icon" />
        </button>
      </template>
    </template>
    <button
      class="ico"
      title="插入图片"
      @mousedown.prevent
      @click="$emit('image')"
    >
      <ImagePlus />
    </button>
    <button
      class="ico"
      title="图片与表情素材库"
      @mousedown.prevent
      @click="$emit('library')"
    >
      <Smile />
    </button>
    <div class="relative">
      <button
        v-if="md"
        class="ico"
        title="清理空行与连续空格"
        @click="$emit('tidy')"
      >
        <Paintbrush />
      </button>
      <button
        v-else
        class="ico"
        title="更多编辑工具"
        :aria-expanded="menu === 'more'"
        @mousedown.prevent
        @click="menu = menu === 'more' ? undefined : 'more'"
      >
        <Ellipsis />
      </button>
      <div class="flyout more" v-if="menu === 'more'">
        <button
          v-for="t in extra"
          :key="t.key"
          :class="{ active: editor.isActive(t.key) }"
          @mousedown.prevent
          @click="run(t.run)"
        >
          <component :is="t.icon" />{{ t.name }}
        </button>
        <label class="color-tool" title="文字颜色"
          ><LetterText />文字颜色<input
            aria-label="文字颜色"
            type="color"
            @input="color"
        /></label>
        <button @click="tidy"><Paintbrush />清理空行与连续空格</button>
      </div>
    </div>
  </div>
  <LinkDialog ref="dialog" :editor="editor" />
</template>
<style scoped>
.tools {
  padding: 7px 14px;
  gap: 3px;
  flex: none;
  border-bottom: 1px solid var(--line);
}
.tools .sep {
  margin: 0 5px;
  height: 16px;
}
.blocktype {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  min-width: 61px;
  height: 32px;
  border-radius: 6px;
}
.blocktype svg {
  width: 13px;
}
.tools button[aria-pressed='true'],
.tools button[aria-expanded='true'],
.tools .active {
  background: var(--selected);
  color: var(--accent);
}
.blocktype:hover {
  background: var(--bg);
}
.flyout {
  top: 38px;
  min-width: 146px;
}
.more {
  right: 0;
  min-width: 200px;
}
.color-tool {
  position: relative;
}
.color-tool:focus-within {
  outline: 2px solid var(--accent);
}
</style>
