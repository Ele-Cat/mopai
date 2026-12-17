<script setup lang="ts">
import { ref, watch } from 'vue'
import { original, type Material } from './storage'
const props = defineProps<{ item: Material }>()
const url = ref('')
const failed = ref(false)
watch(
  () => props.item.id,
  async (_, __, cleanup) => {
    let cancelled = false
    cleanup(() => {
      cancelled = true
      if (url.value) URL.revokeObjectURL(url.value)
    })
    try {
      const file = await original(props.item)
      if (!cancelled) url.value = URL.createObjectURL(file)
    } catch {
      failed.value = true
    }
  },
  { immediate: true },
)
</script>
<template>
  <span v-if="failed">图片缺失</span>
  <img
    v-else-if="url"
    :src="url"
    alt=""
    loading="lazy"
    @error="failed = true"
  />
</template>
