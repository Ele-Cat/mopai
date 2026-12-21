<script setup lang="ts">
import { ref, useTemplateRef, onMounted, onBeforeUnmount } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import MaterialLibrary from '@/features/materials/MaterialLibrary.vue'
import Attachments from '@/features/materials/Attachments.vue'
import PictureToolbar from '@/features/materials/PictureToolbar.vue'
import type { ImageOptions } from '@/utils/picture'
import { EditorContent } from '@tiptap/vue-3'
import { FilePenLine, Upload, FileText } from 'lucide-vue-next'
import EditorToolbar from './EditorToolbar.vue'
import { useEditor } from '../composables/useEditor'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import EditorFooter from './EditorFooter.vue'
import SelectionTools from './SelectionTools.vue'
import MarkdownMirror from './MarkdownMirror.vue'
import { desktop, mac, win } from '@/services/desktop'
import { open as choose } from '@tauri-apps/plugin-dialog'
import { readFile } from '@tauri-apps/plugin-fs'
import { useToast } from '@/composables/useToast'
import { useDocumentStore } from '@/stores/document'
const { cfg } = storeToRefs(useSettingsStore())
const manuscript = useDocumentStore()
const { title, has, words } = storeToRefs(manuscript)
const notice = useToast()

const {
  editor,
  md,
  revision,
  source,
  restore,
  updateMD,
  fileIn,
  filesIn,
  insertPath,
  area,
  selectFile,
  pasteMD,
  example,
  clear,
  history,
  tidy,
} = useEditor()
const library = ref<InstanceType<typeof MaterialLibrary>>()
function insertMaterial(
  data: string,
  name: string,
  inline: boolean,
  layout: ImageOptions,
) {
  insertPath(manuscript.images.add(data, name), inline, layout)
}
function collect(data: string, name: string) {
  library.value?.collect(data, name)
}
const composing = ref(false)
const dragging = ref(false)
const files = ref<HTMLInputElement>()
const images = ref<HTMLInputElement>()
async function readPath(path: string) {
  const bytes = await readFile(path)
  await fileIn(
    new File([bytes as Uint8Array<ArrayBuffer>], path.split(/[\\/]/).pop()!),
    path,
  )
}
async function openFromSystem() {
  try {
    const path = await invoke<string | null>('startup_draft')
    if (path && (mac || !manuscript.hasDraft)) await readPath(path)
  } catch (e) {
    notice(`打开草稿失败：${String(e).slice(0, 100)}`)
  }
}
let opened: Promise<() => void> | undefined
onMounted(async () => {
  if (!desktop) return
  if (mac && win) {
    opened = win.listen('draft-opened', openFromSystem)
    await opened
  }
  await openFromSystem()
})
onBeforeUnmount(() => {
  void opened?.then((stop) => stop())
})
async function open() {
  if (!desktop) return files.value?.click()
  try {
    const path = await choose({
      multiple: false,
      filters: [
        {
          name: '墨排草稿和原稿',
          extensions: ['mopai', 'md', 'markdown', 'txt', 'zip'],
        },
      ],
    })
    if (!path) return
    await readPath(path)
  } catch (e) {
    notice(`打开失败：${String(e).slice(0, 100)}`)
  }
}
const writing = useTemplateRef<HTMLElement>('writing')
function markdownTokens(text: string) {
  return editor.value.markdown?.instance.lexer(text) ?? []
}
function markdown() {
  return md.value ? source.value : editor.value.getMarkdown()
}
defineExpose({
  clear,
  open,
  example,
  writing,
  markdownTokens,
  restore,
  markdown,
})
function onDrop(event: DragEvent) {
  dragging.value = false
  void filesIn(Array.from(event.dataTransfer?.files ?? []))
}
</script>

