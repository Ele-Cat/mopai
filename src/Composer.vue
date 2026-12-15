<script setup lang="ts">
import {
  computed,
  ref,
  shallowRef,
  onBeforeUnmount,
  watch,
  nextTick,
} from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { Markdown } from '@tiptap/markdown'
import Highlight from '@tiptap/extension-highlight'
import { TextStyle, Color } from '@tiptap/extension-text-style'
import {
  FilePenLine,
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
  Minus,
  RemoveFormatting,
  Paintbrush,
  FileText,
  Upload,
  LetterText,
} from 'lucide-vue-next'
import { asData, clean, imageURL, type Node as Doc } from './document'
import { useConfig } from './config'
import example from './example.md?raw'

const title = defineModel<string>('title', { required: true }),
  doc = defineModel<Doc>('doc', { required: true })
const emit = defineEmits<{ notice: [message: string] }>()
const cfg = useConfig(),
  md = computed(() => cfg.cfg.mode === 'md'),
  source = ref(''),
  area = ref<HTMLTextAreaElement>(),
  files = ref<HTMLInputElement>(),
  images = ref<HTMLInputElement>(),
  linkBox = ref<HTMLDialogElement>(),
  link = ref('')
const props = defineProps<{ words: number; has: boolean }>()
const revision = ref(0),
  dragging = ref(false)
