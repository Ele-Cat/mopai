<script setup lang="ts">
import { ref } from 'vue'
import { X } from 'lucide-vue-next'
defineProps<{ title: string }>()
const dialog = ref<HTMLDialogElement>()
defineExpose({ showModal: () => dialog.value?.showModal() })
</script>

<template>
  <dialog ref="dialog" :aria-label="title">
    <div class="row">
      <h3>{{ title }}</h3>
      <button class="ico" aria-label="关闭" @click="dialog?.close()">
        <X />
      </button>
    </div>
    <slot />
  </dialog>
</template>
