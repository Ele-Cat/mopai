<script setup lang="ts">
import { Expand, Shrink } from 'lucide-vue-next'
import { platforms } from '@/config/platforms'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
const { cfg } = storeToRefs(useSettingsStore())
defineProps<{ expanded: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <div class="bar platform">
    <button
      v-for="(platform, key) in platforms"
      :key="key"
      :class="{ selected: cfg.platform === key }"
      :aria-pressed="cfg.platform === key"
      @click="cfg.platform = key"
    >
      <svg
        v-if="key === 'wechat'"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="#09b666"
      >
        <path
          d="M9.2 2C4.6 2 1 5 1 8.8c0 2.1 1.1 4 3.2 5.3l-.7 2.6 3-1.5 2 .3C7 10.7 11.5 6.8 17 7.2 16.1 4.2 13 2 9.2 2Z"
        />
        <path
          d="M23 14c0-3.2-3.1-5.8-7-5.8S9 10.8 9 14s3.2 5.8 7 5.8l2.5-.4 2.5 1.4-.6-2.3C22 17.5 23 16 23 14Z"
        />
        <g fill="white">
          <circle cx="6.5" cy="7" r="1" />
          <circle cx="12" cy="7" r="1" />
          <circle cx="13.8" cy="13" r=".9" />
          <circle cx="18.4" cy="13" r=".9" />
        </g>
      </svg>
      <b v-else-if="key === 'red'" class="redmark" aria-hidden="true">小红书</b
      >{{ platform.label }}
    </button>
    <button
      class="ico absolute right-4"
      title="大图预览"
      @click="$emit('toggle')"
    >
      <Shrink v-if="expanded" /><Expand v-else />
    </button>
  </div>
</template>
<style scoped>
.platform {
  justify-content: center;
  gap: 22px;
  font-size: 15px;
}
.platform > button:not(.ico) {
  padding: 0 8px;
}
.platform svg {
  width: 22px;
  height: 22px;
}
.platform .ico svg {
  width: 16px;
  height: 16px;
}
.redmark {
  background: #ff3050;
  color: white;
  font-size: 7px;
  letter-spacing: -0.5px;
  line-height: 20px;
  width: 22px;
  border-radius: 6px;
}
</style>
