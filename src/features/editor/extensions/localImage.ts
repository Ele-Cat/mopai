import Image from '@tiptap/extension-image'
import { Node } from '@tiptap/core'
import type { ImageAssets } from '@/services/imageAssets'
import { imageURL } from '@/utils/image'
import { pictureMarkdown, pictureStyle, tokenizePicture } from '@/utils/picture'

export function localImages(images: ImageAssets) {
  const local = (src: string | null) => (imageURL(src) ? images.add(src) : src)
  const attributes = () => ({
    src: {
      default: null,
      parseHTML: (el: HTMLElement) => local(el.getAttribute('src')),
    },
    alt: { default: null },
    title: { default: null },
    width: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-width'),
    },
    align: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute('data-align'),
    },
    radius: {
      default: null,
      parseHTML: (el: HTMLElement) =>
        el.hasAttribute('data-radius')
          ? Number(el.getAttribute('data-radius'))
          : null,
    },
  })
  function render(attrs: Record<string, any>, inline: boolean) {
    const src = images.resolve(attrs.src)
    return [
      'img',
      {
        src,
        alt: src ? attrs.alt || '' : '图片未找到，请重新插入',
        title: attrs.title,
        'data-inline': inline ? 'true' : null,
        'data-width': attrs.width,
        'data-radius': attrs.radius,
        'data-align': attrs.align,
        style: pictureStyle(attrs, inline),
      },
    ] as const
  }
  const block = Image.extend({
    addAttributes: attributes,
    parseHTML: () => [{ tag: 'img[src]:not([data-inline="true"])' }],
    renderHTML: ({ node }) => render(node.attrs, false),
    parseMarkdown(token, helpers) {
      return helpers.createNode('image', {
        src: local(token.href),
        alt: token.text,
        title: token.title,
        ...token.layout,
      })
    },
    renderMarkdown: pictureMarkdown,
  }).configure({ allowBase64: true })
  const inline = Node.create({
    name: 'inlineImage',
    inline: true,
    group: 'inline',
    atom: true,
    selectable: true,
    addAttributes: attributes,
    parseHTML: () => [{ tag: 'img[data-inline="true"][src]' }],
    renderHTML: ({ node }) => render(node.attrs, true),
    markdownTokenizer: {
      name: 'inlineImage',
      level: 'inline',
      start: '![',
      tokenize: tokenizePicture,
    },
    parseMarkdown(token, helpers) {
      return helpers.createNode('inlineImage', {
        src: local(token.href),
        alt: token.text,
        title: token.title,
        ...token.layout,
      })
    },
    renderMarkdown: pictureMarkdown,
  })
  return [block, inline]
}
