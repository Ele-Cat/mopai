<script setup lang="ts">
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ScanLine,
  FileText,
  Smartphone,
  Monitor,
  LayoutGrid,
  Maximize2,
} from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
const settings = useSettingsStore()
const zoom = defineModel<number>('zoom', { required: true })
const index = defineModel<number>('index', { required: true })
defineProps<{ count: number }>()
defineEmits<{ fit: []; height: [] }>()
const grid = defineModel<boolean>('grid', { required: true })
const devices = [
  ['normal', '普通预览', FileText],
  ['phone', '手机预览', Smartphone],
  ['desktop', '电脑预览', Monitor],
] as const
</script>

<template>
  <div class="zoom">
    <template v-if="!settings.red">
      <button
        v-for="[id, label, icon] in devices"
        :key="id"
        :title="label"
        class="ico"
        :aria-pressed="settings.cfg.previewDevice === id"
        @click="settings.cfg.previewDevice = id"
      >
        <component :is="icon" />
      </button>
      <i class="sep" />
    </template>
    <button
      v-if="count"
      class="ico"
      title="图卡网格"
      :aria-pressed="grid"
      @click="grid = !grid"
    >
      <LayoutGrid />
    </button>
    <template v-if="!grid">
      <template v-if="count"
        ><button
          class="ico"
          :disabled="!index"
          aria-label="上一页"
          @click="index--"
        >
          <ChevronLeft /></button
        >{{ index + 1 }} / {{ count
        }}<button
          class="ico"
          :disabled="index + 1 >= count"
          aria-label="下一页"
          @click="index++"
        >
          <ChevronRight /></button
        ><i class="sep" /></template
      ><button
        class="ico"
        :disabled="zoom <= 40"
        aria-label="缩小"
        @click="zoom = Math.max(40, zoom - 10)"
      >
        <Minus /></button
      ><button title="还原比例" @click="zoom = 100">{{ zoom }}%</button
      ><button
        class="ico"
        :disabled="zoom >= 200"
        aria-label="放大"
        @click="zoom = Math.min(200, zoom + 10)"
      >
        <Plus /></button
      ><button class="ico" title="适应宽度" @click="$emit('fit')">
        <ScanLine />
      </button>
      <button
        v-if="count"
        class="ico"
        title="适应高度"
        @click="$emit('height')"
      >
        <Maximize2 />
      </button> </template
    ><span v-else>全部 {{ count }} 张 · 点击图卡查看</span>
    <template v-if="settings.cfg.platform === 'wechat'">
      <i class="sep" />
      <select
        v-model="settings.cfg.scrollSync"
        title="同步滚动"
        aria-label="同步滚动"
      >
        <option value="follow">预览跟随</option>
        <option value="both">双向同步</option>
        <option value="off">关闭同步</option>
      </select>
    </template>
  </div>
</template>
<style scoped>
.zoom {
  justify-content: center;
  gap: 4px;
  background: var(--panel);
  border-top: 1px solid var(--line);
  font: 13px Arial;
  height: 53px;
  flex: none;
}
.zoom .sep {
  margin: 0 4px;
}
.zoom .ico[aria-pressed='true'],
.zoom select {
  color: var(--accent);
  background: var(--selected);
  border-color: transparent;
}
.zoom .ico {
  width: 30px;
  height: 30px;
}
.zoom select {
  min-width: 0;
  padding: 5px 6px;
  font-size: 12px;
  font-family: 'Microsoft YaHei UI', sans-serif;
}
@media (max-height: 760px) {
  .zoom {
    height: 42px;
  }
}
</style>
