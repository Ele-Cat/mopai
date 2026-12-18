<script setup lang="ts">
import { ref } from 'vue'
import AppDialog from '@/components/common/AppDialog.vue'
import { useToast } from '@/composables/useToast'
import { defaults, parseConfig } from '@/config/schema'
import { desktop } from '@/services/desktop'
import { saveAs } from '@/services/file'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { useDocumentStore } from '@/stores/document'
const store = useSettingsStore()
const { cfg } = storeToRefs(store)
const { bg } = storeToRefs(useDocumentStore())
const notice = useToast()
const settings = ref<InstanceType<typeof AppDialog>>()
const configFile = ref<HTMLInputElement>()
defineExpose({ showModal: () => settings.value?.showModal() })
async function configAction(file?: File) {
  try {
    if (file) {
      store.cfg = parseConfig(JSON.parse(await file.text()))
      notice('已导入配置')
    } else if (
      await saveAs(
        '墨排配置.json',
        JSON.stringify(parseConfig(cfg.value), null, 2),
      )
    )
      notice('已导出配置')
  } catch {
    notice('配置操作失败，请检查文件及权限')
  }
  if (configFile.value) configFile.value.value = ''
}
function resetLayout() {
  cfg.value.left = 0
  cfg.value.right = 338
}
function restoreDefaults() {
  store.cfg = defaults()
  bg.value = ''
}
</script>

<template>
  <AppDialog ref="settings" title="偏好设置">
    <label class="row"
      >界面外观<select v-model="cfg.appearance">
        <option>跟随系统</option>
        <option>浅色</option>
        <option>深色</option>
      </select></label
    >
    <label v-if="desktop" class="row"
      >点击关闭按钮时<select v-model="cfg.closeAction">
        <option value="tray">收起到系统托盘</option>
        <option value="exit">直接退出程序</option>
      </select></label
    >
    <label class="row"
      >清空或退出前确认<input type="checkbox" v-model="cfg.confirm"
    /></label>
    <label class="row"
      >自动保存到草稿箱<input type="checkbox" v-model="cfg.autoSave"
    /></label>
    <label v-if="cfg.autoSave" class="row"
      >保存间隔<select v-model.number="cfg.saveInterval">
        <option value="15">15 秒</option>
        <option value="30">30 秒</option>
        <option value="60">1 分钟</option>
        <option value="300">5 分钟</option>
      </select></label
    >
    <label class="row"
      >预览背景<select v-model="cfg.previewTone">
        <option>默认</option>
        <option>暖白</option>
        <option>深灰</option>
      </select></label
    >
    <div class="row">
      工作台布局<button class="link" @click="resetLayout">恢复默认宽度</button>
    </div>
    <hr />
    <p class="muted">
      手动保存和自动保存的原稿及图片会留在本机草稿箱，每篇最多保留 10
      个版本。自动保存不会改写外部文件。
    </p>
    <div class="row mt-4">
      <button @click="configFile?.click()">导入配置</button
      ><input
        ref="configFile"
        type="file"
        hidden
        accept=".json"
        @change="configAction(configFile?.files?.[0])"
      /><button @click="configAction()">导出配置</button
      ><button @click="restoreDefaults">恢复默认配置</button>
    </div>
  </AppDialog>
</template>
