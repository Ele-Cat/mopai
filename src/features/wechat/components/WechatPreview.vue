<script setup lang="ts">
import { usePreview } from '@/features/preview/composables/usePreview'
import { useSettingsStore } from '@/stores/settings'
const settings = useSettingsStore()
const preview = usePreview()
defineProps<{ zoom: number }>()
</script>

<template>
  <div
    class="sheet"
    :class="settings.cfg.previewDevice"
    :style="{ zoom: zoom / 100 }"
    v-html="preview.html"
  />
</template>
<style scoped>
.sheet.phone {
  width: 375px;
  border: 7px solid #202b31;
  border-radius: 30px;
  background: #fff;
  padding-top: 28px;
  position: relative;
}
.phone::before {
  content: '';
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 6px;
  background: #202b31;
  border-radius: 4px;
}
.sheet.desktop {
  width: 680px;
  position: relative;
  padding-top: 32px;
}
.desktop::before {
  content: '●  ●  ●';
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  height: 32px;
  background: #e5e9ec;
  color: #88959d;
  line-height: 32px;
  padding-left: 14px;
  font-size: 10px;
  letter-spacing: 2px;
}
</style>
