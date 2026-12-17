import { watch, type Ref } from 'vue'
import type EditorPanel from '@/features/editor/components/EditorPanel.vue'
import type PreviewPanel from '@/features/preview/components/PreviewPanel.vue'
import type { providePreview } from '@/features/preview/composables/usePreview'
import { markdownOffsets } from '@/features/editor/markdownOffsets'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import type { View } from './useLayout'

type Point = [editor: number, preview: number]
const limit = (el: HTMLElement) =>
  Math.max(0, el.scrollHeight - el.clientHeight)

// Include both endpoints. With no usable block pairs this is proportional scrolling.
function interpolate(points: Point[], from: 0 | 1, position: number) {
  const to = 1 - from
  if (position <= 0) return 0
  let low = 0,
    high = points.length - 1
  if (position >= points[high][from] - 0.5) return points[high][to]
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (points[mid][from] <= position) low = mid
    else high = mid
  }
  const a = points[low],
    b = points[high]
  const ratio = (position - a[from]) / (b[from] - a[from])
  return a[to] + ratio * (b[to] - a[to])
}

export function useScrollSync(
  editor: Ref<InstanceType<typeof EditorPanel> | undefined>,
  panel: Ref<InstanceType<typeof PreviewPanel> | undefined>,
  preview: ReturnType<typeof providePreview>,
  view: Ref<View>,
) {
  const settings = useSettingsStore()
  const manuscript = useDocumentStore()
  watch(
    [
      () => editor.value?.writing,
      () => panel.value?.stage,
      () => settings.cfg.mode,
      () => settings.cfg.scrollSync,
      () => settings.cfg.platform,
      view,
      () => manuscript.has,
    ],
    ([writing, stage, mode, sync, platform, layout, has], _, cleanup) => {
      if (
        !writing ||
        !stage ||
        !has ||
        platform !== 'wechat' ||
        layout !== 'all' ||
        sync === 'off'
      )
        return
      const area = mode === 'md' ? writing.querySelector('textarea') : null
      const rich = writing.querySelector('.rich')
      const sheet = stage.querySelector('.sheet')
      if (!sheet || (!area && !rich)) return
      const panes = [area ?? writing, stage]
      let points: Point[] | undefined
      let frame = 0
      const expected = new WeakMap<HTMLElement, number>()

      function measure(): Point[] {
        const [left, right] = panes
        const end: Point = [limit(left), limit(right)]
        const map: Point[] = [[0, 0]]
        const blocks = manuscript.doc.content ?? []
        const article = right.querySelector('.sheet > section')
        if (!article || !end[0] || !end[1]) return [...map, end]
        const md =
          area && markdownOffsets(area, blocks, editor.value!.markdownTokens)
        // DOM rectangles include CSS zoom, unlike offsetTop.
        const leftOrigin = left.getBoundingClientRect().top - left.scrollTop
        const rightOrigin = right.getBoundingClientRect().top - right.scrollTop
        const start = preview.bodyStart
        const content = rich?.querySelector('.tiptap')
        for (let i = 0; i < blocks.length; i++) {
          const target = article.children[start + i]
          if (!target) break
          const y = md
            ? md.get(i)
            : content?.children[i]?.getBoundingClientRect().top
          if (y === undefined) continue
          const a = md ? y : y - leftOrigin
          const b = target.getBoundingClientRect().top - rightOrigin
          const last = map[map.length - 1]
          if (a >= end[0] || b >= end[1]) break
          if (a > last[0] && b > last[1]) map.push([a, b])
        }
        map.push(end)
        return map
      }

      let source: 0 | 1 = 0
      function schedule(from: 0 | 1) {
        source = from
        if (frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          const origin = panes[source],
            target = panes[1 - source]
          if (!limit(origin) || !limit(target)) return
          let top = 0
          if (origin.scrollTop > 0) {
            points ??= measure()
            top = interpolate(points, source, origin.scrollTop)
          }
          if (Math.abs(target.scrollTop - top) < 0.5) return
          target.scrollTop = top
          // Native scroll events arrive asynchronously, after rounding/clamping.
          expected.set(target, target.scrollTop)
        })
      }
      function onScroll(event: Event) {
        const el = event.currentTarget as HTMLElement
        const sent = expected.get(el)
        expected.delete(el)
        if (sent === el.scrollTop) return
        if (el === panes[0]) schedule(0)
        else if (sync === 'both') schedule(1)
      }
      function refresh() {
        points = undefined
        if (!frame) schedule(0)
      }
      const observer = new ResizeObserver(refresh)
      for (const el of [panes[0], panes[1], rich, sheet])
        if (el) observer.observe(el)
      for (const pane of panes) {
        pane.addEventListener('scroll', onScroll, { passive: true })
        pane.addEventListener('load', refresh, true)
      }
      const stop = watch(
        [() => panel.value?.zoom, () => preview.html, () => manuscript.doc],
        refresh,
        { flush: 'post' },
      )
      refresh()
      cleanup(() => {
        stop()
        cancelAnimationFrame(frame)
        observer.disconnect()
        for (const pane of panes) {
          pane.removeEventListener('scroll', onScroll)
          pane.removeEventListener('load', refresh, true)
        }
      })
    },
    { flush: 'post' },
  )
}
