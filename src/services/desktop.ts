import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
export const desktop = isTauri()
export const win = desktop ? getCurrentWindow() : null
