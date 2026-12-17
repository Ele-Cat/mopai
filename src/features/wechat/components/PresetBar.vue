<script setup lang="ts">
import { ref, computed } from 'vue'
import { BookmarkPlus, X } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { components, profile, theme } from '@/config/styles'
import { useToast } from '@/composables/useToast'
const labels = { themes: '主题', componentPresets: '组件', profiles: '文案' }
const props = defineProps<{ kind: keyof typeof labels }>()
const store = useSettingsStore(),
  doc = useDocumentStore(),
  notice = useToast()
const list = computed(() => store.cfg[props.kind])
const label = computed(() => labels[props.kind] + '预设')
const editing = ref(false),
  input = ref('')
function save() {
  const name = input.value.trim()
  if (!name) return
  if (list.value.length >= 60) return notice(`${label.value}已达 60 套`)
  if (list.value.some((e) => e.name === name))
    return notice('该名称已存在，请换一个名称')
  const { cfg } = store
  switch (props.kind) {
    case 'themes':
      cfg.themes.push({ name, value: theme.parse(cfg.wechat) })
      break
    case 'componentPresets':
      cfg.componentPresets.push({
        name,
        value: components.parse({
          ...cfg.wechat,
          codeStyle:
            cfg.wechat.codeStyle ?? (cfg.wechat.darkCode ? '深色' : '浅色'),
        }),
      })
      break
    case 'profiles':
      cfg.profiles.push({
        name,
        value: profile.parse({
          ...doc.copy,
          signature: doc.copy.signature || cfg.wechat.signature,
        }),
      })
      break
  }
  editing.value = false
  input.value = ''
  notice(`已保存${label.value}`)
}
function apply(index: number) {
  const value = list.value[index].value
  if (props.kind === 'profiles') {
    doc.copy = profile.parse(value)
    store.cfg.wechat.signature = ''
  } else Object.assign(store.cfg.wechat, value)
  notice(`已应用${label.value}`)
}
function remove(index: number) {
  if (window.confirm(`删除${label.value}「${list.value[index].name}」？`))
    list.value.splice(index, 1)
}
</script>
<template>
  <div class="row">
    <strong>{{ label }}</strong><button
      class="link"
      :aria-expanded="editing"
      :title="`保存${label}`"
      @click="editing = !editing"
    >
      <BookmarkPlus />保存当前{{ labels[kind] }}
    </button>
  </div>
  <form v-if="editing" class="row" @submit.prevent="save">
    <input
      class="field"
      :placeholder="`${label}名称`"
      v-model="input"
      maxlength="24"
    /><button class="primary" :disabled="!input.trim()">保存</button>
  </form>
  <div class="saved" v-if="list.length">
    <div v-for="(item, i) in list" :key="item.name">
      <button :title="`应用${label}：${item.name}`" @click="apply(i)">
        {{ item.name }}</button><button
        class="ico"
        :title="`删除${label}：${item.name}`"
        @click="remove(i)"
      >
        <X />
      </button>
    </div>
  </div>
  <p class="hint">
    {{
      kind === 'themes'
        ? '只保存配色、字体、间距和背景。'
        : kind === 'componentPresets'
          ? '只保存组件组合，保留现有主题与文案。'
          : '保存封面文字与署名，标题和头图随文章保存。'
    }}
  </p>
</template>
<style scoped>
.link,
.hint {
  font-size: 12px;
}
.hint {
  margin: 4px 0 8px;
  line-height: 1.7;
}
form {
  gap: 8px;
}
form input {
  flex: 1;
  min-width: 0;
}
form .primary {
  padding: 6px 12px;
  min-height: 32px;
  font-size: 13px;
}
.saved,
.saved > div {
  display: flex;
  align-items: center;
}
.saved {
  gap: 6px;
  flex-wrap: wrap;
  margin: 6px 0;
}
.saved > div {
  max-width: 100%;
  border-radius: 6px;
  background: var(--bg);
}
.saved button:first-child {
  padding-left: 9px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.saved button:hover {
  color: var(--accent);
}
.saved .ico {
  width: 27px;
  height: 29px;
}
</style>
