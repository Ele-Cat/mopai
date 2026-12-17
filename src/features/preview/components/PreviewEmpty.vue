<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
defineEmits<{ example: [] }>()
</script>

<template>
  <div class="sheet blank">
    <svg
      width="156"
      height="132"
      viewBox="0 0 156 132"
      fill="none"
      aria-hidden="true"
    >
      <ellipse
        cx="78"
        cy="114"
        rx="56"
        ry="7"
        fill="currentColor"
        opacity=".08"
      />
      <rect
        x="30"
        y="28"
        width="73"
        height="85"
        rx="8"
        transform="rotate(-10 30 28)"
        fill="currentColor"
        opacity=".14"
      />
      <rect
        x="48"
        y="15"
        width="74"
        height="94"
        rx="8"
        fill="var(--panel)"
        stroke="currentColor"
        stroke-width="2"
      />
      <path
        d="M62 35H89M62 50H107M62 61H98M62 72H83"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="4"
        opacity=".5"
      />
      <path
        d="M88 94L92 79 130 41Q136 36 141 41Q146 47 141 52L103 90Z"
        stroke="currentColor"
        stroke-width="2"
        fill="var(--panel)"
      />
      <path
        d="M129 43L140 54M93 79L103 89M22 49H34M28 43V55M130 17H140M135 12V22"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
      />
    </svg>
    <h3>实时排版预览</h3>
    <p>在左侧输入内容，即可查看排版效果</p>
    <button class="link" @click="$emit('example')">
      试用示例文章 <ChevronRight />
    </button>
  </div>
</template>
<style scoped>
.blank {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  text-align: center;
  background: var(--panel);
  color: var(--soft);
  font-size: 13px;
  min-height: max(100%, 295px);
  padding-bottom: 6%;
}
.blank svg {
  color: var(--accent);
}
.blank .link {
  margin-top: 18px;
}
</style>
