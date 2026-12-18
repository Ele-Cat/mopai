import { computed, ref, shallowRef, onBeforeUnmount } from 'vue'
import { Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import Highlight from '@tiptap/extension-highlight'
import { TextStyle, Color } from '@tiptap/extension-text-style'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { localImages } from '../extensions/localImage'
import { looksMD, useMarkdown } from './useMarkdown'
import { useFileImport } from './useFileImport'
import { createImageAssets } from '@/services/imageAssets'
import type { LoadedDraft } from '@/features/drafts/format'
import { useDraftStore } from '@/features/drafts/store'
import type { Node } from '@/types/document'
import { profile } from '@/config/styles'
import { clean } from '@/utils/document'

export function useEditor() {
  const draft = useDraftStore()
  const { title, doc, bg, images, copy, coverImage, keywords } =
    storeToRefs(useDocumentStore())
  const { cfg } = storeToRefs(useSettingsStore())
  const md = computed(() => cfg.value.mode === 'md')
  const revision = ref(0)
  function create(assets = images.value, content: Node | string = '') {
    return new Editor({
      // Tauri authorizes style elements with a per-page nonce in release builds.
      injectNonce:
        document.querySelector<HTMLStyleElement>('head style[nonce]')?.nonce,
      extensions: [
        StarterKit.configure({ link: { openOnClick: false } }),
        Markdown,
        ...localImages(assets),
        Highlight,
        TextStyle,
        Color,
      ],
      content,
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
            void insertImage(file, true)
            return true
          }
          if (!view.editable) return false
          if (looksMD(str) && !d?.getData('text/html')) {
            editor.value.commands.insertContent(str, {
              contentType: 'markdown',
            })
            return true
          }
          return false
        },
      },
    })
  }
  if (import.meta.env.DEV) performance.mark('mopai:editor-start')
  const editor = shallowRef(create())
  if (import.meta.env.DEV) performance.mark('mopai:editor-ready')
  onBeforeUnmount(() => editor.value.destroy())
  const markdown = useMarkdown(editor, md)
  const { area, source, updateMD } = markdown
  const {
    fileIn,
    filesIn,
    insertPath,
    selectFile,
    pasteMD,
    insertImage,
    example,
  } = useFileImport(editor, md, markdown, clear, restore)
  function clear(
    nextImages = createImageAssets(),
    initial: Node | string = '',
  ) {
    if (!draft.allowReplace()) return false
    const next = create(nextImages, initial)
    editor.value.destroy()
    images.value = nextImages
    editor.value = next
    source.value = ''
    title.value = ''
    bg.value = ''
    copy.value = profile.parse({})
    coverImage.value = ''
    keywords.value = ''
    doc.value = editor.value.getJSON()
    draft.reset()
    return true
  }
  function restore({
    data,
    assets,
    bg: background,
    coverImage: hero,
  }: LoadedDraft) {
    const content = editor.value.schema.nodeFromJSON(data.doc)
    if (content.type.name !== 'doc') throw Error('原稿结构无效')
    content.check()
    if (!clear(assets, content.toJSON())) return false
    title.value = data.title
    bg.value = background
    coverImage.value = hero
    copy.value = data.copy
    keywords.value = data.keywords
    Object.assign(cfg.value, {
      platform: data.platform,
      wechat: data.wechat,
      red: data.red,
      mode: data.mode,
    })
    source.value =
      data.mode === 'md' ? (data.source ?? editor.value.getMarkdown()) : ''
    return true
  }
  const chain = () => editor.value.chain().focus()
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
  return {
    editor,
    md,
    revision,
    source,
    updateMD,
    fileIn,
    filesIn,
    insertPath,
    area,
    selectFile,
    pasteMD,
    example,
    restore,
    clear,
    history,
    tidy,
  }
}
