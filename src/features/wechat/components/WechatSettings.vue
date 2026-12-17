<script setup lang="ts">
import { computed } from 'vue'
import { recipes } from '../presets'
import { components } from '@/config/styles'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
const store = useSettingsStore(),
  doc = useDocumentStore()
const s = computed(() => store.cfg.wechat)
defineProps<{ detail: boolean }>()
</script>
<template>
  <label v-if="!detail" class="row"
    >文章类型<select v-model="s.recipe">
      <option v-for="(_, key) in recipes" :key="key">{{ key }}</option>
    </select></label
  >
  <template v-else>
    <label class="row"
      >首行缩进<input type="checkbox" v-model="s.indent"
    /></label>
    <label class="row"
      >两端对齐<input type="checkbox" v-model="s.justify"
    /></label>
    <hr />
    <strong>章节与图片</strong>
    <label class="row"
      >自动章节编号<input type="checkbox" v-model="s.number"
    /></label>
    <label class="row">文章导读<input type="checkbox" v-model="s.toc" /></label>
    <label class="row gap-3"
      >图片间距<input
        type="range"
        min="0"
        max="48"
        v-model.number="s.imageGap"
        :style="{ '--pct': (s.imageGap / 48) * 100 + '%' }"
      /><span>{{ s.imageGap }}px</span></label
    >
    <hr />
    <strong>正文强调</strong>
    <label class="row"
      >加粗强调<select v-model="s.emphasis">
        <option
          v-for="v in components.shape.emphasis.unwrap().options"
          :key="v"
        >
          {{ v }}
        </option>
      </select></label
    >
    <label class="row"
      >关键词样式<select v-model="s.keywordStyle">
        <option
          v-for="v in components.shape.keywordStyle.unwrap().options"
          :key="v"
        >
          {{ v }}
        </option>
      </select></label
    >
    <label class="keywords"
      >本篇关键词<input
        class="field w-full mt-2"
        maxlength="240"
        v-model="doc.keywords"
        placeholder="用逗号分隔，如：阅读，写作"
    /></label>
    <p>匹配正文、列表和引用中的文字，跳过标题和代码。</p>
  </template>
</template>
<style scoped>
.keywords {
  display: block;
  margin: 8px 0;
}
p {
  font-size: 12px;
  line-height: 1.7;
}
</style>
