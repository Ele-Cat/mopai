<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, Check } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
import { groups, choice, thumbnail, type Part } from '../gallery'
import PresetBar from './PresetBar.vue'
const store = useSettingsStore()
const s = computed(() => store.cfg.wechat)
const expanded = ref<Part | null>('intro')
function select(key: Part, value: string) {
  Object.assign(s.value, { [key]: value })
  if (key === 'contents') s.value.toc = true
  if (key === 'codeStyle') s.value.darkCode = value !== '浅色'
  if (key === 'heading' && value === '编号') s.value.number = true
}
</script>
<template>
  <PresetBar kind="componentPresets" />
  <div class="group" v-for="[key, label, choices] in groups" :key="key">
    <button
      class="group-label"
      :aria-expanded="expanded === key"
      @click="expanded = expanded === key ? null : key"
    >
      <strong>{{ label }}</strong><span>{{
        key === 'contents' && !s.toc ? '关闭' : choice(s, key)
      }}</span
      ><ChevronDown />
    </button>
    <div v-if="expanded === key" class="choices">
      <label v-if="key === 'contents'" class="row"
        >根据章节生成导读<input type="checkbox" v-model="s.toc"
      /></label>
      <label v-if="key === 'heading'" class="row"
        >自动章节编号<input type="checkbox" v-model="s.number"
      /></label>
      <div class="tiles">
        <button
          v-for="option in choices"
          :key="option"
          :aria-label="`${label}：${option}`"
          :aria-pressed="
            choice(s, key) === option && (key !== 'contents' || s.toc)
          "
          @click="select(key, option)"
        >
          <div
            class="sample"
            :style="{ background: s.paper, color: s.ink }"
            aria-hidden="true"
          >
            <div class="mini" v-html="thumbnail(key, option, s)" />
          </div>
          {{ option
          }}<Check
            v-if="choice(s, key) === option && (key !== 'contents' || s.toc)"
          />
        </button>
      </div>
      <p v-if="key === 'intro' || key === 'ending'">
        在「文案」中填写{{
          key === 'intro' ? '标题、标签和头图' : '作者、简介和互动文案'
        }}。
      </p>
      <p v-else-if="key === 'contents'">
        选中样式即可开启导读，需原稿中包含标题。
      </p>
      <p v-else-if="key === 'keywordStyle'">
        在「细节设置」中填写需要强调的关键词。
      </p>
      <p v-else-if="key === 'picture'">
        图注取自图片描述，单张图片设置的圆角优先。
      </p>
    </div>
  </div>
</template>
<style scoped>
.group {
  border-top: 1px solid var(--line);
}
.group-label {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 6px;
  min-height: 44px;
}
.group-label span {
  margin-left: auto;
  color: var(--text);
  font-size: 12px;
}
.group-label:hover span,
.group-label[aria-expanded='true'] strong {
  color: var(--accent);
}
.group-label[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.group-label svg {
  width: 15px;
}
.choices {
  padding-bottom: 14px;
}
.choices .row {
  min-height: 32px;
  margin-bottom: 6px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.tiles button {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 7px;
  padding: 3px 3px 6px;
  font-size: 12px;
  overflow: hidden;
}
.tiles button[aria-pressed='true'],
.tiles button:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.tiles button[aria-pressed='true'] {
  background: var(--selected);
  font-weight: 600;
}
.tiles button svg {
  position: absolute;
  right: 4px;
  bottom: 7px;
  width: 14px;
  height: 14px;
}
.sample {
  height: 76px;
  display: grid;
  align-items: center;
  border-radius: 4px;
  padding: 0 6px;
  margin-bottom: 5px;
  overflow: hidden;
  white-space: normal;
  text-align: left;
  font-weight: 400;
}
.mini {
  font-size: 19px;
  line-height: 1.55;
  zoom: 0.5;
}
.mini :deep(> section) {
  margin-block: 0 !important;
}
.choices p {
  margin-top: 9px;
  font-size: 12px;
  line-height: 1.7;
}
</style>
