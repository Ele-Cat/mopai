<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { RotateCcw } from 'lucide-vue-next'
import PersonalTemplates from './PersonalTemplates.vue'
import TemplateGallery from './TemplateGallery.vue'
import ColorPicker from './ColorPicker.vue'
import TypographySettings from './TypographySettings.vue'
import { useTemplates } from './useTemplates'
import { platforms } from '@/config/platforms'
import ComponentPanel from '@/features/wechat/components/ComponentPanel.vue'
import CopyPanel from '@/features/wechat/components/CopyPanel.vue'
import BackgroundPanel from '@/features/wechat/components/BackgroundPanel.vue'
import PresetBar from '@/features/wechat/components/PresetBar.vue'
const { cfg, red, library, current, apply } = useTemplates()
type Tab = '排版样式' | '组件' | '文案' | '细节设置'
const tab = ref<Tab>('排版样式')
const tabs = computed<Tab[]>(() =>
  red.value
    ? ['排版样式', '细节设置']
    : ['排版样式', '组件', '文案', '细节设置'],
)
const detail = computed(() => tab.value === '细节设置')
const scroll = ref<HTMLElement>()
watch(red, () => {
  if (!tabs.value.includes(tab.value)) tab.value = '排版样式'
})
const offsets = new Map<string, number>()
const expanded = ref<Record<string, boolean>>({})
function remember(key: string, e: Event) {
  expanded.value[key] = (e.currentTarget as HTMLDetailsElement).open
}
watch([tab, red], async ([next, platform], [old, previous]) => {
  offsets.set(`${previous}:${old}`, scroll.value?.scrollTop ?? 0)
  await nextTick()
  scroll.value?.scrollTo(0, offsets.get(`${platform}:${next}`) ?? 0)
})
</script>

<template>
  <div class="bar tabs" :class="{ wechat: !red }">
    <button
      v-for="item in tabs"
      :key="item"
      :class="{ chosen: tab === item }"
      :aria-pressed="tab === item"
      @click="tab = item"
    >
      {{ item }}
    </button>
    <button
      title="重置当前模板"
      class="ico ml-auto"
      @click="apply(library[current.index].style)"
    >
      <RotateCcw />
    </button>
  </div>
  <div ref="scroll" class="settings scroll">
    <ComponentPanel v-if="tab === '组件'" />
    <CopyPanel v-else-if="tab === '文案'" />
    <template v-else>
      <div v-show="!detail">
        <PersonalTemplates />
        <TemplateGallery />
        <ColorPicker />
        <details
          v-if="!red"
          :open="expanded.background"
          @toggle="remember('background', $event)"
        >
          <summary>
            文章背景 <span>{{ cfg.wechat.texture }}</span>
          </summary>
          <BackgroundPanel />
        </details>
        <details :open="expanded.fonts" @toggle="remember('fonts', $event)">
          <summary>
            字体与间距 <span>{{ current.font }} · {{ current.size }} px</span>
          </summary>
          <TypographySettings />
        </details>
        <details
          v-if="!red"
          :open="expanded.themes"
          @toggle="remember('themes', $event)"
        >
          <summary>
            主题预设 <span>{{ cfg.themes.length }} 套</span>
          </summary>
          <PresetBar kind="themes" />
        </details>
      </div>
      <template v-if="detail">
        <strong>文字与背景</strong>
        <label class="row"
          >正文颜色<input type="color" v-model="current.ink"
        /></label>
        <label class="row"
          >背景颜色<input type="color" v-model="current.paper"
        /></label>
        <label class="row"
          >文字粗细<select v-model="current.weight">
            <option value="400">常规</option>
            <option value="500">中等</option>
            <option value="600">加粗</option>
          </select></label
        >
      </template>
      <component :is="platforms[cfg.platform].settings" :detail="detail" />
    </template>
  </div>
</template>
<style scoped>
.tabs {
  gap: 21px;
}
.tabs.wechat {
  gap: 0;
  justify-content: space-between;
  padding-inline: 16px;
  font-size: 13px;
}
.tabs.wechat .ico {
  margin-left: 0;
}
.tabs.wechat > button:not(.ico) {
  padding: 0 3px;
}
.settings {
  padding-top: 11px;
}
.settings :deep(strong) {
  font-size: 14px;
}
details {
  border-top: 1px solid var(--line);
}
summary {
  display: flex;
  align-items: center;
  cursor: pointer;
  min-height: 45px;
  color: var(--ink);
  font-weight: 600;
}
summary span {
  margin-left: auto;
  font-size: 12px;
  color: var(--soft);
  font-weight: 400;
}
summary::after {
  content: '';
  width: 7px;
  height: 7px;
  transform: rotate(45deg);
  border-right: 1px solid;
  border-bottom: 1px solid;
  margin: 0 5px 4px 12px;
}
details[open] summary::after {
  transform: rotate(225deg);
  margin-bottom: -3px;
}
details[open] {
  padding-bottom: 10px;
}
summary:hover {
  color: var(--accent);
}
</style>
