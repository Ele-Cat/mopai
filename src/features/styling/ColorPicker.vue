<script setup lang="ts">
import { Check, Plus } from 'lucide-vue-next'
import { useTemplates } from './useTemplates'
const { current, library } = useTemplates()
</script>

<template>
  <div class="row mt-4">
    <strong>主题色</strong
    ><span class="muted font-mono uppercase">{{ current.accent }}</span>
  </div>
  <div class="palette">
    <button
      v-for="v in library"
      :key="v.name"
      :title="v.name"
      :style="{ background: v.style.accent }"
      @click="current.accent = v.style.accent"
    >
      <Check v-if="current.accent === v.style.accent" /></button
    ><label title="自定义颜色"
      ><Plus /><input type="color" v-model="current.accent"
    /></label>
  </div>
</template>
<style scoped>
.palette {
  justify-content: space-between;
  padding: 6px 0;
}
.palette button,
.palette label {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  position: relative;
}
.palette button svg {
  color: white;
  width: 14px;
  stroke-width: 3;
}
.palette button:has(svg) {
  outline: 1px solid var(--soft);
  outline-offset: 2px;
}
.palette label {
  border: 1px dashed var(--soft);
}
.palette label svg {
  width: 13px;
}
</style>
