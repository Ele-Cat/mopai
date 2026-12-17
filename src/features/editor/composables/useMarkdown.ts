import {
  watch,
  toRef,
  useTemplateRef,
  nextTick,
  type ShallowRef,
  type Ref,
} from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { useDocumentStore } from '@/stores/document'
import { pictureMarkdown } from '@/utils/picture'
import type { Node } from '@/types/document'
import { compactImages } from '../markdownImages'
import { useToast } from '@/composables/useToast'
export const looksMD = (s: string) =>
  /^(?:#{1,6} |[-*+] |\d+\. |```|> |---$)|\*\*[^*]+\*\*|!\[.*?\]\(/m.test(s)
export function useMarkdown(editor: ShallowRef<Editor>, md: Ref<boolean>) {
  const notice = useToast()
  const manuscript = useDocumentStore()
  const source = toRef(manuscript, 'source')
  const area = useTemplateRef<HTMLTextAreaElement>('area')
  watch(
    md,
    async (enabled) => {
      if (enabled) source.value = editor.value.getMarkdown()
      await nextTick()
      if (md.value !== enabled) return
      if (enabled) area.value?.focus()
      else editor.value.commands.focus(undefined, { scrollIntoView: false })
    },
    { flush: 'sync' },
  )
  function updateMD() {
    try {
      const input = area.value
      const short = compactImages(
        source.value,
        editor.value.markdown!,
        manuscript.images,
      )
      if (short !== source.value && input) {
        const caret = input.selectionEnd - (source.value.length - short.length)
        input.value = source.value = short
        input.setSelectionRange(Math.max(0, caret), Math.max(0, caret))
      }
      editor.value.commands.setContent(source.value, {
        contentType: 'markdown',
      })
    } catch {
      notice('Markdown 解析失败，请检查原稿')
    }
  }
  function insertMarkdownImage(node: Node) {
    const a = area.value!
    const syntax = pictureMarkdown(node)
    const image = node.type === 'inlineImage' ? syntax : `\n\n${syntax}\n\n`
    a.focus()
    // Match the textarea's native undo stack (see history in useEditor).
    if (document.execCommand('insertText', false, image)) return
    a.setRangeText(image, a.selectionStart, a.selectionEnd, 'end')
    source.value = a.value
    updateMD()
  }
  return { source, area, updateMD, insertMarkdownImage }
}
