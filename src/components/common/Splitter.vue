<script setup lang="ts">
defineProps<{ label: string; value: number }>()
defineEmits<{
  reset: []
  adjust: [delta: number]
  start: [event: PointerEvent]
}>()
</script>

<template>
  <div
    class="split"
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    :aria-label="label"
    :aria-valuenow="value"
    aria-valuemin="0"
    aria-valuemax="100"
    title="拖动调整宽度，双击恢复默认布局"
    @dblclick="$emit('reset')"
    @keydown.enter.prevent="$emit('reset')"
    @keydown.left.prevent="$emit('adjust', -12)"
    @keydown.right.prevent="$emit('adjust', 12)"
    @pointerdown="$emit('start', $event)"
  />
</template>
<style scoped>
.split {
  width: 1px;
  flex: none;
  background: var(--line);
  position: relative;
  z-index: 2;
  touch-action: none;
  cursor: col-resize;
}
.split:before {
  content: '';
  position: absolute;
  inset: 0 -3px;
}
.split:focus-visible,
.split:hover {
  background: var(--accent);
}
</style>
