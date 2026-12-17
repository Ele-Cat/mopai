export async function png(el: HTMLElement, ratio: number) {
  const { toBlob } = await import('html-to-image')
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
export async function snapshot(
  holder: HTMLElement,
  html: string,
  width: number,
  ratio: number,
) {
  holder.style.width = width + 'px'
  holder.innerHTML = html
  try {
    return await png(holder.firstElementChild as HTMLElement, ratio)
  } finally {
    holder.replaceChildren()
  }
}
