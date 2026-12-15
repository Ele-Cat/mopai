<script setup lang="ts">
import { computed, watch, ref, onMounted, onBeforeUnmount } from 'vue'
import { useWindowSize, usePreferredDark } from '@vueuse/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import {
  Trash2,
  Undo2,
  Redo2,
  Settings2,
  Minus,
  Square,
  X,
  FolderOpen,
  Maximize,
  Minimize,
  PanelRight,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Expand,
  Shrink,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
  Images,
  FileText,
  FileCode,
  Image as ImageIcon,
} from 'lucide-vue-next'
import { desktop, useConfig, defaults, parseConfig, sizes } from './config'
import Composer from './Composer.vue'
import Styles from './Styles.vue'
import { text, escapeHtml, type Node } from './document'
import { renderWechat, inspect } from './wechat'
import { paginate, frame, type Page } from './cards'
import { copyText, copyPng, exportSet, png, saveAs } from './output'
const store = useConfig(),
  cfg = computed(() => store.cfg),
  red = computed(() => cfg.value.platform === 'red')
const ready = ref(false),
  title = ref(''),
  doc = ref<Node>({ type: 'doc', content: [] }),
  bg = ref('')
const body = computed(() => text(doc.value).trim()),
  words = computed(() => Array.from(body.value.replace(/\s/g, '')).length)
const has = computed(
  () =>
    !!(
      title.value.trim() ||
      body.value ||
      doc.value.content?.some((n) => n.type === 'image')
    ),
)
const caption = computed(() =>
  [title.value.trim(), body.value].filter(Boolean).join('\n\n'),
)
const html = computed(() =>
  renderWechat(doc.value, title.value, cfg.value.wechat),
)
const issues = computed(() => inspect(html.value))
const pages = ref<Page[]>([]),
  index = ref(0),
  copyMode = ref(false),
  paginating = ref(false),
  pageError = ref('')
const darkSystem = usePreferredDark(),
  dark = computed(() =>
    cfg.value.appearance === '跟随系统'
      ? darkSystem.value
      : cfg.value.appearance === '深色',
  )
const { width } = useWindowSize(),
  fold = ref(false),
  view = ref<'all' | 'write' | 'preview'>('all'),
  zoom = ref(100)
const left = computed(() =>
  Math.min(
    Math.max(345, cfg.value.left || width.value * 0.36),
    width.value - (fold.value ? 0 : cfg.value.right) - 375,
  ),
)
const editor = ref<InstanceType<typeof Composer>>(),
  settings = ref<HTMLDialogElement>(),
  report = ref<HTMLDialogElement>(),
  configFile = ref<HTMLInputElement>()
const menu = ref(false),
  toast = ref(''),
  busy = ref(''),
  capture = ref<HTMLDivElement>(),
  stage = ref<HTMLElement>()
const win = desktop ? getCurrentWindow() : null
let unlisten: (() => void) | undefined, timer: number
function notice(s: string) {
  toast.value = s
  clearTimeout(timer)
  timer = window.setTimeout(() => (toast.value = ''), 3700)
}
watch(
  () => store.error,
  (e) => {
    if (e) notice(e)
  },
)
watch([red, copyMode], () => {
  menu.value = false
  zoom.value = 100
  index.value = 0
  if (stage.value) stage.value.scrollTop = 0
})
watch(
  [doc, title, () => cfg.value.red, red],
  (_, __, cleanup) => {
    let cancelled = false
    pages.value = []
    pageError.value = ''
    paginating.value = red.value && has.value
    if (!paginating.value) return
    const id = window.setTimeout(async () => {
      try {
        await document.fonts.ready
        const result = await paginate(
          doc.value,
          title.value,
          structuredClone({ ...cfg.value.red }),
        )
        if (!cancelled) {
          pages.value = result
          index.value = Math.max(0, Math.min(index.value, result.length - 1))
        }
      } catch (e) {
        if (!cancelled) pageError.value = String(e)
      } finally {
        if (!cancelled) paginating.value = false
      }
    }, 100)
    cleanup(() => {
      cancelled = true
      clearTimeout(id)
    })
  },
  { deep: true },
)
const cardHTML = (i: number) =>
  frame(cfg.value.red, pages.value[i], i, pages.value.length, bg.value)
