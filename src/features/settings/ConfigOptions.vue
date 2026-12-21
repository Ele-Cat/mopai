<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { defaults, parseConfig } from '@/config/schema'
import { saveAs } from '@/services/file'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
const settings = useSettingsStore()
const doc = useDocumentStore()
const file = useTemplateRef<HTMLInputElement>('file')
const status = ref('')
const busy = ref(false)
async function importConfig() {
  const source = file.value?.files?.[0]
  if (!source) return
  busy.value = true
  try {
    const parsed = parseConfig(JSON.parse(await source.text()))
    if (!window.confirm('导入会替换当前偏好、排版样式和个人模板。确定导入吗？'))
      return
    settings.cfg = parsed
    status.value = '已导入配置'
  } catch {
    status.value = '无法导入，请选择有效的墨排 JSON 配置文件。'
  } finally {
    if (file.value) file.value.value = ''
    busy.value = false
  }
}
async function exportConfig() {
  busy.value = true
  try {
    const saved = await saveAs(
      '墨排配置.json',
      JSON.stringify(parseConfig(settings.cfg), null, 2),
    )
    if (saved) status.value = '已导出配置'
  } catch {
    status.value = '导出失败，请检查保存位置和写入权限。'
  } finally {
    busy.value = false
  }
}
function restoreDefaults() {
  if (
    !window.confirm(
      '将重置偏好和排版样式，清除个人模板、预设及当前图卡背景图。建议先导出配置并保存原稿。确定恢复吗？',
    )
  )
    return
  settings.cfg = defaults()
  doc.bg = ''
  status.value = '已恢复默认配置'
}
</script>

<template>
  <div class="row">
    <div>
      备份配置<small
        >将偏好、排版样式、模板和预设保存为 JSON，不含草稿和图片。</small
      >
    </div>
    <button class="secondary" :disabled="busy" @click="exportConfig">
      导出配置
    </button>
  </div>
  <div class="row">
    <div>从备份恢复<small>用已导出的 JSON 文件替换当前配置。</small></div>
    <input
      ref="file"
      type="file"
      hidden
      accept=".json"
      @change="importConfig"
    />
    <button class="secondary" :disabled="busy" @click="file?.click()">
      导入配置
    </button>
  </div>
  <div class="row">
    <div>
      恢复出厂设置<small
        >清除个人模板、预设和当前图卡背景图。已保存的草稿和素材库会保留。</small
      >
    </div>
    <button class="secondary" :disabled="busy" @click="restoreDefaults">
      恢复默认配置
    </button>
  </div>
  <small role="status">{{ status }}</small>
</template>
