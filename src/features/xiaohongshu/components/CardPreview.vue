<script setup lang="ts">
import { useDocumentStore } from '@/stores/document'
import { usePreview } from '@/features/preview/composables/usePreview'
const preview = usePreview()
const manuscript = useDocumentStore()
defineProps<{ zoom: number }>()
</script>

<template>
  <div
    v-if="preview.copyMode"
    class="sheet caption"
    :style="{ zoom: zoom / 100 }"
  >
    {{ manuscript.caption }}
  </div>
  <div
    v-else-if="preview.pages.length"
    class="sheet card"
    :style="{ zoom: zoom / 100, width: preview.dims[0] + 'px' }"
    v-html="preview.cardHTML(preview.index)"
  />
  <p v-else class="muted text-center mt-16">
    {{ preview.pageError || (preview.paginating ? '正在分页…' : '暂无图卡') }}
  </p>
</template>
<style scoped>
.sheet.card {
  min-height: 0;
}
.caption {
  padding: 24px;
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