const dims = computed(() => sizes[cfg.value.red.ratio].map((n) => n / 3))
function resize(e: PointerEvent, right = false) {
  const target = e.currentTarget as HTMLElement
  target.setPointerCapture(e.pointerId)
  target.onpointermove = (evt) => {
    if (right)
      cfg.value.right = Math.min(450, Math.max(280, width.value - evt.clientX))
    else cfg.value.left = Math.max(345, Math.min(2400, evt.clientX))
  }
  target.onlostpointercapture = () => {
    target.onpointermove = null
  }
}
function toggle(mode: 'write' | 'preview') {
  view.value = view.value === mode ? 'all' : mode
}
async function snapshot(i?: number) {
  const holder = capture.value!
  holder.style.width = i === undefined ? '390px' : dims.value[0] + 'px'
  holder.innerHTML = i === undefined ? html.value : cardHTML(i)
  try {
    return await png(
      holder.firstElementChild as HTMLElement,
      i === undefined ? 2 : 3,
    )
  } finally {
    holder.replaceChildren()
  }
}
async function output(action = 'main') {
  menu.value = false
  if (!has.value || busy.value) return
  busy.value = '正在处理…'
  try {
    const name = (title.value.trim() || '墨排')
      .replace(/[\\/:*?"<>|]/g, '_')
      .slice(0, 64)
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
      if (await saveAs(name + '.png', await snapshot())) notice('长图已导出')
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
            return snapshot(i)
          },
        )
        if (path !== null) {
          cfg.value.directory = path
          notice('图卡和发布文案已导出')
        }
        return
      }
      await copyPng(await snapshot(index.value))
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
async function configAction(file?: File) {
  try {
    if (file) {
      store.cfg = parseConfig(JSON.parse(await file.text()))
      notice('已导入配置')
    } else if (
      await saveAs(
        '墨排配置.json',
        JSON.stringify(parseConfig(cfg.value), null, 2),
      )
    )
      notice('已导出配置')
  } catch {
    notice('配置操作失败，请检查文件及权限')
  }
  if (configFile.value) configFile.value.value = ''
}
function keys(e: KeyboardEvent) {
  if (busy.value || document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') {
    menu.value = false
    view.value = 'all'
    return
  }
  if (e.key === 'F11') {
    e.preventDefault()
    toggle('write')
    return
  }
  if (!e.ctrlKey) return
  switch (e.key.toLowerCase()) {
    case 'o':
      editor.value?.open()
      break
    case '1':
      cfg.value.platform = 'wechat'
      break
    case '2':
      cfg.value.platform = 'red'
      break
    case ',':
      settings.value?.showModal()
      break
    case 'c':
      if (!e.shiftKey) return
      void output()
      break
    case 'e':
      void output(red.value ? 'all' : 'html')
      break
    case 'r':
      break
    default:
      return
  }
  e.preventDefault()
}
onMounted(async () => {
  await store.init()
  ready.value = true
  window.addEventListener('keydown', keys)
  unlisten = await win?.onCloseRequested(async (e) => {
    e.preventDefault()
    if (busy.value) return
    if (
      has.value &&
      cfg.value.confirm &&
      !window.confirm('原稿不会保存，确定退出墨排吗？')
    )
      return
    await store.persist()
    await win.destroy()
  })
})
onBeforeUnmount(() => {
  unlisten?.()
  window.removeEventListener('keydown', keys)
})
</script>
<template>
  <div v-if="ready" class="app" :class="{ dark }" @click="menu = false">
    <header data-tauri-drag-region>
      <div class="brand" data-tauri-drag-region>
        <img src="/mark.png" width="29" alt="" />墨排<span>MOPAI</span>
      </div>
      <i class="sep" /><button
        class="top"
        title="Ctrl+O"
        @click="editor?.open()"
      >
        <FolderOpen />导入文件</button
      ><button class="top" :disabled="!has" @click="editor?.clear()">
        <Trash2 />清空
      </button>
      <i class="sep" /><button
        class="ico"
        title="撤销"
        @click="editor?.history()"
      >
        <Undo2 /></button
      ><button class="ico" title="重做" @click="editor?.history(true)">
        <Redo2 />
      </button>
      <div class="grow h-full" data-tauri-drag-region></div>
      <button class="ico" title="专注编辑 F11" @click="toggle('write')">
        <Minimize v-if="view === 'write'" /><Maximize v-else />
      </button>
      <button
        class="ico"
        title="显示或隐藏样式面板"
        @click="
          fold = !fold;
          view = 'all'
        "
      >
        <PanelRight />
      </button>
      <button
        class="ico"
        title="偏好设置 Ctrl+,"
        @click="settings?.showModal()"
      >
        <Settings2 />
      </button>
      <template v-if="win"
        ><i class="sep" /><button
          class="window"
          title="最小化"
          @click="win.minimize()"
        >
          <Minus /></button
        ><button
          class="window"
          title="最大化或还原"
          @click="win.toggleMaximize()"
        >
          <Square /></button
        ><button class="window close" title="关闭" @click="win.close()">
          <X /></button
      ></template>
    </header>
    <main>
      <Composer
        ref="editor"
        v-show="view !== 'preview'"
        v-model:title="title"
        v-model:doc="doc"
        :has="has"
        :words="words"
        :style="{ width: view === 'write' ? '100%' : left + 'px' }"
        @notice="notice"
      />
      <div class="split" v-if="view === 'all'" @pointerdown="resize($event)" />
      <section class="preview pane grow" v-show="view !== 'write'">
        <div class="bar platform">
          <button :class="{ selected: !red }" @click="cfg.platform = 'wechat'">
            <svg viewBox="0 0 24 24" fill="#09b666">
              <path
                d="M9.2 2C4.6 2 1 5 1 8.8c0 2.1 1.1 4 3.2 5.3l-.7 2.6 3-1.5 2 .3C7 10.7 11.5 6.8 17 7.2 16.1 4.2 13 2 9.2 2Z"
              />
              <path
                d="M23 14c0-3.2-3.1-5.8-7-5.8S9 10.8 9 14s3.2 5.8 7 5.8l2.5-.4 2.5 1.4-.6-2.3C22 17.5 23 16 23 14Z"
              />
              <g fill="white">
                <circle cx="6.5" cy="7" r="1" />
                <circle cx="12" cy="7" r="1" />
                <circle cx="13.8" cy="13" r=".9" />
                <circle cx="18.4" cy="13" r=".9" />
              </g></svg
            >公众号
          </button>
          <button :class="{ selected: red }" @click="cfg.platform = 'red'">
            <b class="redmark">小红书</b>小红书
          </button>
          <button
            class="ico absolute right-4"
            title="大图预览"
            @click="toggle('preview')"
          >
            <Shrink v-if="view === 'preview'" /><Expand v-else />
          </button>
        </div>
        <div v-if="red" class="seg mx-auto mt-3">
          <button :class="{ on: !copyMode }" @click="copyMode = false">
            图文卡片</button
          ><button :class="{ on: copyMode }" @click="copyMode = true">
            发布文案
          </button>
        </div>
        <div class="stage scroll" ref="stage">
          <div class="sheet blank" v-if="!has">
            <svg
              width="156"
              height="132"
              viewBox="0 0 156 132"
              fill="none"
              aria-hidden="true"
            >
              <ellipse
                cx="78"
                cy="114"
                rx="56"
                ry="7"
                fill="currentColor"
                opacity=".08"
              />
              <rect
                x="30"
                y="28"
                width="73"
                height="85"
                rx="8"
                transform="rotate(-10 30 28)"
                fill="currentColor"
                opacity=".14"
              />
              <rect
                x="48"
                y="15"
                width="74"
                height="94"
                rx="8"
                fill="var(--panel)"
                stroke="currentColor"
                stroke-width="2"
              />
              <path
                d="M62 35H89M62 50H107M62 61H98M62 72H83"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-width="4"
                opacity=".5"
              />
              <path
                d="M88 94L92 79 130 41Q136 36 141 41Q146 47 141 52L103 90Z"
                stroke="currentColor"
                stroke-width="2"
                fill="var(--panel)"
              />
              <path
                d="M129 43L140 54M93 79L103 89M22 49H34M28 43V55M130 17H140M135 12V22"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
              />
            </svg>
            <h3>实时排版预览</h3>
            <p>在左侧输入内容，即可查看排版效果</p>
            <button class="link" @click="editor?.example()">
              试用示例文章 <ChevronRight />
            </button>
          </div>
          <div
            v-else-if="!red"
            class="sheet"
            :style="{ zoom: zoom / 100 }"
            v-html="html"
          />
          <div
            v-else-if="copyMode"
            class="sheet caption"
            :style="{ zoom: zoom / 100 }"
          >
            {{ caption }}
          </div>
          <div
            v-else-if="pages.length"
            class="sheet card"
            :style="{ zoom: zoom / 100, width: dims[0] + 'px' }"
            v-html="cardHTML(index)"
          />
          <p v-else class="muted text-center mt-16">
            {{ pageError || (paginating ? '正在分页…' : '暂无图卡') }}
          </p>
        </div>
        <div v-if="red && !copyMode && pages.length" class="thumbs">
          <button
            v-for="(p, i) in pages"
            :key="i"
            :class="{ picked: index === i }"
            @click="index = i"
          >
            <span
              :style="{
                width: dims[0] * 0.11 + 'px',
                height: dims[1] * 0.11 + 'px',
              }"
              ><div
                style="transform: scale(0.11); transform-origin: 0 0"
                v-html="cardHTML(i)" /></span
            >{{ p.cover ? '封面' : i + 1 }}
          </button>
        </div>
        <div class="zoom">
          <template v-if="red && !copyMode && pages.length"
            ><button class="ico" :disabled="!index" @click="index--">
              <ChevronLeft /></button
            >{{ index + 1 }} / {{ pages.length
            }}<button
              class="ico"
              :disabled="index + 1 >= pages.length"
              @click="index++"
            >
              <ChevronRight /></button
            ><i class="sep" /></template
          ><button class="ico" :disabled="zoom <= 50" @click="zoom -= 10">
            <Minus /></button
          ><button title="还原比例" @click="zoom = 100">{{ zoom }}%</button
          ><button class="ico" :disabled="zoom >= 200" @click="zoom += 10">
            <Plus /></button
          ><button
            class="ico"
            title="适应宽度"
            @click="
              zoom = Math.max(
                50,
                Math.min(
                  200,
                  Math.floor(
                    ((stage!.clientWidth - 54) /
                      (red && !copyMode ? dims[0] : 390)) *
                      10,
                  ) * 10,
                ),
              )
            "
          >
            <ScanLine />
          </button>
        </div>
      </section>
      <div
        class="split"
        v-if="!fold && view === 'all'"
        @pointerdown="resize($event, true)"
      />
      <aside
        v-show="!fold && view === 'all'"
        class="pane"
        :style="{ width: cfg.right + 'px' }"
      >
        <Styles v-model="bg" @notice="notice" />
        <div class="actions">
          <button v-if="!red" class="check" @click="report?.showModal()">
            <TriangleAlert v-if="issues.length" /><ShieldCheck v-else />排版检查
            <span class="ml-auto">{{
              !has
                ? '等待输入'
                : issues.length
                  ? issues.length + ' 项提醒'
                  : '已通过'
            }}</span><ChevronRight />
          </button>
          <div class="flex relative" v-if="!red">
            <button class="primary grow" :disabled="!has" @click="output()">
              <Copy />复制到公众号</button
            ><button
              class="primary arrow"
              :disabled="!has"
              title="更多导出选项"
              @click.stop="menu = !menu"
            >
              <ChevronDown />
            </button>
            <div class="menu" v-if="menu">
              <button @click="output('plain')"><FileText />复制纯文本</button
              ><button @click="output('source')"><FileCode />复制 HTML</button
              ><button @click="output('html')"><Download />导出 HTML</button
              ><button @click="output('long')">
                <ImageIcon />导出文章长图
              </button>
            </div>
          </div>
          <template v-else
            ><button
              class="secondary w-full mb-2"
              :disabled="!has || (!copyMode && !pages.length)"
              @click="output()"
            >
              <Copy />{{ copyMode ? '复制发布文案' : '复制当前图片' }}</button
            ><button
              class="primary w-full"
              :disabled="!pages.length"
              @click="output('all')"
            >
              <Images />导出全部图卡与文案
            </button></template
          >
        </div>
      </aside>
    </main>
    <dialog ref="settings">
      <div class="row">
        <h3>偏好设置</h3>
        <button class="ico" @click="settings?.close()"><X /></button>
      </div>
      <label class="row"
        >界面外观<select v-model="cfg.appearance">
          <option>跟随系统</option>
          <option>浅色</option>
          <option>深色</option>
        </select></label
      ><label class="row"
        >清空或退出前确认<input type="checkbox" v-model="cfg.confirm"
      /></label>
      <hr />
      <p class="muted">
        仅保存排版偏好、个人模板与窗口设置。原稿和图片仅在本次编辑期间保留。
      </p>
      <div class="row mt-4">
        <button @click="configFile?.click()">导入配置</button
        ><input
          ref="configFile"
          type="file"
          hidden
          accept=".json"
          @change="configAction(configFile?.files?.[0])"
        /><button @click="configAction()">导出配置</button
        ><button
          @click="
            store.cfg = defaults();
            bg = ''
          "
        >
          恢复默认配置
        </button>
      </div>
    </dialog>
    <dialog ref="report">
      <div class="row">
        <h3>公众号排版检查</h3>
        <button class="ico" @click="report?.close()"><X /></button>
      </div>
      <p v-if="!has">请输入原稿</p>
      <template v-else
        ><p v-if="!issues.length">标签、内联样式和文本包裹检查通过。</p>
        <p v-for="issue in issues" :key="issue" class="my-2">· {{ issue }}</p>
        <hr />
        <p class="muted">
          这是本地规则检查，实际样式请以公众号后台预览为准。
        </p></template
      >
    </dialog>
    <div class="capture" ref="capture" />
    <div v-if="toast" role="status" class="toast">{{ toast }}</div>
    <div v-if="busy" class="busy">{{ busy }}</div>
  </div>
</template>

