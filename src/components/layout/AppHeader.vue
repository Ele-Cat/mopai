<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Archive,
  Save,
  SaveAll,
  ChevronDown,
  FolderOpen,
  Trash2,
  PanelsTopLeft,
  Minimize,
  Maximize,
  Settings2,
  PanelRight,
  Minus,
  Square,
  X,
  Moon,
  Sun,
  CircleCheck,
  CircleDot,
  AlertCircle,
  Loader,
} from 'lucide-vue-next'
import { onClickOutside, useEventListener } from '@vueuse/core'
import { win, shortcutKey, modifier, mac, linux } from '@/services/desktop'
import type { View } from '@/composables/useLayout'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { useDraftStore } from '@/features/drafts/store'
import { useTheme } from '@/composables/useTheme'

defineProps<{ view: View; has: boolean; fold: boolean }>()
const emit = defineEmits<{
  open: []
  save: [as: boolean]
  drafts: []
  clear: []
  focus: []
  styles: []
  settings: []
  resetLayout: []
}>()
const doc = useDocumentStore(),
  draft = useDraftStore(),
  settings = useSettingsStore()
const { dark } = useTheme()
const menu = ref<'file' | 'save'>(),
  group = ref<HTMLElement>()
const name = computed(() => doc.title.trim() || draft.name || '未命名草稿')
const time = computed(() =>
  draft.lastSaved
    ? new Date(draft.lastSaved).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '',
)
function close() {
  menu.value = undefined
}
function save() {
  close()
  emit('save', false)
}
function openDrafts() {
  close()
  emit('drafts')
}
onClickOutside(group, close)
useEventListener('keydown', (e) => {
  if (e.key === 'Escape' || shortcutKey(e)) close()
})
</script>
<template>
  <header data-tauri-drag-region>
    <div class="brand" data-tauri-drag-region>
      <img src="/mark.png" alt="" width="30" />墨排<span>MOPAI</span>
    </div>
    <i class="sep" />
    <div
      class="filetools"
      ref="group"
      @focusout="
        !group?.contains($event.relatedTarget as Node | null) && close()
      "
    >
      <div class="relative">
        <button
          class="top"
          :aria-expanded="menu === 'file'"
          @click="menu = menu === 'file' ? undefined : 'file'"
        >
          文件<ChevronDown class="small" />
        </button>
        <div class="flyout" v-if="menu === 'file'" @click="close">
          <button @click="$emit('open')">
            <FolderOpen />导入文件<kbd>{{ modifier }}+O</kbd>
          </button>
          <button @click="$emit('resetLayout')">
            <PanelsTopLeft />恢复默认布局
          </button>
          <button
            class="danger"
            :disabled="!has || draft.saving"
            @click="$emit('clear')"
          >
            <Trash2 />清空原稿
          </button>
        </div>
      </div>
      <div class="savegroup relative">
        <button
          class="top"
          :disabled="!has || draft.saving"
          :title="`保存草稿 ${modifier}+S`"
          @click="save"
        >
          <Save />保存
        </button>
        <button
          class="ico"
          title="保存选项"
          :aria-expanded="menu === 'save'"
          @click="menu = menu === 'save' ? undefined : 'save'"
        >
          <ChevronDown class="small" />
        </button>
        <div v-if="menu === 'save'" class="flyout" @click="close">
          <button :disabled="!has || draft.saving" @click="$emit('save', true)">
            <SaveAll />另存为… <kbd>{{ modifier }}+Shift+S</kbd>
          </button>
        </div>
      </div>
      <button class="top" :disabled="draft.saving" @click="openDrafts">
        <Archive />草稿箱
      </button>
    </div>
    <div class="grow h-full" data-tauri-drag-region />
    <div class="filename" data-tauri-drag-region>
      <strong data-tauri-drag-region :title="name">{{ name }}</strong>
      <span
        class="save-status"
        role="status"
        :title="draft.error || draft.path || draft.name"
      >
        <Loader v-if="draft.saving" /><AlertCircle
          v-else-if="draft.error"
        /><CircleDot v-else-if="draft.dirty || !draft.id" /><CircleCheck
          v-else
          class="saved"
        />
        {{ draft.status
        }}<time v-if="time && !draft.dirty && !draft.saving">{{ time }}</time>
      </span>
    </div>
    <button
      class="ico"
      title="专注编辑 F11"
      :aria-pressed="view === 'write'"
      @click="$emit('focus')"
    >
      <Minimize v-if="view === 'write'" /><Maximize v-else />
    </button>
    <button
      class="ico"
      title="显示或隐藏样式面板"
      :aria-pressed="!fold && view === 'all'"
      @click="$emit('styles')"
    >
      <PanelRight />
    </button>
    <button
      class="ico"
      :title="dark ? '切换浅色' : '切换深色'"
      @click="settings.cfg.appearance = dark ? '浅色' : '深色'"
    >
      <Sun v-if="dark" /><Moon v-else />
    </button>
    <button
      class="ico"
      :title="`偏好设置 ${modifier}+,`"
      @click="$emit('settings')"
    >
      <Settings2 />
    </button>
    <template v-if="win && !mac && !linux"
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
</template>
<style scoped>
header {
  height: 62px;
  padding: 0 9px 0 21px;
  border-bottom: 1px solid var(--line);
  gap: 4px;
  position: relative;
}
.brand {
  font-size: 19px;
  letter-spacing: 1px;
  font-weight: bold;
  gap: 9px;
  color: var(--ink);
  margin-right: 5px;
}
.brand span {
  font: bold 11px Arial;
  letter-spacing: 1.5px;
  color: var(--soft);
  margin-top: 5px;
}
.window {
  padding: 10px 13px;
}
.window svg {
  width: 14px;
  height: 14px;
}
.window.close:hover {
  background: #d94141;
  color: white;
}
@media (max-height: 760px) {
  header {
    height: 49px;
  }
}

.filetools,
.savegroup,
.filename,
.save-status {
  display: flex;
  align-items: center;
}
.filetools {
  gap: 6px;
}
.savegroup .ico {
  width: 23px;
  margin-left: -6px;
}
.small {
  width: 13px;
}
.filename {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  gap: 12px;
  max-width: min(480px, calc(100% - 930px));
  white-space: nowrap;
}
.filename strong {
  overflow: hidden;
  text-overflow: ellipsis;
}
.save-status {
  gap: 5px;
  color: var(--soft);
  font-size: 12px;
}
.save-status svg {
  width: 15px;
  height: 15px;
}
.saved {
  color: var(--accent);
}
.flyout {
  top: calc(100% + 5px);
  left: 0;
  min-width: 200px;
}
.danger {
  color: #c63e45;
}
.dark .danger {
  color: #ff999f;
}
.ico[aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}
@media (max-width: 1250px) {
  .brand span {
    display: none;
  }
  .filetools {
    gap: 0;
  }
  .filename {
    max-width: calc(100% - 804px);
  }
}
</style>
