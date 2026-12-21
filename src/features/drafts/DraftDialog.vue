<script setup lang="ts">
import { modifier } from '@/services/desktop'
import { computed, ref } from 'vue'
import {
  X,
  Trash2,
  History,
  Pencil,
  ArrowLeft,
  Archive,
  Copy,
  Search,
} from 'lucide-vue-next'
import {
  drafts,
  version,
  removeDraft,
  renameDraft,
  storeVersion,
  type DraftEntry,
} from './library'
import type { LoadedDraft } from './format'
import { useDraftStore } from './store'
import { useSettingsStore } from '@/stores/settings'
const props = defineProps<{ restore: (draft: LoadedDraft) => boolean }>()
const state = useDraftStore()
const settings = useSettingsStore()
const box = ref<HTMLDialogElement>()
const entries = ref<DraftEntry[]>([])
const query = ref(''),
  error = ref(''),
  loading = ref(false)
const selected = ref<DraftEntry>()
const renaming = ref(''),
  newName = ref('')
const results = computed(() => {
  const term = query.value.trim().toLowerCase()
  return entries.value.filter((item) =>
    [item.name, item.title, item.text].some((value) =>
      value.toLowerCase().includes(term),
    ),
  )
})
function date(time: number) {
  return new Date(time).toLocaleString('zh-CN', { hour12: false })
}
async function run(action: () => Promise<void>) {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    await action()
  } catch (e) {
    error.value = `操作失败：${String(e).slice(0, 100)}`
  } finally {
    loading.value = false
  }
}
async function refresh() {
  entries.value = await drafts()
}
function open() {
  if (state.saving) return
  renaming.value = ''
  selected.value = undefined
  query.value = ''
  box.value?.showModal()
  void run(refresh)
}
defineExpose({ open })
function load(item: DraftEntry, index = 0) {
  void run(async () => {
    const v = item.versions[index]
    const { decodeDraft } = await import('./format')
    const loaded = await decodeDraft(await version(v.key))
    if (!box.value?.open || !props.restore(loaded)) return
    state.loaded({
      id: item.id,
      name: item.name,
      automatic: v.automatic,
      historical: index > 0,
      time: v.time,
    })
    box.value.close()
  })
}
function startRename(item: DraftEntry) {
  renaming.value = item.id
  newName.value = item.name
}
function rename(item: DraftEntry) {
  const value = newName.value.trim()
  renaming.value = ''
  if (!value || value === item.name) return
  void run(async () => {
    await renameDraft(item.id, value)
    if (state.id === item.id) state.name = value
    await refresh()
  })
}
function duplicate(item: DraftEntry) {
  void run(async () => {
    const file = await version(item.versions[0].key)
    await storeVersion(
      {
        id: crypto.randomUUID(),
        name: item.name + ' 副本',
        title: item.title,
        text: item.text,
      },
      file,
      false,
    )
    query.value = ''
    await refresh()
  })
}
function remove(item: DraftEntry) {
  if (
    !window.confirm(
      `删除「${item.name}」及其所有历史版本？已另存的 .mopai 文件会保留。`,
    )
  )
    return
  void run(async () => {
    await removeDraft(item.id)
    if (state.recovery === item.id) state.remember('')
    await refresh()
  })
}
</script>
<template>
  <dialog @close="entries = []" ref="box" class="draft-box" aria-label="草稿箱">
    <div class="row">
      <button
        v-if="selected"
        class="ico"
        title="返回草稿箱"
        @click="selected = undefined"
      >
        <ArrowLeft />
      </button>
      <h3>{{ selected ? '历史版本' : '草稿箱' }}</h3>
      <button class="ico ml-auto" aria-label="关闭草稿箱" @click="box?.close()">
        <X />
      </button>
    </div>
    <template v-if="!selected">
      <label class="search"
        ><Search :size="16" /><input
          v-model="query"
          type="search"
          aria-label="搜索草稿"
          placeholder="搜索名称、标题或正文"
      /></label>
      <div v-if="!results.length" class="empty">
        <Archive :size="28" />
        <strong>{{
          loading ? '读取中…' : query ? '没有匹配的草稿' : '还没有草稿'
        }}</strong>
        <p>
          {{
            query
              ? '试试其他关键词'
              : `编辑文章后按 ${modifier}+S 保存，或开启自动保存。`
          }}
        </p>
      </div>
      <div v-else class="list">
        <div class="item" v-for="item in results" :key="item.id">
          <form
            v-if="renaming === item.id"
            class="flex gap-2 grow"
            @submit.prevent="rename(item)"
          >
            <input
              class="field grow"
              aria-label="草稿名称"
              maxlength="100"
              v-model="newName"
            />
            <button class="link" :disabled="!newName.trim()">确定</button>
            <button type="button" @click="renaming = ''">取消</button>
          </form>
          <template v-else>
            <button class="entry" :disabled="loading" @click="load(item)">
              <strong
                >{{ item.name
                }}{{
                  state.recovery === item.id && !state.id ? ' · 可恢复' : ''
                }}</strong
              >
              <span>{{ item.text.slice(0, 90) || '图片原稿' }}</span>
              <small
                >{{ date(item.updated) }} ·
                {{ item.versions[0].automatic ? '自动保存' : '手动保存'
                }}{{ state.id === item.id ? ' · 当前草稿' : '' }}</small
              >
            </button>
            <button class="ico" title="历史版本" @click="selected = item">
              <History />
            </button>
            <button class="ico" title="重命名" @click="startRename(item)">
              <Pencil />
            </button>
            <button class="ico" title="复制草稿" @click="duplicate(item)">
              <Copy />
            </button>
            <button
              class="ico"
              :title="item.id === state.id ? '请先关闭当前草稿' : '删除草稿'"
              :disabled="item.id === state.id || loading"
              @click="remove(item)"
            >
              <Trash2 />
            </button>
          </template>
        </div>
      </div>
      <div class="row bottom">
        <span>本机 {{ entries.length }} 篇</span
        ><label
          >自动保存到草稿箱<input
            type="checkbox"
            v-model="settings.cfg.autoSave"
        /></label>
      </div>
    </template>
    <template v-else>
      <strong class="name">{{ selected.name }}</strong>
      <div class="list">
        <div v-for="(v, i) in selected.versions" :key="v.key" class="item row">
          <span
            >{{ date(v.time) }} · {{ v.automatic ? '自动' : '手动'
            }}{{ i === 0 ? ' · 最新' : '' }}</span
          >
          <button class="link" :disabled="loading" @click="load(selected, i)">
            {{ i === 0 ? '打开' : '恢复此版本' }}
          </button>
        </div>
      </div>
      <p class="bottom">保留最近 10 个版本。恢复后可另存为新草稿。</p>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
  </dialog>