<template>
  <section
    class="compose pane"
    :class="{ dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.self="dragging = false"
    @drop.prevent.capture.stop="onDrop"
  >
    <input
      type="file"
      ref="files"
      accept=".txt,.md,.markdown,.zip,.mopai"
      hidden
      @change="selectFile"
    /><input
      type="file"
      ref="images"
      multiple
      accept="image/png,image/jpeg,image/webp,image/gif"
      hidden
      @change="selectFile"
    />
    <div class="bar justify-between">
      <strong class="flex items-center gap-2"><FilePenLine />原稿编辑</strong>
      <div class="seg">
        <button :class="{ on: !md }" @click="cfg.mode = 'rich'">富文本</button
        ><button :class="{ on: md }" @click="cfg.mode = 'md'">Markdown</button>
      </div>
    </div>
    <EditorToolbar
      :editor="editor"
      :md="md"
      :revision="revision"
      @history="history"
      @image="images?.click()"
      @library="library?.open()"
      @tidy="tidy"
    />
    <div ref="writing" class="writing scroll">
      <input
        class="title"
        spellcheck="false"
        autocomplete="off"
        placeholder="输入文章标题"
        v-model="title"
      />
      <div class="relative grow flex flex-col">
        <div v-if="!words && !has" class="placeholder">
          在这里写作，或直接粘贴文章…
        </div>
        <div class="source" :class="{ composing }" v-if="md">
          <MarkdownMirror :area="area" :source="source" />
          <textarea
            autocomplete="off"
            spellcheck="false"
            aria-label="Markdown 源码"
            ref="area"
            v-model="source"
            @compositionstart="composing = true"
            @compositionend="composing = false"
            @input="updateMD"
            @paste="pasteMD"
          ></textarea>
        </div>
        <EditorContent v-else :editor="editor" class="rich" />
        <div v-if="!has" class="quick">
          <button @click="open"><Upload />导入文件</button
          ><button @click="example"><FileText />试用示例</button>
        </div>
      </div>
    </div>
    <SelectionTools v-if="!md" :editor="editor" :pane="writing" />
    <PictureToolbar
      v-if="!md"
      :editor="editor"
      :revision="revision"
      :pane="writing"
      @collect="collect"
    />
    <Attachments
      :editor="editor"
      :area="area"
      @insert="insertPath"
      @collect="collect"
      @update="updateMD"
    />
    <MaterialLibrary ref="library" @insert="insertMaterial" />
    <EditorFooter :editor="editor" :area="area" :writing="writing" />
  </section>
</template>
<style scoped>
.writing {
  display: flex;
  flex-direction: column;
  padding: 28px clamp(22px, 2.5vw, 44px) 36px;
  user-select: text;
}
.compose:only-child .writing,
.compose[style*='100%'] .writing {
  width: min(850px, 100%);
  margin: auto;
}
.title {
  font-size: clamp(21px, 1.8vw, 26px);
  line-height: 36px;
  font-weight: bold;
  width: 100%;
  color: var(--ink);
  margin-bottom: 18px;
}
.title::placeholder {
  color: var(--soft);
}
.placeholder {
  position: absolute;
  pointer-events: none;
  color: var(--soft);
  font-size: 16px;
  line-height: 2;
}
.rich,
.rich > :deep(div),
textarea {
  flex: 1;
  font-size: 16px;
  color: var(--ink);
  line-height: 2;
}
.rich {
  display: flex;
  flex-direction: column;
  cursor: text;
}
.source {
  position: relative;
  flex: 1;
  min-height: 250px;
  font:
    16px/2 Consolas,
    Menlo,
    'Microsoft YaHei',
    'Noto Sans Mono CJK SC',
    monospace;
}
textarea,
.source :deep(.md-mirror) {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  font: inherit;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  tab-size: 4;
  padding: 0;
  border: 0;
  resize: none;
  overflow: auto;
  scrollbar-gutter: stable;
}
textarea {
  background: transparent;
  caret-color: var(--ink);
  color: transparent;
}
.source.composing textarea {
  color: var(--ink);
}
.source.composing :deep(.md-mirror) {
  visibility: hidden;
}
textarea::selection {
  color: var(--ink);
  background: var(--selected);
}
@media (forced-colors: active) {
  textarea {
    color: CanvasText;
    background: Canvas;
  }
  .source :deep(.md-mirror) {
    display: none;
  }
}

.quick {
  position: absolute;
  top: 50px;
  display: flex;
  gap: 10px;
}
.quick button {
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 13px;
  gap: 6px;
  border: 1px solid var(--line);
}
.quick svg {
  width: 15px;
}
.dragging {
  box-shadow: inset 0 0 0 2px var(--accent);
}
</style>
<style src="../tiptap.css"></style>
