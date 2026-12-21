<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useUpdates } from '@/features/settings/updates'
import { desktop } from '@/services/desktop'
import DraftDialog from '@/features/drafts/DraftDialog.vue'
import { useDraftStore } from '@/features/drafts/store'
import type { LoadedDraft } from '@/features/drafts/format'
import { useToast } from '@/composables/useToast'
import AppHeader from '@/components/layout/AppHeader.vue'
import Splitter from '@/components/common/Splitter.vue'
import EditorPanel from '@/features/editor/components/EditorPanel.vue'
import PreviewPanel from '@/features/preview/components/PreviewPanel.vue'
import StylePanel from '@/features/styling/StylePanel.vue'
import SettingsDialog from '@/features/settings/SettingsDialog.vue'
import { platforms } from '@/config/platforms'
import { providePreview } from '@/features/preview/composables/usePreview'
import { useScrollSync } from '@/composables/useScrollSync'
import { useLayout } from '@/composables/useLayout'
import { useExport } from '@/composables/useExport'
import { useWindow } from '@/composables/useWindow'
import { useShortcuts } from '@/composables/useShortcuts'
import { useDocumentStore } from '@/stores/document'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
const { cfg } = storeToRefs(useSettingsStore())
const { hasDraft: has } = storeToRefs(useDocumentStore())
const busy = defineModel<string>('busy', { required: true })
const editor = ref<InstanceType<typeof EditorPanel>>()
const previewPanel = ref<InstanceType<typeof PreviewPanel>>()
const settings = ref<InstanceType<typeof SettingsDialog>>()
const {
  fold,
  view,
  left,
  right,
  width,
  reset,
  adjust,
  resize,
  toggle,
  toggleStyles,
} = useLayout()
const preview = providePreview()
const { output } = useExport(preview, busy, () => editor.value!.markdown())
const draft = useDraftStore()
const updates = useUpdates()
let checkTimer: number | undefined
onMounted(() => {
  if (desktop && !import.meta.env.DEV)
    checkTimer = window.setTimeout(() => updates.check(true), 3000)
})
onUnmounted(() => clearTimeout(checkTimer))
watch(
  () => updates.phase,
  (phase, previous) => {
    if (phase === 'installing') busy.value = '正在准备安装更新…'
    else if (previous === 'installing') busy.value = ''
  },
  { flush: 'sync' },
)
const draftBox = ref<InstanceType<typeof DraftDialog>>()
const notice = useToast()
async function save(as = false) {
  if (busy.value || draft.saving) return
  const success = await draft.save(as)
  if (draft.error) notice(draft.error)
  else if (success)
    notice(draft.dirty ? '已保存上一版，仍有新修改' : '草稿已保存')
}
function restore(data: LoadedDraft) {
  return editor.value?.restore(data) ?? false
}
watch(
  () => [cfg.value.autoSave, cfg.value.saveInterval] as const,
  ([enabled, seconds], _, cleanup) => {
    if (!enabled) return
    const timer = window.setInterval(async () => {
      if (
        !draft.dirty ||
        draft.saving ||
        busy.value ||
        document.querySelector('dialog[open]')
      )
        return
      await draft.save(false, true)
      if (draft.error) notice(draft.error)
    }, seconds * 1000)
    cleanup(() => clearInterval(timer))
  },
  { immediate: true },
)
useScrollSync(editor, previewPanel, preview, view)
function open() {
  editor.value?.open()
}
function openSettings() {
  settings.value?.showModal()
}
useWindow(busy, openSettings)
useShortcuts({ busy, view, toggle, open, save, settings: openSettings, output })
</script>

<template>
  <AppHeader
    :has="has"
    :view="view"
    @open="open"
    @save="save"
    @drafts="draftBox?.open()"
    @clear="editor?.clear()"
    :fold="fold"
    @reset-layout="reset"
    @focus="toggle('write')"
    @styles="toggleStyles"
    @settings="openSettings"
  />
  <div
    v-if="updates.announce && updates.update"
    class="restore-bar"
    role="status"
  >
    发现墨排新版本 v{{ updates.update.version }}
    <button class="link" @click="settings?.showModal(true)">查看更新</button>
    <button class="link" @click="updates.announce = false">稍后提醒</button>
    <button class="link" @click="updates.toggleSkip()">跳过此版本</button>
  </div>
  <div v-if="draft.recovery && !draft.id && !has" class="restore-bar">
    有一篇自动保存的草稿可恢复。
    <button class="link" @click="draftBox?.open()">查看草稿箱</button>
    <button class="link" @click="draft.remember('')">忽略</button>
  </div>
  <main>
    <EditorPanel
      ref="editor"
      v-show="view !== 'preview'"
      :style="{ width: view === 'write' ? '100%' : left + 'px' }"
    />
    <Splitter
      label="原稿宽度"
      :value="Math.round((left / width) * 100)"
      @reset="reset"
      @adjust="adjust(false, $event)"
      v-if="view === 'all'"
      @start="resize($event)"
    />
    <PreviewPanel
      ref="previewPanel"
      v-show="view !== 'write'"
      :expanded="view === 'preview'"
      @toggle="toggle('preview')"
      @example="editor?.example()"
    />
    <Splitter
      label="样式面板宽度"
      :value="Math.round((right / width) * 100)"
      @reset="reset"
      @adjust="adjust(true, $event)"
      v-if="!fold && view === 'all'"
      @start="resize($event, true)"
    />
    <aside
      v-show="!fold && view === 'all'"
      class="pane"
      :style="{ width: right + 'px' }"
    >
      <StylePanel />
      <div class="actions">
        <component :is="platforms[cfg.platform].actions" @output="output" />
      </div>
    </aside>
  </main>
  <DraftDialog ref="draftBox" :restore="restore" />
  <SettingsDialog ref="settings" @reset-layout="reset" />
  <div class="capture" ref="capture" />
</template>
<style scoped>
.restore-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  font-size: 13px;
  padding: 7px;
  background: var(--selected);
  color: var(--ink);
}
.capture {
  position: fixed;
  left: -5000px;
  top: 0;
  background: white;
  color-scheme: light;
}
</style>
