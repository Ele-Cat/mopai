import type { Article } from '@/config/styles'
import { escapeHtml as esc } from '@/utils/format'

export const section = (style: string, body: string) =>
  `<section style="${style}">${body}</section>`
export const leaf = (s: string, style = '') =>
  `<span leaf=""${style ? ` style="${style}"` : ''}>${esc(s)}</span>`

export function mix(base: string, accent: string, amount: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const channel = (hex: string) => parseInt(hex.slice(i, i + 2), 16)
        return Math.round(
          channel(base) * (1 - amount) + channel(accent) * amount,
        )
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}
export const tint = (s: Article) => mix(s.paper, s.accent, 0.09)
export function gradientCard(s: Article) {
  const edge = mix(s.paper, s.accent, 0.28)
  const mid = mix(s.paper, s.accent, 0.06)
  const end = tint(s)
  return `border:1px solid ${edge};border-radius:14px;background-color:${end};background-image:linear-gradient(135deg,${s.paper},${mid} 45%,${end} 85%);`
}
export function contrast(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff'
}

// Solid fallback remains visible if the publishing platform strips background-image.
export function background(s: Article) {
  const { paper, texture, intensity, textureColor } = s
  const solid = `background-color:${paper};`
  if (!intensity || texture === '纯色') return solid
  const color = mix(paper, textureColor, intensity / 100)
  const stroke = `${color} 1px,transparent 1px`
  switch (texture) {
    case '雾白':
      return `background-color:${mix(paper, '#c1ced7', intensity / 400)};`
    case '青绿':
      return `background-color:${mix(paper, '#47bd95', intensity / 400)};`
    case '网格':
      return (
        solid +
        `background-image:linear-gradient(${stroke}),linear-gradient(90deg,${stroke});background-size:20px 20px;`
      )
    case '点阵':
      return (
        solid +
        `background-image:radial-gradient(circle,${color} 1px,transparent 1.4px);background-size:14px 14px;`
      )
    case '纸感':
      return `background-color:${mix(paper, '#dab678', intensity / 400)};background-image:linear-gradient(transparent 29px,${color} 29px);background-size:100% 30px;`
  }
}
