<script setup lang="ts">
import { ref } from 'vue'
import AppDialog from '@/components/common/AppDialog.vue'
defineProps<{ issues: string[]; has: boolean }>()
const report = ref<InstanceType<typeof AppDialog>>()
defineExpose({ showModal: () => report.value?.showModal() })
</script>

<template>
  <AppDialog ref="report" title="公众号排版检查">
    <p v-if="!has">请输入原稿</p>
    <template v-else
      ><p v-if="!issues.length">标签、内联样式和文本包裹检查通过。</p>
      <p v-for="issue in issues" :key="issue" class="my-2">· {{ issue }}</p>
      <hr />
      <p class="muted">
        这是本地规则检查，实际样式请以公众号后台预览为准。
      </p></template
    >
  </AppDialog>
</template>
