import type { ShallowRef, Ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { Node as Doc } from '@/types/document'
import { createImageAssets, type ImageAssets } from '@/services/imageAssets'
import { compactImages } from '../markdownImages'
import type { ImageOptions } from '@/utils/picture'
import { asData } from '@/utils/image'
import type { LoadedDraft } from '@/features/drafts/format'
import { useDraftStore } from '@/features/drafts/store'
import { useToast } from '@/composables/useToast'
import { looksMD, type useMarkdown } from './useMarkdown'
import sample from '@/assets/example.md?raw'
import { useDocumentStore } from '@/stores/document'
export function useFileImport(
  editor: ShallowRef<Editor>,
  md: Ref<boolean>,
  { source, insertMarkdownImage }: ReturnType<typeof useMarkdown>,
  clear: (images: ImageAssets) => boolean,
  restore: (draft: LoadedDraft) => boolean,
) {
  const draft = useDraftStore()
  const notice = useToast()
  const manuscript = useDocumentStore()
  function loadText(
    raw: string,
    markdown: boolean,
    assets = createImageAssets(),
  ) {
    const str = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    const match = markdown ? /^# ([^\n]+)\n+/.exec(str) : null
    const original = match ? str.slice(match[0].length) : str
    const body = markdown
      ? compactImages(original, editor.value.markdown!, assets)
      : original
    const parsed: Doc = markdown
      ? editor.value.markdown!.parse(body)
      : {
          type: 'doc',
          content: body.split('\n').map((line) => ({
            type: 'paragraph',
            ...(line ? { content: [{ type: 'text', text: line }] } : {}),
          })),
        }
    if (!clear(assets)) return
    manuscript.title = match?.[1] || ''
    editor.value.commands.setContent(parsed)
    source.value = markdown ? body : editor.value.getMarkdown()
  }
  async function fileIn(file?: File, path = '') {
    if (!file) return
    const current = editor.value
    try {
      if (/\.mopai$/i.test(file.name)) {
        const { decodeDraft } = await import('@/features/drafts/format')
        const loaded = await decodeDraft(file)
        if (!current.isDestroyed && restore(loaded)) {
          draft.loaded({
            id: crypto.randomUUID(),
            name: file.name.replace(/\.mopai$/i, ''),
            path,
            time: path ? undefined : file.lastModified,
          })
          notice('已打开草稿')
        }
        return
      }
      if (/\.zip$/i.test(file.name)) {
        const { readMarkdownBundle } = await import('@/services/markdownBundle')
        const { body, assets } = await readMarkdownBundle(file)
        if (!current.isDestroyed) loadText(body, true, assets)
        return
      }
      if (file.type.startsWith('image/')) return await insertImage(file)
      if (!/\.(md|markdown|txt)$/i.test(file.name))
        throw Error('请选择墨排草稿、Markdown、ZIP、TXT 或图片')
      const raw = await file.text()
      if (!current.isDestroyed)
        loadText(raw, !/\.txt$/i.test(file.name) || looksMD(raw))
    } catch (e) {
      notice(
        /\.mopai$/i.test(file.name)
          ? '草稿无法打开，请检查文件是否损坏或版本不兼容。'
          : String(e),
      )
    }
  }
  function insertPath(src: string, inline = false, layout: ImageOptions = {}) {
    const node = {
      type: inline ? 'inlineImage' : 'image',
      attrs: { src, alt: inline ? '表情' : md.value ? '图片' : '', ...layout },
    }
    if (md.value) insertMarkdownImage(node)
    else {
      const chain = editor.value.chain().focus()
      const selection = editor.value.state.selection
      if ('node' in selection) chain.setTextSelection(selection.to)
      chain.insertContent(node).run()
    }
  }
  async function filesIn(files: File[]) {
    const current = editor.value
    if (files.length === 1) return fileIn(files[0])
    for (const file of files) {
      if (current.isDestroyed) return
      if (file.type.startsWith('image/')) await insertImage(file)
    }
  }
  async function insertImage(file: File, pasted = false) {
    const current = editor.value
    try {
      const data = await asData(file)
      if (current.isDestroyed) return
      const src = manuscript.images.add(data, pasted ? '' : file.name)
      insertPath(src)
    } catch (e) {
      notice(String(e))
    }
  }
  function selectFile(e: Event) {
    const input = e.target as HTMLInputElement
    void filesIn(Array.from(input.files ?? []))
    input.value = ''
  }
  function pasteMD(e: ClipboardEvent) {
    const file = e.clipboardData?.files[0]
    if (file?.type.startsWith('image/')) {
      e.preventDefault()
      void insertImage(file, true)
    }
  }
  return {
    fileIn,
    filesIn,
    insertPath,
    selectFile,
    insertImage,
    pasteMD,
    example: () => loadText(sample, true),
  }
}