const looksMD = (s: string) =>
  /^(?:#{1,6} |[-*+] |\d+\. |```|> |---$)|\*\*[^*]+\*\*|!\[.*?\]\(/m.test(s)
const LocalImage = Image.extend({
  renderHTML({ node }) {
    return [
      'img',
      {
        src: imageURL(node.attrs.src) ? node.attrs.src : undefined,
        alt: node.attrs.alt || '请重新插入外部图片',
      },
    ]
  },
})
function create() {
  return new Editor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      Markdown,
      LocalImage.configure({ allowBase64: true }),
      Highlight,
      TextStyle,
      Color,
    ],
    content: '',
    onUpdate: ({ editor }) => {
      doc.value = editor.getJSON()
    },
    onTransaction: () => revision.value++,
    editorProps: {
      attributes: { spellcheck: 'false', 'aria-label': '文章正文' },
      handlePaste(view, event) {
        const d = event.clipboardData,
          file = d?.files[0],
          str = d?.getData('text/plain') || ''
        if (file?.type.startsWith('image/')) {
          void insertImage(file)
          return true
        }
        if (!view.editable) return false
        if (looksMD(str) && !d?.getData('text/html')) {
          editor.value.commands.insertContent(str, { contentType: 'markdown' })
          return true
        }
        return false
      },
    },
  })
}
const editor = shallowRef(create())
onBeforeUnmount(() => editor.value.destroy())
watch(md, async (enabled) => {
  if (enabled) source.value = editor.value.getMarkdown()
  await nextTick()
  if (enabled) area.value?.focus()
  else editor.value.commands.focus()
})
function updateMD() {
  try {
    editor.value.commands.setContent(source.value, { contentType: 'markdown' })
  } catch {
    emit('notice', 'Markdown 解析失败，请检查原稿')
  }
}
function allowed() {
  return (
    !props.has ||
    !cfg.cfg.confirm ||
    window.confirm('当前原稿没有保存，确定放弃原稿吗？')
  )
}
function reset() {
  editor.value.destroy()
  editor.value = create()
  source.value = ''
  title.value = ''
  doc.value = editor.value.getJSON()
}
function clear() {
  if (allowed()) reset()
}
function loadText(raw: string, markdown: boolean) {
  if (!allowed()) return
  const str = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const match = markdown ? /^# ([^\n]+)\n+/.exec(str) : null
  const body = match ? str.slice(match[0].length) : str
  const parsed: Doc = markdown
    ? editor.value.markdown!.parse(body)
    : {
        type: 'doc',
        content: body.split('\n').map((line) => ({
          type: 'paragraph',
          ...(line ? { content: [{ type: 'text', text: line }] } : {}),
        })),
      }
  reset()
  title.value = match?.[1] || ''
  editor.value.commands.setContent(parsed)
  source.value = markdown ? body : editor.value.getMarkdown()
}
async function fileIn(file?: File) {
  if (!file) return
  try {
    if (file.type.startsWith('image/')) return await insertImage(file)
    if (!/\.(md|markdown|txt)$/i.test(file.name))
      throw Error('请选择 Markdown、TXT 或图片')
    const raw = await file.text()
    loadText(raw, !/\.txt$/i.test(file.name) || looksMD(raw))
  } catch (e) {
    emit('notice', String(e))
  }
}
async function insertImage(file: File) {
  try {
    const src = await asData(file)
    if (md.value) {
      const a = area.value!
      a.setRangeText(
        `\n\n![图片](${src})\n\n`,
        a.selectionStart,
        a.selectionEnd,
        'end',
      )
      source.value = a.value
      updateMD()
    } else editor.value.chain().focus().setImage({ src }).run()
  } catch (e) {
    emit('notice', String(e))
  }
}
function selectFile(e: Event) {
  const input = e.target as HTMLInputElement
  void fileIn(input.files?.[0])
  input.value = ''
}
function pasteMD(e: ClipboardEvent) {
  const file = e.clipboardData?.files[0]
  if (file?.type.startsWith('image/')) {
    e.preventDefault()
    void insertImage(file)
  }
}
const chain = () => editor.value.chain().focus()
function setLink() {
  if (!link.value) chain().extendMarkRange('link').unsetLink().run()
  else if (!/^https?:\/\//i.test(link.value))
    return emit('notice', '请输入 http 或 https 链接')
  else if (editor.value.state.selection.empty && !editor.value.isActive('link'))
    chain()
      .insertContent({
        type: 'text',
        text: link.value,
        marks: [{ type: 'link', attrs: { href: link.value } }],
      })
      .run()
  else chain().extendMarkRange('link').setLink({ href: link.value }).run()
  linkBox.value?.close()
}
const tools = [
  ...[Heading1, Heading2, Heading3].map((icon, i) => ({
    icon,
    name: `${i + 1} 级标题`,
    key: 'heading',
    level: i + 1,
    run: () =>
      chain()
        .toggleHeading({ level: (i + 1) as 1 | 2 | 3 })
        .run(),
  })),
  {
    icon: Bold,
    name: '加粗 Ctrl+B',
    key: 'bold',
    run: () => chain().toggleBold().run(),
  },
  {
    icon: Italic,
    name: '斜体 Ctrl+I',
    key: 'italic',
    run: () => chain().toggleItalic().run(),
  },
  {
    icon: Underline,
    name: '下划线 Ctrl+U',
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
    run: () => {
      link.value = editor.value.getAttributes('link').href || ''
      linkBox.value?.showModal()
    },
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
function active(item: (typeof tools)[number]) {
  return editor.value.isActive(
    item.key,
    'level' in item ? { level: item.level } : {},
  )
}
function tidy() {
  editor.value.commands.setContent(clean(editor.value.getJSON()))
  if (md.value) source.value = editor.value.getMarkdown()
}
function history(redo = false) {
  if (md.value) {
    area.value?.focus()
    document.execCommand(redo ? 'redo' : 'undo')
  } else if (redo) chain().redo().run()
  else chain().undo().run()
}
defineExpose({
  clear,
  history,
  open: () => files.value?.click(),
  example: () => loadText(example, true),
})
</script>
<template>
  <section
    class="compose pane"
    :class="{ dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.self="dragging = false"
    @drop.prevent.capture.stop="
      dragging = false;
      fileIn($event.dataTransfer?.files[0])
    "
  >
    <input
      type="file"
      ref="files"
      accept=".txt,.md,.markdown"
      hidden
      @change="selectFile"
    /><input
      type="file"
      ref="images"
      accept="image/png,image/jpeg,image/webp,image/gif"
      hidden
      @change="selectFile"
    />
    <div class="bar justify-between">
      <strong class="flex items-center gap-2"><FilePenLine />原稿编辑</strong>
      <div class="seg">
        <button :class="{ on: !md }" @click="cfg.cfg.mode = 'rich'">
          富文本</button
        ><button :class="{ on: md }" @click="cfg.cfg.mode = 'md'">
          Markdown
        </button>
      </div>
    </div>
    <div class="tools" :data-version="revision">
      <span v-if="md" class="muted mr-auto">Markdown 源码</span>
      <template v-else
        ><button
          v-for="t in tools"
          :title="t.name"
          :key="t.name"
          class="ico"
          :class="{ active: active(t) }"
          @mousedown.prevent
          @click="t.run"
        >
          <component :is="t.icon" /></button
        ><label class="ico color-tool" title="文字颜色"
          ><LetterText /><input
            type="color"
            @input="
              chain()
                .setColor(($event.target as HTMLInputElement).value)
                .run()
            " /></label
      ></template>
      <button class="ico" title="插入图片" @click="images?.click()">
        <ImagePlus /></button
      ><button class="ico" title="清理空行与连续空格" @click="tidy">
        <Paintbrush />
      </button>
    </div>
    <div class="writing scroll">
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
        <textarea
          v-if="md"
          autocomplete="off"
          spellcheck="false"
          aria-label="Markdown 源码"
          ref="area"
          v-model="source"
          @input="updateMD"
          @paste="pasteMD"
        ></textarea>
        <EditorContent v-else :editor="editor" class="rich" />
        <div v-if="!has" class="quick">
          <button @click="files?.click()"><Upload />导入文件</button
          ><button @click="loadText(example, true)">
            <FileText />试用示例
          </button>
        </div>
      </div>
    </div>
    <footer class="foot">
      <span>{{ words }} 字　·　阅读 {{ Math.ceil(words / 400) }} 分钟</span
      ><span>仅本次编辑</span>
    </footer>
    <dialog ref="linkBox">
      <form @submit.prevent="setLink">
        <h3>插入链接</h3>
        <input
          v-model="link"
          class="field w-full"
          placeholder="https://…（清空可移除链接）"
        />
        <div class="row mt-5">
          <button type="button" @click="linkBox?.close()">取消</button
          ><button class="primary">确定</button>
        </div>
      </form>
    </dialog>
  </section>
</template>

