<script setup lang="ts">
defineProps<{ toast: string; busy: string }>()
</script>

<template>
  <div v-if="toast" role="status" class="toast">{{ toast }}</div>
  <div v-if="busy" class="busy">{{ busy }}</div>
</template>
<style scoped>
.toast,
.busy {
  position: fixed;
  z-index: 10;
  pointer-events: none;
}
.toast {
  left: 50%;
  bottom: 64px;
  transform: translateX(-50%);
  background: #1e302e;
  color: white;
  border-radius: 8px;
  max-width: 80%;
  padding: 11px 20px;
  box-shadow: var(--shadow);
}
.busy {
  inset: 0;
  background: #182d3177;
  display: grid;
  place-items: center;
  color: white;
  pointer-events: auto;
}
</style>
