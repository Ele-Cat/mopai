<script setup lang="ts">
import { shortcutKey } from '@/services/desktop'
import { ref, toRef } from 'vue'
import { useEventListener } from '@vueuse/core'
import {
  Copy,
  ChevronRight,
  ChevronDown,
  TriangleAlert,
  ShieldCheck,
  Download,
  FileDown,
  FileText,
  FileCode,
  Image as ImageIcon,
} from 'lucide-vue-next'
import InspectDialog from './InspectDialog.vue'
import { usePreview } from '@/features/preview/composables/usePreview'
import type { ExportAction } from '@/composables/useExport'
import { useDocumentStore } from '@/stores/document'
import { storeToRefs } from 'pinia'
const { hasWechat: has } = storeToRefs(useDocumentStore())
const preview = usePreview()
const emit = defineEmits<{ output: [action?: ExportAction] }>()
const report = ref<InstanceType<typeof InspectDialog>>()
const issues = toRef(preview, 'issues')
const menu = ref(false)
function close() {
  menu.value = false
}
useEventListener(window, 'click', close)
useEventListener(window, 'keydown', (e) => {
  if (e.key === 'Escape' || shortcutKey(e)) close()
})
function output(action?: ExportAction) {
  close()
  emit('output', action)
}
</script>

<template>
  <button class="check" @click="report?.showModal()">
    <TriangleAlert v-if="issues.length" /><ShieldCheck v-else />排版检查
    <span class="ml-auto">{{
      !has ? '等待输入' : issues.length ? issues.length + ' 项提醒' : '已通过'
    }}</span><ChevronRight />
  </button>
  <div class="flex relative">
    <button class="primary grow" :disabled="!has" @click="output()">
      <Copy />复制到公众号</button
    ><button
      class="primary arrow"
      :disabled="!has"
      title="更多导出选项"
      :aria-expanded="menu"
      @click.stop="menu = !menu"
    >
      <ChevronDown />
    </button>
    <div class="menu" v-if="menu">
      <button @click="output('plain')"><FileText />复制纯文本</button
      ><button @click="output('source')"><FileCode />复制 HTML</button
      ><button @click="output('html')"><Download />导出 HTML</button
      ><button @click="output('markdown')" title="含本地图片时导出 ZIP">
        <FileDown />导出 Markdown
      </button>
      <button @click="output('long')"><ImageIcon />导出文章长图</button>
    </div>
  </div>
  <InspectDialog ref="report" :issues="issues" :has="has" />
</template>
<style scoped>
.check {
  font-size: 12px;
  width: 100%;
  margin: 2px 0 12px;
}
.check svg:first-child {
  color: var(--accent);
}
.check span,
.check svg:last-child {
  color: var(--soft);
}
</style>
