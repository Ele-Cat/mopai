import { load } from '@tauri-apps/plugin-store'
import { desktop } from './desktop'
import type { Settings } from '@/config/schema'
let store: Awaited<ReturnType<typeof load>> | undefined
export async function loadSettings(): Promise<unknown> {
  if (!desktop)
    return (
      JSON.parse(localStorage.getItem('mopai.settings') || 'null') ?? undefined
    )
  store = await load('settings.json', { autoSave: false, defaults: {} })
  return store.get('settings')
}
export async function saveSettings(settings: Settings) {
  if (!desktop)
    return localStorage.setItem('mopai.settings', JSON.stringify(settings))
  if (!store) throw Error('配置文件不可用')
  await store.set('settings', settings)
  await store.save()
}
