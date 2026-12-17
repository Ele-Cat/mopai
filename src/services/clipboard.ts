import {
  writeText,
  writeHtml,
  writeImage,
} from '@tauri-apps/plugin-clipboard-manager'
import { desktop } from './desktop'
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
