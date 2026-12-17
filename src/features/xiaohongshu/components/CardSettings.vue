<script setup lang="ts">
import { ImagePlus } from 'lucide-vue-next'
import { sizes } from '../presets'
import { asData } from '@/utils/image'
import { useToast } from '@/composables/useToast'
import { useDocumentStore } from '@/stores/document'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
const { cfg } = storeToRefs(useSettingsStore())
defineProps<{ detail: boolean }>()
const notice = useToast()
const { bg } = storeToRefs(useDocumentStore())
async function background(e: Event) {
  const input = e.target as HTMLInputElement
  try {
    if (input.files?.[0]) bg.value = await asData(input.files[0])
  } catch (err) {
    notice(String(err))
  }
  input.value = ''
}
</script>

<template>
  <template v-if="!detail">
    <strong>图卡比例</strong>
    <div class="seg mt-3 mb-3">
      <button
        v-for="(_, ratio) in sizes"
        :key="ratio"
        class="flex-1"
        :class="{ on: cfg.red.ratio === ratio }"
        @click="cfg.red.ratio = ratio"
      >
        {{ ratio }}
      </button>
    </div>
    <label class="row"
      >生成封面<input type="checkbox" v-model="cfg.red.cover"
    /></label>
    <label class="row"
      >显示页码<input type="checkbox" v-model="cfg.red.page"
    /></label>
    <p class="muted mb-3">插入分隔线可强制分页</p>
  </template>
  <template v-else>
    <label class="row"
      >渐变背景<input type="checkbox" v-model="cfg.red.gradient"
    /></label>
    <div class="row">
      <label class="link"
        ><ImagePlus /> {{ bg ? '更换' : '选择' }}背景图片<input
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp"
          @change="background" /></label
      ><button v-if="bg" @click="bg = ''">移除</button>
    </div>
    <p class="muted">背景图片随草稿保存</p>
    <hr />
    <strong>个人水印</strong
    ><input
      class="field w-full mt-3"
      v-model="cfg.red.watermark"
      maxlength="36"
      placeholder="@你的昵称"
    />
  </template>
</template>
