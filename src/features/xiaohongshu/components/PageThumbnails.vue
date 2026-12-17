<script setup lang="ts">
import { toRefs } from 'vue'
import { usePreview } from '@/features/preview/composables/usePreview'
const preview = usePreview()
const { pages, index, cardHTML, dims } = toRefs(preview)
</script>

<template>
  <div class="thumbs">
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
</template>
<style scoped>
.thumbs {
  overflow-x: auto;
  flex: none;
  gap: 8px;
  padding: 4px 20px;
}
.thumbs button {
  font: 11px 'Microsoft YaHei';
  padding: 3px;
  border: 1px solid transparent;
  border-radius: 4px;
}
.thumbs :deep(span) {
  display: block;
  overflow: hidden;
  margin-bottom: 2px;
}
.thumbs button.picked {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
