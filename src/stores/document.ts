import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Node } from '@/types/document'
import { createImageAssets } from '@/services/imageAssets'
import { profile } from '@/config/styles'
import { containsPicture } from '@/utils/picture'
import { text } from '@/utils/document'

// Only Tiptap snapshots are assigned here. Never persist document state with settings.
export const useDocumentStore = defineStore('document', () => {
  const source = ref('')
  const title = ref('')
  const doc = shallowRef<Node>({ type: 'doc', content: [] })
  const images = shallowRef(createImageAssets())
  const renderDoc = computed(() => images.value.forRender(doc.value))
  const bg = ref('')
  const coverImage = ref('')
  const copy = ref(profile.parse({}))
  const keywords = ref('')
  const body = computed(() => text(doc.value).trim()),
    words = computed(() => Array.from(body.value.replace(/\s/g, '')).length)
  const has = computed(
    () => !!(title.value.trim() || body.value || containsPicture(doc.value)),
  )
  const hasWechat = computed(
    () =>
      has.value ||
      !!coverImage.value ||
      Object.values(copy.value).some((v) => v.trim()),
  )
  const hasDraft = computed(() => hasWechat.value || !!keywords.value.trim())
  const caption = computed(() =>
    [title.value.trim(), body.value].filter(Boolean).join('\n\n'),
  )
  return {
    title,
    source,
    copy,
    coverImage,
    keywords,
    doc,
    renderDoc,
    images,
    bg,
    words,
    has,
    hasDraft,
    hasWechat,
    caption,
  }
})
