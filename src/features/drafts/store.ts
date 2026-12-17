import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import type { Draft } from './format'
import { storeVersion } from './library'
import { writeDraft } from './file'

export const useDraftStore = defineStore('draft', () => {
  const settings = useSettingsStore(),
    article = useDocumentStore()
  const id = ref(''),
    path = ref(''),
    name = ref(''),
    saving = ref(false),
    error = ref('')
  const lastSaved = ref<number>()
  const revision = ref(0),
    saved = ref(0),
    automatic = ref(false)
  const dirty = computed(
    () =>
      revision.value !== saved.value &&
      (!!id.value ||
        article.hasDraft ||
        (!!article.source && settings.cfg.mode === 'md')),
  )
  function recoveryId() {
    try {
      return localStorage.getItem('mopai.recovery') ?? ''
    } catch {
      return ''
    }
  }
  const recovery = ref(recoveryId())
  function remember(key: string) {
    recovery.value = key
    try {
      if (key) localStorage.setItem('mopai.recovery', key)
      else localStorage.removeItem('mopai.recovery')
    } catch {
      /* Recovery is still available directly from the library. */
    }
  }
  const status = computed(() => {
    if (saving.value) return '保存中…'
    if (error.value)
      return error.value.startsWith('已写入') ? '文件已保存' : '保存失败'
    if (dirty.value) return '未保存'
    if (!id.value) return '新原稿'
    return automatic.value ? '已存至草稿箱' : '已保存'
  })
  watch(
    [
      () => article.title,
      () => article.doc,
      () => article.source,
      () => article.bg,
      () => article.coverImage,
      () => article.keywords,
      () => ({ ...article.copy }),
      () => settings.cfg.mode,
      () => settings.cfg.platform,
      () => ({ ...settings.cfg.wechat }),
      () => ({ ...settings.cfg.red }),
    ],
    () => {
      error.value = ''
      revision.value++
    },
    { flush: 'sync' },
  )
  function reset() {
    if (id.value && recovery.value === id.value) remember('')
    id.value = path.value = name.value = error.value = ''
    lastSaved.value = undefined
    automatic.value = false
    saved.value = revision.value
  }
  function allowReplace() {
    return (
      !saving.value &&
      (!dirty.value ||
        !settings.cfg.confirm ||
        window.confirm('当前原稿有未保存的修改，确定放弃吗？'))
    )
  }
  function loaded(info: {
    id: string
    name: string
    path?: string
    automatic?: boolean
    historical?: boolean
    time?: number
  }) {
    reset()
    if (recovery.value === info.id) remember('')
    lastSaved.value = info.time
    id.value = info.id
    path.value = info.path ?? ''
    name.value = info.name
    automatic.value = !!info.automatic
    if (info.historical) revision.value++
  }
  async function save(as = false, auto = false) {
    if (saving.value || !article.hasDraft || (auto && !dirty.value))
      return false
    saving.value = true
    error.value = ''
    let fileWritten = false
    try {
      const snapshot = revision.value
      const { mode, platform, wechat, red } = settings.cfg
      const data: Draft = {
        version: 1,
        title: article.title,
        copy: { ...article.copy },
        keywords: article.keywords,
        doc: article.doc,
        mode,
        platform,
        wechat: { ...wechat },
        red: { ...red },
        source: mode === 'md' ? article.source : undefined,
      }
      const assets = article.images,
        bg = article.bg,
        coverImage = article.coverImage
      const entry = {
        id: as || !id.value ? crypto.randomUUID() : id.value,
        name: (!as && name.value) || data.title.trim() || '未命名草稿',
        title: data.title,
        text: article.caption,
      }
      const { encodeDraft } = await import('./format')
      const file = encodeDraft(data, assets, bg, coverImage)
      let destination = path.value
      if (!auto) {
        const result = await writeDraft(file, entry.name, as ? '' : path.value)
        if (result === null) return false
        destination = result
        fileWritten = true
      }
      try {
        await storeVersion(entry, file, auto)
      } catch (e) {
        if (!fileWritten) throw e
        error.value = '已写入文件，但草稿箱更新失败，请检查可用空间'
      }
      id.value = entry.id
      name.value = entry.name
      path.value = destination
      if (auto) remember(entry.id)
      else remember('')
      lastSaved.value = Date.now()
      saved.value = snapshot
      automatic.value = auto
      return true
    } catch (e) {
      error.value = `保存失败：${String(e).slice(0, 110)}`
      return false
    } finally {
      saving.value = false
    }
  }
  return {
    id,
    name,
    path,
    recovery,
    remember,
    dirty,
    saving,
    error,
    status,
    lastSaved,
    save,
    reset,
    loaded,
    allowReplace,
  }
})
