import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { confirm } from '@tauri-apps/plugin-dialog'
import { invoke } from '@tauri-apps/api/core'
import type { Update } from '@tauri-apps/plugin-updater'
import { desktop } from '@/services/desktop'
import { useSettingsStore } from '@/stores/settings'
import { useDraftStore } from '@/features/drafts/store'

export const project = 'https://github.com/Ele-Cat/mopai'
const pages = {
  home: '',
  issues: '/issues/new',
  releases: '/releases',
  latest: '/releases/latest',
}
export type ProjectPage = keyof typeof pages
export async function openPage(page: ProjectPage) {
  if (desktop) await invoke('open_project_page', { page })
  else window.open(project + pages[page], '_blank', 'noopener,noreferrer')
}

type Phase =
  | 'idle'
  | 'checking'
  | 'current'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'installing'
const timestampKey = 'mopai.lastUpdateCheck'
function previousCheck() {
  try {
    return Number(localStorage.getItem(timestampKey)) || 0
  } catch {
    return 0
  }
}
export const useUpdates = defineStore('updates', () => {
  const settings = useSettingsStore()
  const draft = useDraftStore()
  const phase = ref<Phase>('idle')
  const update = shallowRef<Update>()
  const installed = ref(false)
  const system = ref('')
  const isLinux = ref(false)
  if (desktop)
    void invoke<[string, string, string]>('desktop_info')
      .then(([os, arch, format]) => {
        isLinux.value = os === 'linux'
        const name =
          os === 'macos' ? 'macOS' : os === 'linux' ? 'Linux' : 'Windows'
        const cpu =
          arch === 'aarch64'
            ? os === 'macos'
              ? 'Apple Silicon'
              : 'ARM64'
            : os === 'macos'
              ? 'Intel'
              : 'x64'
        system.value = [name, cpu, isLinux.value ? format.toUpperCase() : '']
          .filter(Boolean)
          .join(' ')
      })
      .catch(() => {})
  const error = ref('')
  const announce = ref(false)
  const checkedAt = ref(previousCheck())
  const received = ref(0),
    total = ref(0)
  const percent = computed(() =>
    total.value
      ? Math.min(100, Math.floor((received.value * 100) / total.value))
      : undefined,
  )
  const locked = computed(() =>
    ['checking', 'downloading', 'installing'].includes(phase.value),
  )
  const skipped = computed(
    () => !!update.value && settings.cfg.skippedUpdate === update.value.version,
  )
  async function check(automatic = false) {
    if (
      !desktop ||
      locked.value ||
      phase.value === 'ready' ||
      (automatic && (!settings.cfg.autoCheckUpdates || phase.value !== 'idle'))
    )
      return
    phase.value = 'checking'
    error.value = ''
    announce.value = false
    const previous = update.value
    update.value = undefined
    await previous?.close().catch(() => {})
    try {
      installed.value = await invoke<boolean>('installed_copy').catch(
        () => false,
      )
      const updater = await import('@tauri-apps/plugin-updater')
      const found = await updater.check({ timeout: 15000 })
      checkedAt.value = Date.now()
      try {
        localStorage.setItem(timestampKey, String(checkedAt.value))
      } catch {
        /* optional history */
      }
      if (!found) {
        phase.value = 'current'
        return
      }
      update.value = found
      phase.value = 'available'
      announce.value =
        automatic && settings.cfg.autoCheckUpdates && !skipped.value
    } catch {
      phase.value = 'idle'
      error.value = '无法获取更新信息，请检查网络或稍后重试。'
    }
  }
  function toggleSkip() {
    if (!update.value || locked.value) return
    settings.cfg.skippedUpdate = skipped.value ? '' : update.value.version
    announce.value = false
  }
  async function download() {
    const found = update.value
    if (!found || !installed.value || phase.value !== 'available') return
    phase.value = 'downloading'
    error.value = ''
    announce.value = false
    received.value = total.value = 0
    try {
      await found.download(
        (event) => {
          if (event.event === 'Started')
            total.value = event.data.contentLength ?? 0
          if (event.event === 'Progress')
            received.value += event.data.chunkLength
        },
        { timeout: 120000 },
      )
      phase.value = 'ready'
      if (skipped.value) settings.cfg.skippedUpdate = ''
    } catch (e) {
      phase.value = 'available'
      error.value = /sign|verify|verification|公钥/i.test(String(e))
        ? '更新包签名或版本校验失败，已阻止安装。请重新检查更新。'
        : '下载或校验失败，未安装更新。请检查网络后重试。'
    }
  }
  async function install() {
    const found = update.value
    if (!found || !installed.value || phase.value !== 'ready' || draft.saving)
      return
    phase.value = 'installing'
    error.value = ''
    try {
      const dirty = draft.dirty
      const ok = await confirm(
        dirty
          ? '原稿有未保存的修改。保存成功后将关闭墨排，安装更新并重启。'
          : '墨排将关闭并在安装更新后重新启动。',
        {
          title: `安装墨排 v${found.version}`,
          okLabel: dirty ? '保存并安装' : '安装并重启',
          cancelLabel: '取消',
          kind: 'warning',
        },
      )
      if (!ok) return
      if (dirty && !(await draft.save())) {
        error.value = draft.error || '未保存原稿，已取消安装。'
        return
      }
      await settings.persist()
      if (settings.error || draft.dirty || draft.saving || draft.error) {
        error.value =
          settings.error || draft.error || '请先保存最新修改，再安装更新。'
        return
      }
      if (!(await invoke<boolean>('installed_copy'))) {
        installed.value = false
        error.value = '安装位置已变化，请手动下载新版。'
        return
      }
      if (draft.saving || draft.dirty) {
        error.value = '原稿有新修改，请先保存。'
        return
      }
      await found.install({ restartAfterInstall: true })
      // NSIS exits on success; macOS and Linux return to the running process.
      await invoke('restart_after_update')
    } catch {
      error.value = isLinux.value
        ? '安装未完成，请检查安装权限和依赖，或从发布页手动安装。'
        : '安装或重启失败，请重试或前往发布页下载。'
    } finally {
      // On Windows, successful installation exits the current process.
      phase.value = 'ready'
    }
  }
  return {
    phase,
    system,
    isLinux,
    update,
    installed,
    error,
    announce,
    checkedAt,
    received,
    percent,
    locked,
    skipped,
    check,
    toggleSkip,
    download,
    install,
  }
})
