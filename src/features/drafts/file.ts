import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { desktop } from '@/services/desktop'
import { saveAs } from '@/services/file'

export async function writeDraft(
  file: Blob,
  title: string,
  currentPath: string,
) {
  const name =
    (title.trim() || '未命名草稿').replace(/[\\/:*?"<>|]/g, '_').slice(0, 64) +
    '.mopai'
  if (!desktop) {
    await saveAs(name, file)
    return ''
  }
  const path =
    currentPath ||
    (await save({
      title: '保存草稿',
      defaultPath: name,
      filters: [{ name: '墨排草稿', extensions: ['mopai'] }],
    }))
  if (!path) return null
  if (!/\.mopai$/i.test(path)) throw Error('请选择 .mopai 文件名')
  await invoke('write_draft', await file.arrayBuffer(), {
    headers: { 'x-draft-path': encodeURIComponent(path) },
  })
  return path
}
