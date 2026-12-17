import { useTemplateRef, toRefs, type Ref } from 'vue'
import { copyText, copyPng } from '@/services/clipboard'
import { saveAs, exportSet } from '@/services/file'
import { snapshot } from '@/services/image'
import { escapeHtml } from '@/utils/format'
import { useToast } from './useToast'
import type { providePreview } from '@/features/preview/composables/usePreview'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
export type ExportAction =
  'main' | 'plain' | 'source' | 'html' | 'long' | 'all' | 'markdown'
export function useExport(
  preview: ReturnType<typeof providePreview>,
  busy: Ref<string>,
  markdown: () => string,
) {
  const { cfg, red } = storeToRefs(useSettingsStore())
  const { has, hasWechat, title, caption } = storeToRefs(useDocumentStore())
  const { html, copyMode, issues, index, pages, pageError } = toRefs(preview)
  const capture = useTemplateRef<HTMLDivElement>('capture')
  const notice = useToast()
  function renderCard(i: number) {
    return snapshot(capture.value!, preview.cardHTML(i), preview.dims[0], 3)
  }
  async function output(action: ExportAction = 'main') {
    if (!(red.value ? has.value : hasWechat.value) || busy.value) return
    busy.value = '正在处理…'
    try {
      const name = (title.value.trim() || '墨排')
        .replace(/[\\/:*?"<>|]/g, '_')
        .slice(0, 64)
      if (action === 'markdown') {
        const heading = title.value.trim()
        const body = (heading ? `# ${heading}\n\n` : '') + markdown()
        const manuscript = useDocumentStore()
        const images = manuscript.images.referenced(manuscript.doc)
        if (images.size) {
          const { markdownBundle } = await import('@/services/markdownBundle')
          if (await saveAs(name + '.zip', markdownBundle(body, images)))
            notice('已导出 Markdown 和图片，可直接导入此 ZIP')
        } else if (await saveAs(name + '.md', body)) notice('Markdown 已导出')
        return
      }
      if (
        action === 'plain' ||
        (action === 'main' && red.value && copyMode.value)
      )
        await copyText(caption.value)
      else if (action === 'source') await copyText(html.value)
      else if (action === 'html') {
        if (
          await saveAs(
            name + '.html',
            `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title.value)}</title><body style="margin:auto;max-width:680px">${html.value}</body></html>`,
          )
        )
          notice('HTML 已导出')
        return
      } else if (action === 'long') {
        if (
          await saveAs(
            name + '.png',
            await snapshot(capture.value!, html.value, 390, 2),
          )
        )
          notice('长图已导出')
        return
      } else if (red.value) {
        if (!pages.value.length)
          return notice(pageError.value || '请等待分页完成')
        if (action === 'all') {
          const path = await exportSet(
            pages.value.length,
            cfg.value.red.cover,
            caption.value,
            cfg.value.directory,
            async (i) => {
              busy.value = `正在导出 ${i + 1} / ${pages.value.length}`
              return renderCard(i)
            },
          )
          if (path !== null) {
            cfg.value.directory = path
            notice('图卡和发布文案已导出')
          }
          return
        }
        await copyPng(await renderCard(index.value))
      } else {
        await copyText(caption.value, html.value)
        return notice(
          issues.value.length
            ? `已复制 · ${issues.value[0]}`
            : '已复制，可粘贴到公众号后台',
        )
      }
      notice('已复制到剪贴板')
    } catch (e) {
      notice(`操作失败：${String(e).slice(0, 130)}`)
    } finally {
      busy.value = ''
    }
  }
  return { output }
}