</template>
<style scoped>
.draft-box {
  width: 620px;
  max-height: 85vh;
  font-size: 13px;
}
h3 {
  margin: 0;
}
.search,
.item,
.bottom label {
  display: flex;
  align-items: center;
  gap: 8px;
}
.search {
  margin: 12px 0;
  padding: 10px 12px;
  background: var(--bg);
  border-radius: 7px;
}
.search:focus-within {
  outline: 2px solid var(--accent);
}
.search input {
  flex: 1;
  min-width: 0;
}
.list {
  max-height: 48vh;
  overflow: auto;
}
.item {
  border-bottom: 1px solid var(--line);
  padding: 10px 2px;
  gap: 2px;
}
.entry {
  min-width: 0;
  flex: 1;
  text-align: left;
  padding: 3px 8px;
}
.entry:hover strong {
  color: var(--accent);
}
.entry > *,
.name {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.entry strong {
  font-size: 15px;
}
.entry span {
  margin: 4px 0;
}
.entry small,
.bottom {
  font-size: 12px;
  color: var(--text);
}
.empty {
  display: grid;
  justify-items: center;
  padding: 50px 0;
  gap: 10px;
}
.empty svg {
  color: var(--accent);
}
.bottom {
  margin-top: 12px;
}
[role='alert'] {
  color: #cd5141;
  overflow-wrap: anywhere;
}
</style>
