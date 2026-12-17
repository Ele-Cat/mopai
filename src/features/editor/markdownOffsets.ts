import type { Node } from '@/types/document'

type Token = { type: string; raw: string }

// A textarea has no block DOM. Mirror its soft wraps only when rebuilding the map.
export function markdownOffsets(
  area: HTMLTextAreaElement,
  blocks: Node[],
  tokenize: (text: string) => Token[],
) {
  const offsets = new Map<number, number>()
  const indexes = blocks.flatMap((block, index) =>
    block.type === 'paragraph' && !block.content?.length ? [] : [index],
  )
  const text = area.value
  let tokens: Token[]
  try {
    tokens = tokenize(text)
  } catch {
    // An incomplete Markdown edit can be unparseable. Use the scroll ratio instead.
    return offsets
  }
  let position = 0
  for (const token of tokens) {
    if (!text.startsWith(token.raw, position)) return offsets
    position += token.raw.length
  }
  if (position !== text.length) return offsets

  const mirror = document.createElement('div')
  const style = getComputedStyle(area)
  Object.assign(mirror.style, {
    position: 'fixed',
    visibility: 'hidden',
    pointerEvents: 'none',
    top: '0',
    left: '0',
    width: `${area.clientWidth}px`,
    boxSizing: 'border-box',
    padding: style.padding,
    font: style.font,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    tabSize: style.tabSize,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
  })
  const spans: HTMLElement[] = []
  for (const token of tokens) {
    if (token.type === 'space') {
      mirror.append(token.raw)
      continue
    }
    const span = document.createElement('span')
    span.textContent = token.raw
    spans.push(span)
    mirror.append(span)
  }
  if (spans.length !== indexes.length) return offsets
  document.body.append(mirror)
  try {
    const top = mirror.getBoundingClientRect().top
    const line = parseFloat(style.lineHeight)
    spans.forEach((span, i) => {
      const rect = span.getBoundingClientRect()
      offsets.set(indexes[i], Math.round((rect.top - top) / line) * line)
    })
    return offsets
  } finally {
    mirror.remove()
  }
}
