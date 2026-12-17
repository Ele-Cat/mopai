<script setup lang="ts">
import { computed, ref, watch, toRef } from 'vue'
import { useElementSize, useScroll } from '@vueuse/core'
import { ArrowUp } from 'lucide-vue-next'
import { platforms } from '@/config/platforms'
import PageThumbnails from '@/features/xiaohongshu/components/PageThumbnails.vue'
import PreviewZoom from './PreviewZoom.vue'
import PreviewEmpty from './PreviewEmpty.vue'
import PlatformTabs from './PlatformTabs.vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { usePreview } from '@/features/preview/composables/usePreview'
const preview = usePreview()
defineProps<{ expanded: boolean }>()
defineEmits<{ toggle: []; example: [] }>()
const { cfg, red } = storeToRefs(useSettingsStore())
const doc = useDocumentStore()
const has = computed(() => (red.value ? doc.has : doc.hasWechat))
const copyMode = toRef(preview, 'copyMode')
const count = computed(() =>
  red.value && !copyMode.value ? preview.pages.length : 0,
)
const stage = ref<HTMLElement>()
const { width, height } = useElementSize(stage)
const { y } = useScroll(stage)
const grid = ref(false)
const device = computed(() => cfg.value.previewDevice)
const isCard = computed(() => red.value && !copyMode.value)
const sheetWidth = computed(() =>
  isCard.value
    ? preview.dims[0]
    : red.value
      ? 390
      : { normal: 390, phone: 375, desktop: 680 }[device.value],
)
const requested = ref<number | 'width' | 'height'>()
const zoom = computed({
  get() {
    const manual = requested.value
    if (typeof manual === 'number') return manual
    const limit = manual === 'width' ? 200 : 100
    const horizontal = Math.floor(((width.value - 4) / sheetWidth.value) * 100)
    const vertical =
      manual === 'height' && isCard.value
        ? Math.floor(((height.value - 4) / preview.dims[1]) * 100)
        : 200
    return width.value
      ? Math.max(40, Math.min(limit, horizontal, vertical))
      : 100
  },
  set(n: number) {
    requested.value = n
  },
})
defineExpose({ stage, zoom })
watch(device, () => {
  requested.value = undefined
})
watch([red, copyMode, () => cfg.value.red.ratio], () => {
  requested.value = undefined
  grid.value = false
  if (stage.value) stage.value.scrollTop = 0
})
function selectCard(index: number) {
  preview.index = index
  grid.value = false
  if (stage.value) stage.value.scrollTop = 0
}
</script>

<template>
  <section class="preview pane grow" :data-tone="cfg.previewTone">
    <PlatformTabs :expanded="expanded" @toggle="$emit('toggle')" />
    <div v-if="red" class="seg mx-auto mt-3">
      <button :class="{ on: !copyMode }" @click="copyMode = false">
        图文卡片</button
      ><button :class="{ on: copyMode }" @click="copyMode = true">
        发布文案
      </button>
    </div>
    <div class="stage scroll" ref="stage">
      <PreviewEmpty v-if="!has" @example="$emit('example')" />
      <div v-else-if="grid && isCard && count" class="card-grid">
        <button
          v-for="(p, i) in preview.pages"
          :key="i"
          :aria-pressed="preview.index === i"
          @click="selectCard(i)"
        >
          <div
            :style="{ zoom: 148 / preview.dims[0] }"
            v-html="preview.cardHTML(i)"
          />
          {{ p.cover ? '封面' : `第 ${i + 1} 张` }}
        </button>
      </div>
      <component v-else :is="platforms[cfg.platform].preview" :zoom="zoom" />
    </div>
    <button
      class="ico back"
      v-if="y > 240 && !isCard"
      title="预览返回顶部"
      @click="stage?.scrollTo(0, 0)"
    >
      <ArrowUp />
    </button>
    <PageThumbnails v-if="count && !grid" />
    <PreviewZoom
      v-model:zoom="zoom"
      v-model:index="preview.index"
      :count="count"
      v-model:grid="grid"
      @fit="requested = 'width'"
      @height="requested = 'height'"
    />
  </section>
</template>
<style scoped>
.preview {
  background: var(--bg);
  position: relative;
  flex-basis: 0;
}
.preview[data-tone='暖白'] {
  background: #f3ecdf;
}
.preview[data-tone='深灰'] {
  background: #303638;
}
.back {
  position: absolute;
  right: 16px;
  bottom: 67px;
  background: var(--panel);
  box-shadow: var(--shadow);
}
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(152px, 1fr));
  justify-items: center;
  gap: 12px;
}
.card-grid button {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: hidden;
  font-size: 12px;
  padding-bottom: 5px;
}
.card-grid button > div {
  margin-bottom: 8px;
  text-align: left;
  white-space: normal;
}
.card-grid button:hover,
.card-grid button[aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
}
.stage {
  padding: 26px 16px;
  user-select: text;
}
@media (max-height: 760px) {
  .stage {
    padding: 15px;
  }
}
</style>
