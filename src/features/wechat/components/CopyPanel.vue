<script setup lang="ts">
import { computed, ref } from 'vue'
import { ImagePlus, Trash2 } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
import { useToast } from '@/composables/useToast'
import { asData } from '@/utils/image'
import { profile } from '@/config/styles'
import PresetBar from './PresetBar.vue'
const doc = useDocumentStore(),
  store = useSettingsStore(),
  notice = useToast()
const file = ref<HTMLInputElement>()
const signature = computed({
  get: () => doc.copy.signature || store.cfg.wechat.signature,
  set: (s: string) => {
    doc.copy.signature = s
    store.cfg.wechat.signature = ''
  },
})
async function upload(e: Event) {
  const target = e.target as HTMLInputElement
  const image = target.files?.[0],
    current = doc.images
  target.value = ''
  if (!image) return
  try {
    const data = await asData(image)
    const check = new Image()
    check.src = data
    await check.decode()
    if (doc.images === current) doc.coverImage = data
  } catch {
    notice('头图读取失败，请选择有效图片')
  }
}
function clear() {
  if (
    window.confirm('清空本篇的封面文字和署名？标题、头图和已存预设会保留。')
  ) {
    doc.copy = profile.parse({})
    store.cfg.wechat.signature = ''
  }
}
</script>
<template>
  <PresetBar kind="profiles" />
  <hr />
  <div class="row">
    <strong>文章封面</strong
    ><button class="link" @click="clear">清空文案</button>
  </div>
  <label
    >文章标题<input
      class="field"
      v-model="doc.title"
      placeholder="与左侧标题同步"
  /></label>
  <div class="hero" v-if="doc.coverImage">
    <img :src="doc.coverImage" alt="当前头图" /><button
      class="ico"
      title="移除头图"
      @click="doc.coverImage = ''"
    >
      <Trash2 />
    </button>
  </div>
  <button class="upload" @click="file?.click()">
    <ImagePlus />{{ doc.coverImage ? '更换头图' : '选择头图' }}
  </button>
  <input
    hidden
    type="file"
    ref="file"
    accept="image/png,image/jpeg,image/webp,image/gif"
    @change="upload"
  />
  <label
    >顶部标签<input
      class="field"
      maxlength="36"
      v-model="doc.copy.label"
      placeholder="例如：每周专栏"
  /></label>
  <label
    >封面副标题<input
      class="field"
      maxlength="120"
      v-model="doc.copy.subtitle"
      placeholder="用一句话概括文章"
  /></label>
  <label
    >文章标签<input
      class="field"
      maxlength="100"
      v-model="doc.copy.tags"
      placeholder="用逗号分隔多个标签"
  /></label>
  <hr />
  <strong>作者与结尾</strong>
  <label
    >作者名称<input
      class="field"
      v-model="doc.copy.author"
      maxlength="48"
      placeholder="作者或公众号名称"
  /></label>
  <label
    >一句话简介<input
      class="field"
      v-model="doc.copy.bio"
      maxlength="120"
      placeholder="介绍你自己"
  /></label>
  <label
    >文末签名<input
      class="field"
      v-model="signature"
      maxlength="100"
      placeholder="留空时不显示"
  /></label>
  <label
    >结尾互动文案<textarea
      class="field"
      rows="3"
      v-model="doc.copy.interaction"
      maxlength="180"
      placeholder="例如：欢迎留言分享你的看法。"
    />
  </label>
</template>
<style scoped>
label {
  display: block;
  margin: 12px 0;
}
.field {
  display: block;
  margin-top: 6px;
  width: 100%;
  resize: vertical;
}
.hero {
  position: relative;
}
.hero img {
  width: 100%;
  max-height: 150px;
  object-fit: contain;
  background: var(--bg);
  border-radius: 7px;
}
.hero button {
  position: absolute;
  right: 5px;
  top: 5px;
  background: var(--panel);
}
.upload {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 12px;
  border: 1px dashed var(--line);
  border-radius: 7px;
  background: var(--bg);
  color: var(--accent);
  margin: 8px 0;
}
.upload:hover {
  border-color: var(--accent);
}
.link {
  font-size: 12px;
}
</style>
