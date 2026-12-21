import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
export const desktop = isTauri()
export const win = desktop ? getCurrentWindow() : null

export const mac = /Mac/.test(navigator.platform)
export const linux = /Linux/.test(navigator.platform)
export const modifier = mac ? '⌘' : 'Ctrl'
export function shortcutKey(e: KeyboardEvent) {
  return mac ? e.metaKey : e.ctrlKey
}
