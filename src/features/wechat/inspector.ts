export function inspect(html: string) {
  const root = document.createElement('template')
  root.innerHTML = html
  const area = root.content,
    issues: string[] = []
  if (area.querySelector('div,style,script,iframe,[class],[id]'))
    issues.push('包含可能被过滤的标签或属性')
  const styles = [...area.querySelectorAll('[style]')].map((el) =>
    el.getAttribute('style')!,
  )
  if (styles.some((style) => /gradient|box-shadow/i.test(style)))
    issues.push('微信可能过滤纹理、渐变或阴影，已保留底色，请在后台预览')
  if (styles.some((style) => /var\(|position:|grid/i.test(style)))
    issues.push('存在兼容性较差的 CSS')
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT)
  while (walker.nextNode())
    if (
      walker.currentNode.textContent?.trim() &&
      !walker.currentNode.parentElement?.hasAttribute('leaf')
    ) {
      issues.push('存在未包裹的文本')
      break
    }
  const count = area.querySelectorAll('img').length
  if (count)
    issues.push(`${count} 张内嵌图片，粘贴后请核对，必要时在微信后台重新上传`)
  if (area.textContent?.includes('[请重新插入图片：'))
    issues.push('图片引用失效或来自外部，请重新插入本地图片')
  if (/[\u4e00-\u9fff][,!?;:]/.test(area.textContent || ''))
    issues.push('中文旁有半角标点，请确认')
  if (area.querySelector('a')) issues.push('微信可能限制正文中的外部链接')
  return issues
}
