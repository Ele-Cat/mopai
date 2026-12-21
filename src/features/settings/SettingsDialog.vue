<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import {
  Archive,
  Database,
  Info,
  Laptop,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { version } from '../../../package.json'
import { desktop, modifier, mac, linux } from '@/services/desktop'
import { useSettingsStore } from '@/stores/settings'
import AboutSettings from './AboutSettings.vue'
import { useUpdates } from './updates'
import ConfigOptions from './ConfigOptions.vue'

const tabs = [
  ['general', '通用设置', SlidersHorizontal],
  ['preview', '预览设置', Monitor],
  ['drafts', '草稿与保存', Archive],
  ['config', '配置管理', Database],
  ['about', '关于与更新', Info],
] as const
const appearances = [
  ['跟随系统', Laptop],
  ['浅色', Sun],
  ['深色', Moon],
] as const
const { cfg, error } = storeToRefs(useSettingsStore())
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const active = ref(0)
const updates = useUpdates()
const emit = defineEmits<{ resetLayout: [] }>()

defineExpose({
  async showModal(about = false) {
    if (about) {
      active.value = tabs.length - 1
      updates.announce = false
      await nextTick()
    }
    dialog.value?.showModal()
    dialog.value
      ?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
      ?.focus()
  },
})
watch(active, (index) => {
  if (tabs[index][0] === 'about') updates.announce = false
})
function navigate(event: KeyboardEvent) {
  const count = tabs.length
  switch (event.key) {
    case 'Home':
      active.value = 0
      break
    case 'End':
      active.value = count - 1
      break
    case 'ArrowUp':
      active.value = (active.value + count - 1) % count
      break
    case 'ArrowDown':
      active.value = (active.value + 1) % count
      break
    default:
      return
  }
  event.preventDefault()
  const list = event.currentTarget as HTMLElement
  list.querySelectorAll('button')[active.value].focus()
}
</script>

<template>
  <dialog
    @cancel="updates.phase === 'installing' && $event.preventDefault()"
    class="preferences"
    ref="dialog"
    aria-labelledby="preferences-title"
  >
    <div class="rail">
      <h2 id="preferences-title">偏好设置</h2>
      <div
        role="tablist"
        aria-label="设置分类"
        aria-orientation="vertical"
        @keydown="navigate"
      >
        <button
          v-for="([key, name, icon], i) in tabs"
          :key="key"
          role="tab"
          :id="`tab-${key}`"
          :aria-selected="active === i"
          :aria-controls="`panel-${key}`"
          :tabindex="active === i ? 0 : -1"
          :disabled="updates.phase === 'installing'"
          @click="active = i"
        >
          <component :is="icon" aria-hidden="true" />{{ name }}
        </button>
      </div>
      <span class="version">墨排 v{{ version }}</span>
    </div>
    <div class="content">
      <div class="row heading">
        <h3>{{ tabs[active][1] }}</h3>
        <button
          class="ico"
          :disabled="updates.phase === 'installing'"
          aria-label="关闭"
          @click="dialog?.close()"
        >
          <X />
        </button>
      </div>
      <section
        v-for="([key], i) in tabs"
        :key="key"
        v-show="active === i"
        role="tabpanel"
        :id="`panel-${key}`"
        :aria-labelledby="`tab-${key}`"
        class="scroll"
      >
        <template v-if="key === 'general'">
          <fieldset>
            <legend>界面外观</legend>
            <div class="themes">
              <label v-for="[name, icon] in appearances" :key="name">
                <input
                  class="sr-only"
                  type="radio"
                  name="appearance"
                  v-model="cfg.appearance"
                  :value="name"
                />
                <component :is="icon" aria-hidden="true" />{{ name }}
              </label>
            </div>
          </fieldset>
          <div class="row">
            <div>工作台布局<small>重置编辑、预览和样式三栏的宽度。</small></div>
            <button class="secondary" @click="emit('resetLayout')">
              恢复默认宽度
            </button>
          </div>
          <label v-if="desktop" class="row"
            >点击关闭按钮时
            <select v-model="cfg.closeAction">
              <option value="tray">
                {{
                  mac
                    ? '收起到菜单栏'
                    : linux
                      ? '最小化到任务栏'
                      : '收起到系统托盘'
                }}
              </option>
              <option value="exit">直接退出程序</option>
            </select>
          </label>
          <label class="row"
            ><span
              >清空或退出前确认<small
                >原稿有未保存的修改时，先询问是否放弃。</small
              ></span
            >
            <input type="checkbox" v-model="cfg.confirm" />
          </label>
        </template>
        <template v-else-if="key === 'preview'">
          <label class="row"
            ><span
              >预览背景<small>仅影响工作台，复制和导出时不带背景。</small></span
            >
            <select v-model="cfg.previewTone">
              <option>默认</option>
              <option>暖白</option>
              <option>深灰</option>
            </select>
          </label>
          <label class="row"
            >公众号预览模式
            <select v-model="cfg.previewDevice">
              <option value="normal">普通预览</option>
              <option value="phone">手机预览</option>
              <option value="desktop">电脑预览</option>
            </select>
          </label>
          <label class="row"
            ><span
              >公众号同步滚动<small
                >双向同步时，滚动原稿或预览都能定位另一侧。</small
              ></span
            >
            <select v-model="cfg.scrollSync">
              <option value="both">双向同步</option>
              <option value="follow">预览跟随</option>
              <option value="off">关闭同步</option>
            </select>
          </label>
        </template>
        <template v-else-if="key === 'drafts'">
          <label class="row"
            ><span
              >自动保存到草稿箱<small
                >仅在原稿有改动时保存，不会改写外部文件。</small
              ></span
            >
            <input type="checkbox" v-model="cfg.autoSave" />
          </label>
          <label class="row"
            >保存间隔
            <select :disabled="!cfg.autoSave" v-model.number="cfg.saveInterval">
              <option value="15">15 秒</option>
              <option value="30">30 秒</option>
              <option value="60">1 分钟</option>
              <option value="300">5 分钟</option>
            </select>
          </label>
          <div class="row">
            <div>
              本机草稿箱<small
                >手动和自动保存的原稿及图片都会留在本机，每篇最多保留最近 10
                个版本。按 {{ modifier }}+S 可将原稿保存为独立的 .mopai
                文件。</small
              >
            </div>
          </div>
        </template>
        <AboutSettings v-else-if="key === 'about'" />
        <ConfigOptions v-else-if="active === i" />
      </section>
      <p class="hint" role="status">
        {{ error || '设置更改即时生效，自动保存在本机。' }}
      </p>
    </div>
  </dialog>
</template>

<style scoped>
.preferences {
  width: min(880px, 94vw);
  height: min(568px, 90vh);
  border: 0;
  border-radius: 12px;
  padding: 0;
  overflow: hidden;
  --selected-ink: color-mix(in srgb, var(--accent) 74%, var(--ink));
}
.preferences[open] {
  display: grid;
  grid-template-columns: 204px minmax(0, 1fr);
}
.rail,
.content {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.rail {
  padding: 0 12px 20px;
  background: var(--bg);
  border-right: 1px solid var(--line);
  overflow: auto;
}
h2,
.heading {
  display: flex;
  align-items: center;
  min-height: 76px;
}
h2,
h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--ink);
}
h2,
.version {
  padding-left: 14px;
}
[role='tablist'] {
  display: grid;
  gap: 4px;
  padding-bottom: 16px;
}
[role='tab'] {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  height: 46px;
  border-radius: 7px;
}
[role='tab']:hover {
  background: var(--panel);
}
[role='tab'][aria-selected='true'] {
  color: var(--selected-ink);
  font-weight: 600;
  background: var(--selected);
}
.version {
  margin-top: auto;
  font-size: 12px;
}
.content {
  padding: 0 32px;
}
.heading {
  border-bottom: 1px solid var(--line);
}
.heading .ico {
  margin-right: -6px;
}
section {
  padding-inline: 3px;
  margin-inline: -3px;
  color: var(--ink);
}
section :deep(.row) {
  min-height: 84px;
  padding: 18px 0;
  gap: 16px;
}
section :deep(.row + .row),
fieldset + .row {
  border-top: 1px solid var(--line);
}
section :deep(small) {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text);
}
section :deep(.secondary),
select {
  font-size: 13px;
  min-height: 34px;
  min-width: 140px;
  flex: none;
}
section :deep(.secondary) {
  padding: 6px 12px;
  font-weight: 500;
}
section :deep(.secondary:hover) {
  background: var(--selected);
  color: var(--selected-ink);
}
select:disabled {
  color: var(--soft);
  background: var(--bg);
  cursor: default;
}
label:has(input) {
  cursor: pointer;
}
input[type='checkbox'] {
  flex: none;
}
input[type='checkbox']:not(:checked) {
  background: var(--soft);
}
fieldset {
  padding: 0 0 20px;
  min-width: 0;
  margin-top: 16px;
}
.themes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;
}
.themes label {
  display: flex;
  position: relative;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 46px;
  border: 1px solid var(--line);
  border-radius: 7px;
}
.themes svg {
  width: 17px;
  height: 17px;
}
.themes label:hover {
  background: var(--bg);
}
.themes label:has(:checked) {
  background: var(--selected);
  color: var(--selected-ink);
  border-color: var(--accent);
  font-weight: 600;
}
.themes label:has(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.hint {
  padding: 14px 0;
  font-size: 12px;
  color: var(--soft);
  border-top: 1px solid var(--line);
}
@media (max-width: 720px) {
  .preferences[open] {
    grid-template-columns: 140px minmax(0, 1fr);
  }
  .content {
    padding: 0 16px;
  }
  [role='tab'] {
    padding: 0 8px;
    gap: 6px;
  }
  section :deep(.row),
  .themes label {
    flex-wrap: wrap;
    gap: 6px;
  }
  .themes {
    gap: 6px;
  }
  .themes label {
    height: auto;
    padding: 8px 0;
  }
}
</style>
