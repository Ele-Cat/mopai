<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  RefreshCw,
} from 'lucide-vue-next'
import { version } from '../../../package.json'
import { desktop } from '@/services/desktop'
import { useSettingsStore } from '@/stores/settings'
import { useDraftStore } from '@/features/drafts/store'
import { openPage, useUpdates, type ProjectPage } from './updates'
const updates = useUpdates(),
  settings = useSettingsStore(),
  draft = useDraftStore()
const linkError = ref('')
const links = [
  ['releases', '更新日志'],
  ['home', 'GitHub 仓库'],
  ['issues', '问题反馈'],
] as const
const status = computed(() => {
  if (!desktop) return '网页预览版 · 请在桌面应用中检查更新'
  switch (updates.phase) {
    case 'checking':
      return '正在检查更新…'
    case 'current':
      return '已是最新版本'
    case 'available':
      return `${updates.skipped ? '已跳过' : '发现新版本'} v${updates.update?.version}`
    case 'downloading':
      return `正在下载 ${updates.percent === undefined ? (updates.received / 1048576).toFixed(1) + ' MB' : updates.percent + '%'}`
    case 'ready':
      return `v${updates.update?.version} 已下载，签名验证通过`
    case 'installing':
      return '正在准备安装…'
    default:
      return '软件更新'
  }
})
async function visit(page: ProjectPage) {
  linkError.value = ''
  try {
    await openPage(page)
  } catch {
    linkError.value = '无法打开浏览器，请访问 github.com/Ele-Cat/mopai。'
  }
}
</script>
<template>
  <div class="row product">
    <img src="/mark.png" alt="" width="54" height="54" />
    <div>
      <strong>墨排 MOPAI</strong
      ><small
        >当前版本 v{{ version
        }}<template v-if="updates.system">
          · {{ updates.system }}</template
        ></small
      >
    </div>
  </div>
  <div class="row update-row">
    <div aria-live="polite">
      <div class="status">
        <CheckCircle2
          v-if="updates.phase === 'current' || updates.phase === 'ready'"
        />{{ status }}
      </div>
      <small v-if="desktop && updates.checkedAt"
        >上次检查：{{
          new Date(updates.checkedAt).toLocaleString('zh-CN', { hour12: false })
        }}</small
      >
      <small v-else-if="desktop">从 GitHub 获取最新正式版信息。</small>
    </div>
    <button v-if="!desktop" class="secondary" @click="visit('latest')">
      下载桌面版<ArrowUpRight />
    </button>
    <button
      v-else-if="
        !['ready', 'installing', 'downloading'].includes(updates.phase)
      "
      class="secondary"
      :disabled="updates.locked"
      @click="updates.check()"
    >
      <RefreshCw />检查更新
    </button>
  </div>
  <div v-if="updates.update" class="release">
    <div class="notes">
      {{ updates.update.body || '请在更新日志中查看本次改动。' }}
    </div>
    <small v-if="updates.update.date"
      >发布于
      {{ new Date(updates.update.date).toLocaleDateString('zh-CN') }}</small
    >
    <progress
      v-if="updates.phase === 'downloading'"
      :value="updates.percent"
      max="100"
      aria-label="下载进度"
    />
    <div v-else class="options">
      <small v-if="updates.isLinux && updates.installed"
        >安装时可能需要系统管理员授权。</small
      >
      <button
        v-if="updates.phase === 'available'"
        class="subtle"
        @click="updates.toggleSkip()"
      >
        {{ updates.skipped ? '恢复提醒' : '跳过此版本' }}
      </button>
      <template v-if="!updates.installed">
        <small>请从发布页下载适合当前系统的安装包。</small>
        <button class="primary" @click="visit('latest')">
          前往下载<ArrowUpRight />
        </button>
      </template>
      <button
        v-else-if="updates.phase === 'available'"
        class="primary"
        @click="updates.download()"
      >
        <Download />下载更新
      </button>
      <button
        v-else
        class="primary"
        :disabled="updates.locked || draft.saving"
        @click="updates.install()"
      >
        {{ draft.dirty ? '保存并安装' : '安装并重启' }}
      </button>
    </div>
  </div>
  <p v-if="updates.error || linkError" class="problem" role="alert">
    {{ updates.error || linkError }}
  </p>
  <label v-if="desktop" class="row automatic">
    <span
      >启动时自动检查更新<small>仅检查版本。下载和安装都由你确认。</small></span
    >
    <input
      type="checkbox"
      :disabled="updates.phase === 'installing'"
      v-model="settings.cfg.autoCheckUpdates"
    />
  </label>
  <div class="links">
    <button v-for="[page, label] in links" :key="page" @click="visit(page)">
      {{ label }}<ArrowUpRight />
    </button>
  </div>
</template>
<style scoped>
.product {
  justify-content: flex-start;
}
.product strong {
  font-size: 18px;
}
.product img {
  border-radius: 12px;
}
.status,
.options,
.links,
.links button {
  display: flex;
  align-items: center;
}
button,
.status {
  gap: 7px;
}
.status svg {
  width: 17px;
  height: 17px;
  color: var(--accent);
}
.update-row,
.automatic,
.links {
  border-top: 1px solid var(--line);
}
.automatic {
  cursor: pointer;
}
.automatic input:not(:checked) {
  background: var(--soft);
}
.release {
  padding-bottom: 16px;
}
.notes {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: var(--text);
  font-size: 13px;
  line-height: 1.7;
  user-select: text;
}
.options,
.links {
  flex-wrap: wrap;
  gap: 12px;
}
.options {
  margin-top: 12px;
}
.options .primary {
  margin-left: auto;
  min-height: 34px;
  font-size: 13px;
}
.options .subtle {
  color: var(--text);
  font-size: 13px;
  min-height: 34px;
}
.options .subtle:hover,
.links button:hover {
  color: var(--selected-ink);
  text-decoration: underline;
}
.links {
  padding: 6px 0;
  gap: 24px;
}
.links button {
  min-height: 36px;
  font-size: 13px;
  color: var(--text);
}
.links svg {
  width: 15px;
  height: 15px;
}
.problem {
  color: var(--ink);
  font-size: 13px;
  padding-bottom: 14px;
}
progress {
  width: 100%;
  height: 10px;
  accent-color: var(--accent);
  margin-top: 12px;
}
</style>
