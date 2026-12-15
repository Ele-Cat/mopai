import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const server = await preview({
  preview: { port: 4285, host: '127.0.0.1', strictPort: true },
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto('http://127.0.0.1:4285')
  const click = (name) => page.getByText(name, { exact: true }).first().click()
  await click('试用示例')
  await page.locator('.sheet section').first().waitFor()
  const shot = async (name) =>
    page.screenshot({ path: join(tmpdir(), 'opencode', `mopai-${name}.png`) })
  await shot('wechat')
  assert.match(await page.locator('.tiptap').innerText(), /散步/)
  await page.locator('.presets button').nth(2).click()
  await click('细节设置')
  await page.getByText('文章导读', { exact: true }).locator('input').check()
  await click('复制到公众号')
  await page.getByText('已复制', { exact: false }).first().waitFor()
  const html = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return (await item.getType('text/html')).text()
  })
  assert.match(html, /文章导读/)
  assert.match(html, /散步/)
  await click('排版样式')
  await click('Markdown')
  const md = page.locator('textarea')
  assert.match(await md.inputValue(), /## 给自己/)
  const sample = '雨后的天空很清澈，适合出去走走。'.repeat(90)
  await md.fill('## 长段落\n\n' + sample + '\n\n---\n\n唯一结束标记')
  await click('富文本')
  await page.locator('.platform button').nth(1).click()
  await page.locator('.sheet.card').waitFor()
  await shot('red')
  for (const [ratio, w, h] of [
    ['3:4', 1080, 1440],
    ['1:1', 1080, 1080],
    ['4:3', 1440, 1080],
    ['9:16', 1080, 1920],
  ]) {
    await click(ratio)
    await page.waitForFunction(
      ([w, h]) => {
        const n = document.querySelector('.sheet.card>div')
        return n?.offsetWidth * 3 === w && n?.offsetHeight * 3 === h
      },
      [w, h],
    )
    const parts = await page
      .locator('.thumbs [data-body]')
      .evaluateAll((list) =>
        list
          .slice(1)
          .map((el) => [el.textContent, el.scrollHeight - el.clientHeight]),
      )
    assert.ok(parts.length >= 3)
    assert.equal(
      parts.map(([t]) => t).join(''),
      '长段落' + sample + '唯一结束标记',
    )
    assert.ok(parts.every(([, overflow]) => overflow <= 0))
    assert.equal(parts.at(-1)[0], '唯一结束标记')
    await click('复制当前图片')
    await page.locator('.busy').waitFor({ state: 'hidden' })
    const actual = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read()
      const bmp = await createImageBitmap(await item.getType('image/png'))
      return [bmp.width, bmp.height]
    })
    assert.deepEqual(actual, [w, h])
    console.log(ratio, 'body pages:', parts.length, 'PNG:', actual)
  }
  await page.locator('input[type=file]').nth(1).setInputFiles('public/mark.png')
  await page.locator('.thumbs img').first().waitFor({ state: 'attached' })
  await click('发布文案')
  assert.match(await page.locator('.caption').innerText(), /唯一结束标记/)
  await page.waitForFunction(() =>
    localStorage.getItem('mopai.settings')?.includes('9:16'),
  )
  assert.doesNotMatch(
    await page.evaluate(() => JSON.stringify(localStorage)),
    /唯一结束标记|散步|data:image/,
  )
  await page.reload()
  await page.locator('.blank').waitFor()
  assert.equal(await page.locator('.title').inputValue(), '')
  assert.equal(await page.locator('.tiptap').textContent(), '')
  assert.equal(await page.locator('.settings .seg .on').textContent(), '9:16')
  await page.setViewportSize({ width: 1100, height: 680 })
  await shot('small')
  assert.deepEqual(errors, [])
  console.log(
    'Clipboard, roundtrip, pagination, image insertion, reload and privacy passed',
  )
} finally {
  await browser.close()
  await server.close()
}

