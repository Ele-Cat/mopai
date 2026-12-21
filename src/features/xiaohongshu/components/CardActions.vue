<script setup lang="ts">
import { shortcutKey } from '@/services/desktop'
import { ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { Copy, Images, ChevronDown, FileDown } from 'lucide-vue-next'
import { usePreview } from '@/features/preview/composables/usePreview'
import type { ExportAction } from '@/composables/useExport'
import { useDocumentStore } from '@/stores/document'
import { storeToRefs } from 'pinia'
const { has } = storeToRefs(useDocumentStore())
const preview = usePreview()
const emit = defineEmits<{ output: [action?: ExportAction] }>()
const menu = ref(false)
useEventListener(window, 'click', () => (menu.value = false))
useEventListener(window, 'keydown', (e) => {
  if (e.key === 'Escape' || shortcutKey(e)) menu.value = false
})
</script>

<template>
  <button
    class="secondary w-full mb-2"
    :disabled="!has || (!preview.copyMode && !preview.pages.length)"
    @click="emit('output')"
  >
    <Copy />{{ preview.copyMode ? '复制发布文案' : '复制当前图片' }}
  </button>
  <div class="flex relative">
    <button
      class="primary grow"
      :disabled="!preview.pages.length"
      @click="emit('output', 'all')"
    >
      <Images />导出全部图卡与文案
    </button>
    <button
      class="primary arrow"
      :disabled="!has"
      title="更多导出选项"
      :aria-expanded="menu"
      @click.stop="menu = !menu"
    >
      <ChevronDown />
    </button>
    <div class="menu" v-if="menu">
      <button @click="emit('output', 'markdown')" title="含本地图片时导出 ZIP">
        <FileDown />导出 Markdown
      </button>
    </div>
  </div>
</template>
