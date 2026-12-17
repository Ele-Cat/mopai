<script setup lang="ts">
import { fonts } from '@/config/fonts'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
const { current } = storeToRefs(useSettingsStore())
const range = [
  ['size', '正文字号', 12, 24, 1, 'px'],
  ['line', '行间距', 1.2, 2.6, 0.05, ''],
  ['gap', '段落间距', 0, 40, 1, 'px'],
  ['spacing', '字间距', 0, 4, 0.1, 'px'],
  ['padding', '左右留白', 0, 48, 1, 'px'],
  ['radius', '图片圆角', 0, 36, 1, 'px'],
] as const
</script>

<template>
  <label class="row"
    >正文字体<select v-model="current.font">
      <option v-for="(_, font) in fonts" :key="font">{{ font }}</option>
    </select></label
  >
  <label
    v-for="[key, label, min, max, step, unit] in range"
    :key="key"
    class="row gap-3"
    >{{ label
    }}<input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      v-model.number="current[key]"
      :style="{ '--pct': ((current[key] - min) / (max - min)) * 100 + '%' }"
    /><span class="num">{{ current[key] }}{{ unit }}</span></label
  >
</template>
<style scoped>
.num {
  width: 45px;
  text-align: right;
  color: var(--soft);
  font: 12px Arial;
}
</style>
