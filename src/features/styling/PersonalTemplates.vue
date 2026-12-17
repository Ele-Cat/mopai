<script setup lang="ts">
import { ref } from 'vue'
import { BookmarkPlus, X } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'
import { useTemplates } from './useTemplates'
const { cfg, red, mine, apply } = useTemplates()
const notice = useToast()
const name = ref('')
const naming = ref(false)
function saveStyle() {
  if (!name.value.trim()) return
  if (mine.value.length >= 60) return notice('个人模板已达 60 套')
  if (red.value)
    cfg.value.myCards.push({
      name: name.value.trim(),
      style: { ...cfg.value.red },
    })
  else
    cfg.value.myArticles.push({
      name: name.value.trim(),
      style: { ...cfg.value.wechat },
    })
  naming.value = false
  name.value = ''
  notice('已保存个人模板')
}
</script>

<template>
  <div class="row">
    <strong>风格模板</strong
    ><button class="subtle" @click="naming = !naming">
      <BookmarkPlus /> 保存为模板
    </button>
  </div>
  <form v-if="naming" class="row gap-2" @submit.prevent="saveStyle">
    <input
      v-model="name"
      maxlength="24"
      placeholder="个人模板名称"
      class="field min-w-0 flex-1"
    /><button class="primary">保存</button>
  </form>
  <div v-if="mine.length" class="flex gap-2 flex-wrap my-2">
    <div
      v-for="(item, i) in mine"
      :key="i"
      class="flex rounded-md border border-[var(--line)]"
    >
      <button class="px-2" @click="apply(item.style)">
        {{ item.name }}</button><button
        class="ico"
        title="删除模板"
        @click="mine.splice(i, 1)"
      >
        <X />
      </button>
    </div>
  </div>
</template>
