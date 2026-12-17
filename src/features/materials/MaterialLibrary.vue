<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import {
  X,
  Plus,
  FolderOpen,
  ImagePlus,
  Star,
  Clock3,
  Images,
  Search,
  Trash2,
  Pencil,
  Folder,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-vue-next'
import { desktop } from '@/services/desktop'
import { asData } from '@/utils/image'
import { useToast } from '@/composables/useToast'
import {
  addFile,
  directory,
  discard,
  original,
  readCatalog,
  saveCatalog,
  type Catalog,
  type Material,
} from './storage'
import MaterialThumb from './MaterialThumb.vue'
import type { ImageOptions } from '@/utils/picture'

const emit = defineEmits<{
  insert: [data: string, name: string, inline: boolean, layout: ImageOptions]
}>()
const notice = useToast()
const box = ref<HTMLDialogElement>(),
  files = ref<HTMLInputElement>(),
  folder = ref<HTMLInputElement>()
const catalog = shallowRef<Catalog>({ categories: [], items: [] })
const busy = ref(false),
  ready = ref(false),
  message = ref(''),
  path = ref('')
const filter = ref(''),
  category = ref(''),
  term = ref(''),
  page = ref(0)
const editing = ref<'add' | 'rename'>(),
  label = ref('')
const managing = ref(false),
  selected = ref<string[]>([]),
  destination = ref('')
const mode = ref('inline'),
  custom = ref(60)
const views = [
  ['', '全部', Images],
  ['favorite', '收藏', Star],
  ['recent', '最近使用', Clock3],
] as const
const results = computed(() => {
  const query = term.value.trim().toLowerCase()
  const items = catalog.value.items.filter(
    (m) =>
      (!category.value || category.value === m.category) &&
      (!filter.value ||
        (filter.value === 'favorite' ? m.favorite : m.used > 0)) &&
      m.name.toLowerCase().includes(query),
  )
  return filter.value === 'recent'
    ? items.sort((a, b) => b.used - a.used)
    : items
})
const perPage = 24
const visible = computed(() =>
  results.value.slice(page.value * perPage, (page.value + 1) * perPage),
)
watch([term, category, filter], () => {
  page.value = 0
  selected.value = []
})
watch(results, (items) => {
  if (page.value * perPage >= items.length)
    page.value = Math.max(0, Math.ceil(items.length / perPage) - 1)
})
function view(f = '', group = '') {
  filter.value = f
  category.value = group
  selected.value = []
  editing.value = undefined
  term.value = ''
  page.value = 0
}
function toggleManage() {
  managing.value = !managing.value
  selected.value = []
  destination.value = ''
}
async function run(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    await action()
  } catch (e) {
    const msg = `操作失败：${String(e).slice(0, 110)}`
    if (box.value?.open) message.value = msg
    else notice(msg)
  } finally {
    busy.value = false
  }
}
function load(choose = false) {
  void run(async () => {
    ready.value = false
    view()
    managing.value = false
    path.value = await directory(choose)
    catalog.value = await readCatalog()
    ready.value = true
  })
}
function open() {
  if (busy.value) return notice('正在保存素材，请稍候')
  box.value?.showModal()
  load()
}
function collect(data: string, name: string) {
  void run(async () => {
    const library = await readCatalog()
    const binary = atob(data.slice(data.indexOf(',') + 1))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    await addFile(
      library,
      new File([bytes], name, { type: data.slice(5, data.indexOf(';')) }),
      library.categories[0] || '',
      true,
    )
    await saveCatalog(library)
    notice('已加入素材库收藏')
  })
}
defineExpose({ open, collect })
async function update(edit: (next: Catalog) => void) {
  const next = structuredClone(catalog.value)
  edit(next)
  await saveCatalog(next)
  catalog.value = next
}
function editCategory(action: 'add' | 'rename') {
  editing.value = action
  label.value = action === 'add' ? '' : category.value
}
function changeCategory() {
  const name = label.value.trim(),
    old = category.value
  if (!name || catalog.value.categories.includes(name)) {
    message.value = '请填写不重复的分类名称'
    return
  }
  void run(async () => {
    await update((next) => {
      if (editing.value === 'add') next.categories.push(name)
      else {
        next.categories[next.categories.indexOf(old)] = name
        for (const item of next.items)
          if (item.category === old) item.category = name
      }
    })
    view('', name)
  })
}
function removeCategory() {
  if (!window.confirm('删除这个分类？其中的素材会保留在「全部」。')) return
  void run(async () => {
    await update((next) => {
      next.categories = next.categories.filter((c) => c !== category.value)
      for (const item of next.items)
        if (item.category === category.value) item.category = ''
    })
    view()
  })
}
function importFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const list = Array.from(input.files ?? [])
  input.value = ''
  if (!list.length) return
  void run(async () => {
    const next = structuredClone(catalog.value)
    let count = 0,
      failed = 0
    for (const [i, file] of list.entries()) {
      message.value = `正在导入 ${i + 1} / ${list.length}`
      try {
        if (
          await addFile(next, file, category.value || next.categories[0] || '')
        )
          count++
      } catch {
        failed++
      }
    }
    await saveCatalog(next)
    catalog.value = next
    view('', category.value)
    message.value = `导入 ${count} 张，重复 ${list.length - count - failed} 张，跳过 ${failed} 张`
  })
}
function favorite(item: Material) {
  void run(() =>
    update((next) => {
      next.items.find((m) => m.id === item.id)!.favorite = !item.favorite
    }),
  )
}
function pick(item: Material) {
  if (managing.value) {
    selected.value = selected.value.includes(item.id)
      ? selected.value.filter((id) => id !== item.id)
      : [...selected.value, item.id]
    return
  }
  void run(async () => {
    const data = await asData(await original(item))
    await update((next) => {
      next.items.find((m) => m.id === item.id)!.used = Date.now()
    })
    if (!box.value?.open) return
    box.value.close()
    const inline = mode.value === 'inline'
    const width = inline
      ? '24px'
      : mode.value === 'auto'
        ? null
        : (mode.value === 'custom'
            ? Math.round(
                Math.min(100, Math.max(10, Number(custom.value) || 50)),
              )
            : mode.value) + '%'
    emit('insert', data, item.name, inline, { width })
  })
}
function manage(remove: boolean) {
  const ids = new Set(selected.value)
  if (
    remove &&
    !window.confirm(
      `从素材库删除所选的 ${ids.size} 张图片？已插入的图片和原文件会保留。`,
    )
  )
    return
  void run(async () => {
    await update((next) => {
      if (remove) next.items = next.items.filter((m) => !ids.has(m.id))
      else
        for (const item of next.items)
          if (ids.has(item.id)) item.category = destination.value
    })
    selected.value = []
    if (remove) for (const id of ids) await discard(id)
  })
}
</script>
<template>
  <dialog
    ref="box"
    class="library"
    aria-label="图片与表情素材库"
    @cancel="busy && $event.preventDefault()"
    @close="catalog = { items: [], categories: [] }"
  >
    <div class="row heading">
      <h3>图片与表情</h3>
      <button
        class="ico"
        :disabled="busy"
        aria-label="关闭素材库"
        @click="box?.close()"
      >
        <X />
      </button>
    </div>
    <fieldset :disabled="busy || !ready">
      <nav>
        <button
          v-for="[key, title, icon] in views"
          :key="key"
          :class="{ current: !category && filter === key }"
          @click="view(key)"
        >
          <component :is="icon" />{{ title }}
        </button>
        <div class="row">
          <span>我的分类</span
          ><button class="ico" title="新建分类" @click="editCategory('add')">
            <Plus />
          </button>
        </div>
        <button
          v-for="c in catalog.categories"
          :key="c"
          :class="{ current: category === c }"
          :title="c"
          @click="view('', c)"
        >
          <Folder /><span>{{ c }}</span>
        </button>
        <div v-if="category && !editing" class="category-actions">
          <button
            title="重命名分类"
            class="ico"
            @click="editCategory('rename')"
          >
            <Pencil /></button
          ><button title="删除分类" class="ico" @click="removeCategory">
            <Trash2 />
          </button>
        </div>
        <form v-if="editing" @submit.prevent="changeCategory">
          <input
            class="field"
            placeholder="分类名称"
            v-model="label"
            maxlength="20"
          /><button class="link">确定</button
          ><button type="button" @click="editing = undefined">取消</button>
        </form>
      </nav>
      <div class="content">
        <div class="controls">
          <label class="find"
            ><Search :size="16" /><input
              type="search"
              v-model="term"
              placeholder="搜索素材名称"
          /></label>
          <button @click="toggleManage">
            {{ managing ? '完成' : '批量管理' }}
          </button>
          <button @click="folder?.click()"><FolderOpen />导入文件夹</button>
          <button class="primary" @click="files?.click()">
            <ImagePlus />导入图片
          </button>
          <input
            type="file"
            ref="files"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            @change="importFiles"
          />
          <input
            type="file"
            ref="folder"
            multiple
            webkitdirectory
            hidden
            @change="importFiles"
          />
        </div>
        <div v-if="results.length" class="gallery">
          <div
            class="tile"
            v-for="item in visible"
            :key="item.id"
            :class="{ chosenItem: selected.includes(item.id) }"
          >
            <button
              class="thumb"
              :aria-pressed="managing ? selected.includes(item.id) : undefined"
              :title="`${item.name} · ${item.width} × ${item.height} · ${Math.ceil(item.size / 1024)} KB`"
              @click="pick(item)"
            >
              <MaterialThumb :item="item" /><span>{{ item.name }}</span>
            </button>
            <button
              v-if="!managing"
              class="star"
              :title="item.favorite ? '取消收藏' : '收藏'"
              :aria-pressed="item.favorite"
              @click="favorite(item)"
            >
              <Star :fill="item.favorite ? 'currentColor' : 'none'" />
            </button>
            <Check
              class="tick"
              v-else-if="selected.includes(item.id)"
              :size="20"
            />
          </div>
        </div>
        <div v-else class="empty">
          <Images :size="36" /><strong>{{
            !ready
              ? busy
                ? '正在打开素材库…'
                : '素材库未能打开'
              : term
                ? '未找到匹配的素材'
                : filter === 'recent'
                  ? '还没有使用记录'
                  : filter === 'favorite'
                    ? '还没有收藏'
                    : '这里还没有图片'
          }}</strong>
          <span>{{
            filter === 'favorite'
              ? '点击素材右上角的星标即可收藏'
              : filter === 'recent'
                ? '插入过的素材会出现在这里'
                : '支持 PNG、JPG、WebP 和 GIF，可整文件夹导入'
          }}</span>
        </div>
        <div class="row bottom">
          <div class="controls" v-if="managing">
            <button @click="selected = visible.map((m) => m.id)">
              全选本页</button
            ><span>已选 {{ selected.length }}</span
            ><select aria-label="目标分类" v-model="destination">
              <option value="">选择分类</option>
              <option v-for="c in catalog.categories" :key="c">
                {{ c }}
              </option></select
            ><button
              class="link"
              :disabled="!destination || !selected.length"
              @click="manage(false)"
            >
              移动</button
            ><button
              class="remove"
              :disabled="!selected.length"
              @click="manage(true)"
            >
              删除
            </button>
          </div>
          <div v-else class="controls">
            <label
              >插入方式
              <select v-model="mode" aria-label="插入方式">
                <option value="inline">行内表情 · 24 px</option>
                <option value="20">小图 · 20%</option>
                <option value="50">中图 · 50%</option>
                <option value="80">大图 · 80%</option>
                <option value="auto">原图</option>
                <option value="custom">自定义宽度</option>
              </select></label
            ><label v-if="mode === 'custom'"
              ><input
                v-model.number="custom"
                aria-label="自定义宽度"
                class="field"
                type="number"
                min="10"
                max="100"
              />
              %</label
            ><span v-else>点击图片插入</span>
          </div>
          <div class="pager">
            <button
              class="ico"
              v-if="results.length > perPage"
              :disabled="!page"
              title="上一页"
              @click="page--"
            >
              <ChevronLeft /></button
            >{{
              results.length > perPage
                ? `${page + 1} / ${Math.ceil(results.length / perPage)}`
                : `${results.length} 张`
            }}<button
              class="ico"
              v-if="results.length > perPage"
              :disabled="(page + 1) * perPage >= results.length"
              title="下一页"
              @click="page++"
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </fieldset>
    <div class="location">
      <span role="status" :title="message || path">{{
        message || path
      }}</span><button
        v-if="desktop"
        class="link"
        :disabled="busy"
        title="选择素材库位置，原库保留在原目录"
        @click="load(true)"
      >
        切换素材库位置
      </button>
    </div>
  </dialog>
</template>
<style scoped src="./library.css"></style>
