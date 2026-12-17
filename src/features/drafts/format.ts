import { isPicture } from '@/utils/picture'
import { z } from 'zod'
import type { Node } from '@/types/document'
import { article, card, profile } from '@/config/styles'
import type { ImageAssets } from '@/services/imageAssets'
import { markdownBundle, readMarkdownBundle } from '@/services/markdownBundle'
import { imagePath } from '@/services/imageAssets'
import { imageURL } from '@/utils/image'

const schema = z.object({
  version: z.literal(1),
  title: z.string(),
  mode: z.enum(['rich', 'md']),
  platform: z.enum(['wechat', 'red']),
  source: z.string().optional(),
  wechat: article,
  red: card,
  copy: profile.prefault({}),
  keywords: z.string().max(240).default(''),
  coverImage: z.string().regex(imagePath).optional(),
  background: z.string().regex(imagePath).optional(),
  doc: z.custom<Node>(
    (value) =>
      !!value &&
      typeof value === 'object' &&
      'type' in value &&
      value.type === 'doc',
  ),
})
export type Draft = z.infer<typeof schema>
export type LoadedDraft = {
  data: Draft
  assets: ImageAssets
  bg: string
  coverImage: string
}

export function encodeDraft(
  data: Draft,
  assets: ImageAssets,
  bg: string,
  coverImage: string,
) {
  checkNode(data.doc, assets)
  const files = assets.referenced(data.doc)
  if (coverImage) {
    const path = assets.add(coverImage, 'wechat-cover')
    files.set(path, coverImage)
    data = { ...data, coverImage: path }
  }
  if (bg) {
    const path = assets.add(bg, 'background')
    files.set(path, bg)
    data = { ...data, background: path }
  }
  return markdownBundle(
    JSON.stringify(schema.parse(data)),
    files,
    'document.json',
  )
}

// Validate before replacing the active editor. ProseMirror checks node/mark structure separately.
function checkNode(node: Node, assets: ImageAssets, depth = 0) {
  if (depth > 100 || !node.type) throw Error('草稿正文结构无效')
  for (const mark of node.marks ?? []) {
    const color = mark.attrs?.color
    if (
      color != null &&
      (typeof color !== 'string' ||
        !/^#[a-f\d]{6}$|^rgba?\([\d .,]+\)$/i.test(color))
    )
      throw Error('草稿颜色无效')
    if (mark.type === 'link' && typeof mark.attrs?.href !== 'string')
      throw Error('草稿链接无效')
  }
  if (isPicture(node.type)) {
    const src = node.attrs?.src
    if (
      typeof src !== 'string' ||
      imageURL(src) ||
      (imagePath.test(src) && !assets.resolve(src))
    )
      throw Error('草稿缺少正文图片')
    if (node.attrs?.alt != null && typeof node.attrs.alt !== 'string')
      throw Error('图片描述无效')
  }
  node.content?.forEach((child) => checkNode(child, assets, depth + 1))
}
export async function decodeDraft(file: Blob): Promise<LoadedDraft> {
  const { body, assets } = await readMarkdownBundle(file, 'document.json')
  const parsed = schema.safeParse(JSON.parse(body))
  if (!parsed.success) throw Error('无法识别草稿格式或版本')
  const data = parsed.data
  checkNode(data.doc, assets)
  const bg = data.background ? assets.resolve(data.background) : ''
  if (bg === undefined) throw Error('草稿缺少背景图片')
  const coverImage = data.coverImage ? assets.resolve(data.coverImage) : ''
  if (coverImage === undefined) throw Error('草稿缺少公众号头图')
  return { data, assets, bg, coverImage }
}
