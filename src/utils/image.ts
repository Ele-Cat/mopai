export const imageURL = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^data:image\/(?:png|jpeg|webp|gif);base64,[\da-z+/=]+$/i.test(s)
export function asData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      imageURL(reader.result)
        ? resolve(reader.result)
        : reject(Error('请使用 PNG、JPG、WebP 或 GIF 图片'))
    reader.onerror = () => reject(Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}
