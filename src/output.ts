import { open, save } from '@tauri-apps/plugin-dialog'
import { join } from '@tauri-apps/api/path'

import { writeFile, writeTextFile, mkdir } from '@tauri-apps/plugin-fs'
import {
  writeText,
  writeHtml,
  writeImage,
} from '@tauri-apps/plugin-clipboard-manager'
import { toBlob } from 'html-to-image'
import { desktop } from './config'
import { two } from './document'

export async function copyText(value: string, html?: string) {
  if (desktop) return html ? writeHtml(html, value) : writeText(value)
  if (!html) return navigator.clipboard.writeText(value)
  await navigator.clipboard.write([
    new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([value], { type: 'text/plain' }),
    }),
  ])
}
export async function copyPng(blob: Blob) {
  if (!desktop)
    return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
  await writeImage(new Uint8Array(await blob.arrayBuffer()))
}
export async function png(el: HTMLElement, ratio: number) {
  await document.fonts.ready
  await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
  if (el.offsetHeight * ratio > 32000)
    throw Error('文章过长，请分段导出或改用 HTML')
  const blob = await toBlob(el, {
    pixelRatio: ratio,
    skipFonts: true,
    skipAutoScale: true,
    style: { transform: 'none', margin: '0', zoom: '1' },
  })
  if (!blob) throw Error('图片生成失败')
  return blob
}
function download(name: string, data: Blob | string) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(
    typeof data === 'string'
      ? new Blob([data], { type: 'text/plain;charset=utf-8' })
      : data,
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 15000)
}
export async function saveAs(name: string, data: string | Blob) {
  if (!desktop) {
    download(name, data)
    return true
  }
  const ext = name.split('.').pop()!
  const path = await save({
    defaultPath: name,
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
  })
  if (!path) return false
  if (typeof data === 'string') await writeTextFile(path, data)
  else await writeFile(path, new Uint8Array(await data.arrayBuffer()))
  return true
}
export async function exportSet(
  count: number,
  cover: boolean,
  caption: string,
  directory: string,
  render: (i: number) => Promise<Blob>,
) {
  const base = desktop
    ? await open({
        directory: true,
        recursive: true,
        defaultPath: directory || undefined,
        title: '选择导出文件夹',
      })
    : ''
  if (base === null) return null
  const dest = desktop ? await join(base, `墨排-${Date.now()}`) : ''
  if (desktop) await mkdir(dest)
  for (let i = 0; i < count; i++) {
    const data = await render(i),
      name = `${two(i + 1)}-${!i && cover ? '封面' : '正文'}.png`
    if (desktop)
      await writeFile(
        await join(dest, name),
        new Uint8Array(await data.arrayBuffer()),
      )
    else download(name, data)
  }
  if (desktop) await writeTextFile(await join(dest, '发布文案.txt'), caption)
  else download('发布文案.txt', caption)
  return base
}

