import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8, zipSync, strToU8 } from 'fflate'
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
  await page
    .locator('.compose > input[multiple][accept^="image/"]')
    .setInputFiles('public/mark.png')
  await page.locator('.thumbs img').first().waitFor({ state: 'attached' })
  await click('Markdown')
  assert.match(await md.inputValue(), /!\[.*?\]\(images\/mark\.png\)/)
  assert.doesNotMatch(await md.inputValue(), /base64/)
  await click('富文本')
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
  assert.equal((await page.locator('header').boundingBox()).height, 49)
  // Load a v1 backup, apply a personal template, and edit in the same session.
  await page.keyboard.press('Control+,')
  const preferences = page.locator('dialog[open]')
  await preferences.getByRole('tab', { name: '配置管理' }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await preferences.locator('input[accept=".json"]').setInputFiles({
    name: 'settings.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        appearance: '深色',
        myArticles: [
          {
            name: '原有模板',
            style: {
              index: 1,
              accent: '#124235',
              ink: '#222222',
              paper: '#ffffff',
              heading: '简约',
              quote: '引号',
              divider: '短线',
              signature: '专属签名',
            },
          },
        ],
      }),
    ),
  })
  await page.locator('.app.dark').waitFor()
  await page.keyboard.press('Escape')
  await click('原有模板')
  await page.locator('.compose input[accept*=".md"]').setInputFiles({
    name: 'test.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# 测试标题\n\n测试内容'),
  })
  await page.locator('.sheet').getByText('专属签名').first().waitFor()
  assert.equal(await page.locator('.title').inputValue(), '测试标题')
  await page.locator('.check').click()
  await page.getByText('公众号排版检查').waitFor()
  await page.keyboard.press('Escape')
  await page.keyboard.press('F11')
  await page.locator('.preview').waitFor({ state: 'hidden' })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+2')
  await page.locator('.sheet.card').waitFor()
  await page.locator('.thumbs button').last().click()
  assert.match(await page.locator('.sheet.card').innerText(), /测试内容/)
  await page.keyboard.press('Control+1')
  await page.getByTitle('更多导出选项').click()
  const download = page.waitForEvent('download')
  await click('导出 HTML')
  assert.equal((await download).suggestedFilename(), '测试标题.html')
  await page.waitForFunction(() =>
    localStorage.getItem('mopai.settings')?.includes('原有模板'),
  )
  assert.doesNotMatch(
    await page.evaluate(() => JSON.stringify(localStorage)),
    /测试标题|测试内容/,
  )
  const sync = page.getByLabel('同步滚动', { exact: true })
  assert.equal(await sync.inputValue(), 'both')
  await click('Markdown')
  await md.fill(
    Array.from({ length: 36 }, (_, i) => `## 标题${i}号\n\n短文`).join('\n\n'),
  )
  await click('细节设置')
  await page.getByText('文章导读', { exact: true }).locator('input').check()
  await md.evaluate((el) => {
    el.scrollTop = 10 * 4 * parseFloat(getComputedStyle(el).lineHeight)
  })
  await page.waitForFunction(() => {
    const stage = document.querySelector('.stage')
    const heading = stage.querySelector(
      '.sheet>section>section:nth-of-type(13)',
    )
    return (
      Math.abs(
        heading.getBoundingClientRect().top - stage.getBoundingClientRect().top,
      ) < 4
    )
  })
  const scroll = (selector, value) =>
    page.locator(selector).evaluate((el, y) => {
      el.scrollTop = y
    }, value)
  const atEnd = (selector) =>
    page.waitForFunction((selector) => {
      const el = document.querySelector(selector)
      return (
        el.scrollHeight > el.clientHeight &&
        el.scrollTop + el.clientHeight >= el.scrollHeight - 1
      )
    }, selector)
  await scroll('textarea', 1e6)
  await atEnd('.stage')
  await scroll('textarea', 0)
  await page.waitForFunction(
    () => document.querySelector('.stage').scrollTop === 0,
  )
  await click('富文本')
  const alignHeading = async (side, n) => {
    await page.evaluate(
      ({ side, n }) => {
        const pane = document.querySelector(side)
        const heading =
          side === '.writing'
            ? pane.querySelectorAll('.tiptap>h2')[n]
            : pane.querySelectorAll('.sheet>section>section')[n + 2]
        pane.scrollTop +=
          heading.getBoundingClientRect().top - pane.getBoundingClientRect().top
      },
      { side, n },
    )
    await page.waitForFunction((n) => {
      const top = (sel) =>
        document.querySelector(sel).getBoundingClientRect().top
      return (
        Math.abs(top(`.tiptap>h2:nth-of-type(${n + 1})`) - top('.writing')) <
          3 &&
        Math.abs(
          top(`.sheet>section>section:nth-of-type(${n + 3})`) - top('.stage'),
        ) < 4
      )
    }, n)
  }
  await alignHeading('.writing', 13)
  await page.getByLabel('放大', { exact: true }).click()
  await page.waitForFunction(
    () =>
      Math.abs(
        document
          .querySelector('.sheet>section>section:nth-of-type(16)')
          .getBoundingClientRect().top -
          document.querySelector('.stage').getBoundingClientRect().top,
      ) < 4,
  )
  await sync.selectOption('follow')
  const before = await page.locator('.writing').evaluate((el) => el.scrollTop)
  await scroll('.stage', 0)
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
        ),
    )
  await settle()
  assert.equal(
    await page.locator('.writing').evaluate((el) => el.scrollTop),
    before,
  )
  await sync.selectOption('both')
  await settle()
  await alignHeading('.stage', 20)
  await scroll('.stage', 1e6)
  await atEnd('.writing')
  await sync.selectOption('off')
  await scroll('.writing', 0)
  await settle()
  await atEnd('.stage')
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('mopai.settings')).scrollSync === 'off',
  )
  await page.reload()
  assert.equal(await sync.inputValue(), 'off')
  console.log('Scroll sync, zoom, TOC, Markdown and mode persistence passed')
  await click('Markdown')
  const png = await readFile('public/mark.png')
  const data = 'data:image/png;base64,' + png.toString('base64')
  await page.locator('.compose input[accept*=".md"]').setInputFiles({
    name: 'legacy.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(`# 旧原稿\n\n![照片](${data} "题注")\n\n正文`),
  })
  await page.locator('.sheet img').waitFor()
  assert.equal(
    await md.inputValue(),
    '![照片](images/img-001.png "题注")\n\n正文',
  )
  await md.focus()
  await page.keyboard.press('Control+End')
  const gif = 'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
  const transfer = (kind, name, mime, bytes) =>
    page.evaluate(
      ({ kind, name, mime, bytes }) => {
        const dt = new DataTransfer()
        dt.items.add(
          new File(
            [Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))],
            name,
            { type: mime },
          ),
        )
        const target = document.querySelector('textarea')
        target.dispatchEvent(
          kind === 'drop'
            ? new DragEvent('drop', { bubbles: true, dataTransfer: dt })
            : new ClipboardEvent('paste', { bubbles: true, clipboardData: dt }),
        )
      },
      { kind, name, mime, bytes },
    )
  await transfer('drop', '旅行 照片.gif', 'image/gif', gif)
  await page.locator('.sheet img').nth(1).waitFor()
  await transfer('paste', 'screenshot.png', 'image/png', png.toString('base64'))
  await page.locator('.sheet img').nth(2).waitFor()
  const source = await md.inputValue()
  assert.match(source, /images\/旅行-照片\.gif/)
  assert.equal(source.match(/images\/img-001\.png/g)?.length, 2)
  assert.doesNotMatch(source, /base64/)
  await click('富文本')
  await page.locator('.tiptap img').nth(2).waitFor()
  await click('复制到公众号')
  await page.locator('.busy').waitFor({ state: 'hidden' })
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return (await item.getType('text/html')).text()
  })
  assert.ok(
    copied.includes(data) && copied.includes('data:image/gif;base64,' + gif),
  )
  const bundle = page.waitForEvent('download')
  await page.getByTitle('更多导出选项').click()
  await click('导出 Markdown')
  const zip = await readFile(await (await bundle).path())
  const files = unzipSync(zip)
  assert.deepEqual(Object.keys(files).sort(), [
    'article.md',
    'images/img-001.png',
    'images/旅行-照片.gif',
  ])
  assert.doesNotMatch(strFromU8(files['article.md']), /base64/)
  assert.deepEqual(Buffer.from(files['images/img-001.png']), png)
  assert.equal(
    Buffer.from(files['images/旅行-照片.gif']).toString('base64'),
    gif,
  )
  await page.reload()
  await page.locator('.compose input[accept*=".zip"]').setInputFiles({
    name: '原稿.zip',
    mimeType: 'application/zip',
    buffer: zip,
  })
  await page.locator('.sheet img').nth(2).waitFor()
  assert.equal(
    await page.locator('.sheet img').nth(1).getAttribute('src'),
    'data:image/gif;base64,' + gif,
  )
  await click('Markdown')
  assert.doesNotMatch(await md.inputValue(), /base64/)
  await md.fill('`![示例](' + data + ')`\n\n![测试](' + data + ')')
  assert.equal(
    await md.inputValue(),
    '`![示例](' + data + ')`\n\n![测试](images/img-001.png)',
  )
  console.log(
    'Short image paths, legacy Markdown, drag/paste, GIF, clipboard and ZIP roundtrip passed',
  )
  // Preserve exact Markdown, image bytes and both platforms without copying global preferences.
  await md.fill('**草稿正文**\n\n![照片](images/img-001.png)\n\n')
  await page.locator('.title').fill('第一篇草稿')
  await page.keyboard.press('Control+2')
  await page.locator('.sheet.card').waitFor()
  await page.getByTitle('更多导出选项').click()
  await page.locator('.menu').getByText('导出 Markdown').waitFor()
  await page.keyboard.press('Escape')
  await click('细节设置')
  await page
    .locator('.settings input[type=file]')
    .setInputFiles('public/mark.png')
  await page.getByText('移除', { exact: true }).waitFor()
  const saved = page.waitForEvent('download')
  await page.keyboard.press('Control+s')
  const manuscript = await saved
  assert.equal(manuscript.suggestedFilename(), '第一篇草稿.mopai')
  const bytes = await readFile(await manuscript.path())
  const archive = unzipSync(bytes)
  const info = JSON.parse(strFromU8(archive['document.json']))
  assert.equal(info.source, await md.inputValue())
  assert.equal(info.platform, 'red')
  assert.ok(info.background)
  assert.equal(info.directory, undefined)
  assert.equal(info.myArticles, undefined)
  assert.deepEqual(Buffer.from(archive[info.background]), png)
  await page.locator('.save-status').filter({ hasText: '已保存' }).waitFor()
  await md.fill('第二版测试内容')
  await page.getByTitle('保存草稿 Ctrl+S').click()
  await page.locator('.save-status').filter({ hasText: '已保存' }).waitFor()
  await page.reload()
  await click('草稿箱')
  await page.getByLabel('搜索草稿').fill('第二版测试内容')
  await page.locator('.draft-box .entry').waitFor()
  await page.getByTitle('历史版本').click()
  await click('恢复此版本')
  await page.locator('.draft-box').waitFor({ state: 'hidden' })
  assert.equal(await md.inputValue(), info.source)
  await page.locator('.thumbs img').first().waitFor({ state: 'attached' })
  await page.locator('.save-status').filter({ hasText: '未保存' }).waitFor()
  page.once('dialog', (dialog) => dialog.accept())
  await click('文件')
  await click('清空原稿')
  await page.locator('.blank').waitFor()
  const input = page.locator('.compose input[accept*=".mopai"]')
  await input.setInputFiles({
    name: '原稿.mopai',
    mimeType: 'application/octet-stream',
    buffer: bytes,
  })
  await page.locator('.save-status').filter({ hasText: '已保存' }).waitFor()
  assert.equal(await md.inputValue(), info.source)
  await page.keyboard.press('Control+1')
  await page.locator('.sheet img').waitFor()
  assert.equal(await page.locator('.sheet img').getAttribute('src'), data)
  await input.setInputFiles({
    name: '损坏.mopai',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('not an archive'),
  })
  await page
    .locator('.toast')
    .filter({ hasText: /草稿无法打开/ })
    .waitFor()
  assert.equal(await md.inputValue(), info.source)
  console.log(
    'Draft archive, version recovery, search and invalid input passed',
  )
  // Simulate the automatic timer without waiting 30 seconds per version.
  await page.evaluate(() => {
    const schedule = window.setInterval.bind(window)
    window.setInterval = (fn, delay, ...args) => {
      if (delay === 30000) window.triggerAutosave = fn
      return schedule(fn, delay, ...args)
    }
  })
  await click('草稿箱')
  const toggleAuto = page.locator('.draft-box input[type=checkbox]')
  assert.equal(await toggleAuto.isChecked(), false)
  await toggleAuto.check()
  await page.keyboard.press('Escape')
  for (let n = 1; n <= 11; n++) {
    await page.locator('.title').fill(`自动保存测试 ${n}`)
    await page.evaluate(() => window.triggerAutosave())
    await page
      .locator('.save-status')
      .filter({ hasText: '已存至草稿箱' })
      .waitFor()
  }
  await page.reload()
  await click('查看草稿箱')
  await page.getByLabel('搜索草稿').fill('自动保存测试 11')
  await page.locator('.draft-box .item').getByTitle('历史版本').click()
  assert.equal(await page.locator('.draft-box .item').count(), 10)
  await click('打开')
  await page.locator('.draft-box').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('.title').inputValue(), '自动保存测试 11')
  assert.equal(await md.inputValue(), info.source)
  console.log('Auto-save, version limit and restart recovery passed')
  await testPreferences(browser)
  await testUpdates(browser)
  await testUpdates(browser, ['macos', 'aarch64', 'app'], 'macOS Apple Silicon')
  await testUpdates(browser, ['linux', 'x86_64', 'deb'], 'Linux x64 DEB')
  await testUpdates(browser, ['linux', 'aarch64', 'rpm'], 'Linux ARM64 RPM')
  await testWorkspace(browser)
  await testMaterials(browser, png, gif)
  await testWechat(browser, png)
  assert.deepEqual(errors, [])
  console.log(
    'Clipboard, roundtrip, pagination, image insertion, reload and privacy passed',
  )
} finally {
  await browser.close()
  await server.close()
}

async function testMaterials(browser, png, gif) {
  const p = await browser.newPage({ viewport: { width: 1100, height: 680 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (label) =>
    p
      .getByText(label, { exact: true })
      .filter({ visible: true })
      .first()
      .click()
  const button = (title) => p.getByTitle(title, { exact: true }).click()
  const open = () => button('图片与表情素材库')
  const dialog = p.locator('.library')
  const picker = dialog.locator('input[type=file][accept]')
  const markdown = p.locator('textarea')
  const set = [
    { name: '配图.png', mimeType: 'image/png', buffer: png },
    {
      name: '表情.gif',
      mimeType: 'image/gif',
      buffer: Buffer.from(gif, 'base64'),
    },
  ]
  await p.goto('http://127.0.0.1:4285')
  await p.locator('.tiptap').fill('前文')
  await p.keyboard.press('End')
  await open()
  await button('新建分类')
  await dialog.getByPlaceholder('分类名称').fill('测试素材')
  await click('确定')
  await dialog.locator('nav .current').filter({ hasText: '测试素材' }).waitFor()
  await picker.setInputFiles([...set, set[0]])
  await dialog
    .locator('.location')
    .filter({ hasText: '导入 2 张，重复 1 张' })
    .waitFor()
  await dialog.getByPlaceholder('搜索素材名称').fill('表情')
  await dialog.locator('.star').click()
  await click('收藏')
  await dialog.locator('.thumb').click()
  await p.locator('.tiptap img[data-inline=true]').waitFor()
  await p.keyboard.insertText('后文')
  await open()
  await click('最近使用')
  await dialog.getByText('表情.gif', { exact: true }).waitFor()
  await click('测试素材')
  await dialog.getByLabel('插入方式').selectOption('50')
  await dialog.getByText('配图.png', { exact: true }).click()
  const block = p.locator('.tiptap > img[src]').first()
  await block.click()
  const handle = p.locator('.resize-picture')
  await handle.waitFor()
  const box = await handle.boundingBox()
  await p.mouse.move(box.x + 6, box.y + 6)
  await p.mouse.down()
  await p.mouse.move(box.x + 32, box.y + 6, { steps: 3 })
  await p.mouse.up()
  assert.notEqual(await block.getAttribute('data-width'), '50%')
  await button('图片尺寸与描述')
  await click('80%')
  await button('图片右对齐')
  await p.getByLabel('图片圆角', { exact: true }).press('Home')
  await p.getByLabel('图片圆角', { exact: true }).press('ArrowRight')
  await p.getByPlaceholder('图片描述', { exact: true }).fill('插图说明')
  await click('Markdown')
  const source = await markdown.inputValue()
  assert.match(
    source,
    /前文!\[表情\]\(images\/表情.gif\)\{width=24px inline\}后文/,
  )
  assert.match(
    source,
    /!\[插图说明\]\(images\/配图.png\)\{width=80% align=right radius=1\}/,
  )
  await markdown.fill(source + '\n\n编辑后')
  await click('富文本')
  await p.locator('.sheet img[alt="插图说明"]').waitFor()
  assert.equal(await block.getAttribute('data-width'), '80%')
  assert.equal(await block.getAttribute('data-radius'), '1')
  await p.keyboard.press('Control+2')
  await p.locator('.thumbs img').nth(1).waitFor({ state: 'attached' })
  const pending = p.waitForEvent('download')
  await p.keyboard.press('Control+s')
  const bytes = await readFile(await (await pending).path())
  await p.locator('.save-status').filter({ hasText: '已保存' }).waitFor()
  await p.reload()
  await open()
  await click('测试素材')
  await click('批量管理')
  await click('全选本页')
  p.once('dialog', (d) => d.accept())
  await click('删除')
  await dialog.locator('.empty').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('.compose input[accept*=".mopai"]').setInputFiles({
    name: '文章.mopai',
    mimeType: 'application/octet-stream',
    buffer: bytes,
  })
  await p.locator('.thumbs img').nth(1).waitFor({ state: 'attached' })
  assert.equal(
    await p.locator('.tiptap img[data-inline=true]').getAttribute('src'),
    'data:image/gif;base64,' + gif,
  )
  await p.locator('.attachments .summary button').first().click()
  await p.locator('.strip').getByTitle('配图.png').click()
  await button('再次插入')
  await p.locator('.tiptap > img[src]').nth(1).waitFor()
  await p.locator('.strip').getByTitle('表情.gif').click()
  await button('删除第一处引用')
  p.once('dialog', (d) => d.accept())
  await click('清理未使用')
  assert.equal(await p.locator('.strip img').count(), 1)
  await button('收藏附件')
  await p.locator('.toast').filter({ hasText: '已加入素材库收藏' }).waitFor()
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'Materials, attachment actions, inline GIF, image controls and draft independence passed',
  )
}

async function testWechat(browser, png) {
  const p = await browser.newPage({
    viewport: { width: 1100, height: 680 },
    colorScheme: 'dark',
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  // Tauri adds a nonce to the startup style and CSP when serving packaged HTML.
  const config = JSON.parse(
    (await readFile('src-tauri/tauri.conf.json', 'utf8')).replace(
      /^\uFEFF/,
      '',
    ),
  )
  const releaseNonce = '1234567890'
  const policy = config.app.security.csp.replace(
    /style-src\s+[^;]+/,
    `$& 'nonce-${releaseNonce}'`,
  )
  await p.route('http://127.0.0.1:4285/', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': policy },
      body: (await response.text()).replace(
        '<style>',
        `<style nonce="${releaseNonce}">`,
      ),
    })
  })
  await p.goto('http://127.0.0.1:4285')
  await p.locator('.presets .mini > section').first().waitFor()
  assert.ok(
    await p.locator('style[data-tiptap-style]').evaluate((el) => !!el.sheet),
  )
  const samples = await p
    .locator('.presets .mini > section')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).paddingLeft))
  assert.deepEqual(samples, Array(8).fill('13px'))
  const tab = (name) =>
    p.locator('.tabs').getByText(name, { exact: true }).click()
  const panel = p.locator('.settings')
  const sheet = p.locator('.sheet')
  const title = (name) => p.getByTitle(name, { exact: true }).click()
  const choose = async (group, value) => {
    const button = panel.locator('.group-label').filter({ hasText: group })
    if ((await button.getAttribute('aria-expanded')) !== 'true')
      await button.click()
    await panel
      .getByRole('button', { name: `${group}：${value}`, exact: true })
      .click()
  }
  async function savePreset(kind) {
    await title(`保存${kind}预设`)
    const input = panel.getByPlaceholder(`${kind}预设名称`)
    await input.fill(`我的${kind}`)
    await input.press('Enter')
    await panel.getByTitle(`应用${kind}预设：我的${kind}`).waitFor()
  }
  const importFile = p.locator('.compose input[accept*=".mopai"]')
  const src =
    '# 排版测试\n\n## 第一节\n\n### 小节\n\n阅读 A+B `阅读`\n\n- 记录\n- 阅读\n\n1. 开始\n2. 结束\n\n> 阅读\n\n---\n\n```js\n阅读\n```\n\n![配图说明](data:image/png;base64,' +
    png.toString('base64') +
    ')'
  await importFile.setInputFiles({
    name: 'test.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(src),
  })
  await sheet.locator('img').waitFor()
  await panel.locator('.presets').getByText('知识蓝').click()
  assert.match(await sheet.innerText(), /步骤 1/)
  await panel.locator('.presets').getByText('松林绿').click()
  assert.doesNotMatch(await sheet.innerText(), /步骤 1/)
  assert.match(await sheet.innerText(), /配图说明/)
  await panel.locator('.presets').getByText('微信经典').click()
  await tab('文案')
  await panel.getByLabel('作者名称').fill('作者 <b>乙</b>')
  await panel.getByLabel('一句话简介').fill('分享写作工具')
  await panel.getByLabel('封面副标题').fill('封面测试')
  await panel.getByLabel('结尾互动文案').fill('留言分享')
  await panel.locator('input[type=file]').setInputFiles('public/mark.png')
  await sheet.locator('img').nth(1).waitFor()
  await savePreset('文案')
  await panel.getByLabel('作者名称').fill('覆盖测试')
  await title('应用文案预设：我的文案')
  assert.match(await sheet.innerText(), /作者 <b>乙<\/b>/)
  await tab('组件')
  for (const [group, choice] of [
    ['封面信息卡', '杂志'],
    ['文章目录', '时间轴'],
    ['章节标题', '编号'],
    ['二级标题', '短线'],
    ['引用样式', '便签'],
    ['分隔线', '双线'],
    ['无序列表', '勾选清单'],
    ['有序列表', '步骤导轨'],
    ['图片样式', '图注'],
    ['代码块', '终端'],
    ['关键词强调', '荧光笔'],
    ['文章结尾', '作者卡片'],
  ])
    await choose(group, choice)
  assert.equal(await panel.getByLabel('文章结尾：渐变作者卡片').count(), 0)
  await choose('引用样式', '卡片')
  assert.equal(await panel.getByLabel('引用样式：渐变').count(), 0)
  const gradients = sheet.locator(
    ':scope > section > section[style*="linear-gradient"]',
  )
  assert.equal(await gradients.count(), 2)
  assert.equal((await gradients.first().innerText()).trim(), '阅读')
  for (const card of await gradients.all()) {
    const border = await card.evaluate((el) => el.style.borderWidth)
    assert.equal(border, '1px')
  }
  assert.match(
    await gradients.last().innerText(),
    /我是 作者 <b>乙<\/b>，分享写作工具/,
  )
  const before = await gradients
    .first()
    .evaluate((el) => el.style.backgroundImage)
  await savePreset('组件')
  await choose('文章结尾', '简约署名')
  assert.doesNotMatch(await sheet.innerText(), /ABOUT AUTHOR/)
  await choose('有序列表', '普通编号')
  assert.doesNotMatch(await sheet.innerText(), /步骤 1/)
  await title('应用组件预设：我的组件')
  for (const text of [
    '步骤 1',
    '✓',
    '配图说明',
    'TERMINAL',
    '留言分享',
    '文章导读',
  ])
    assert.ok((await sheet.innerText()).includes(text), text)
  await tab('细节设置')
  await panel.getByLabel('本篇关键词').fill('阅读，A+B，私有关键词')
  assert.equal(await sheet.locator('span[style*="ffed91"]').count(), 4)
  await tab('排版样式')
  await panel.getByLabel('换模板时只替换主题').check()
  await panel.locator('.presets button').nth(2).click()
  assert.match(await sheet.innerText(), /步骤 1/)
  const after = await gradients.evaluateAll((els) =>
    els.map((el) => el.style.backgroundImage),
  )
  assert.equal(after.length, 2)
  assert.notEqual(after[0], before)
  assert.equal(after[0], after[1])
  await panel.locator('summary').filter({ hasText: '文章背景' }).click()
  await panel.locator('.textures').getByText('网格').click()
  await panel.locator('summary').filter({ hasText: '主题预设' }).click()
  await savePreset('主题')
  await panel.locator('.textures').getByText('纯色').click()
  await title('应用主题预设：我的主题')
  assert.match(
    await sheet.locator(':scope > section').first().getAttribute('style'),
    /linear-gradient/,
  )
  await p.locator('.check').click()
  await p
    .locator('dialog[open]')
    .getByText(/可能过滤纹理/)
    .waitFor()
  await p.keyboard.press('Escape')
  await p.getByText('复制到公众号', { exact: true }).click()
  await p.locator('.busy').waitFor({ state: 'hidden' })
  const html = await p.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return (await item.getType('text/html')).text()
  })
  assert.match(html, /封面测试/)
  assert.match(html, /留言分享/)
  assert.match(html, /ABOUT AUTHOR/)
  assert.doesNotMatch(html, /<b>乙<\/b>/)
  for (const action of ['导出 HTML', '导出文章长图']) {
    await title('更多导出选项')
    const pending = p.waitForEvent('download')
    await p.locator('.menu').getByText(action, { exact: true }).click()
    const file = await readFile(await (await pending).path())
    if (action === '导出 HTML') {
      assert.match(file.toString(), /封面测试/)
      assert.match(file.toString(), /linear-gradient/)
      assert.match(file.toString(), /留言分享/)
      assert.match(file.toString(), /ABOUT AUTHOR/)
    } else {
      assert.equal(file.toString('ascii', 1, 4), 'PNG')
      assert.equal(file.readUInt32BE(16), 780)
    }
  }
  await p.waitForFunction(() =>
    localStorage.getItem('mopai.settings')?.includes('我的主题'),
  )
  assert.doesNotMatch(
    await p.evaluate(() => localStorage.getItem('mopai.settings')),
    /私有关键词|排版测试|data:image/,
  )
  const download = p.waitForEvent('download')
  await p.keyboard.press('Control+s')
  const buffer = await readFile(await (await download).path())
  const archive = unzipSync(buffer)
  const draft = JSON.parse(strFromU8(archive['document.json']))
  assert.deepEqual(Buffer.from(archive[draft.coverImage]), png)
  assert.equal(draft.wechat.ordered, '步骤导轨')
  assert.equal(draft.wechat.quote, '卡片')
  assert.equal(draft.wechat.ending, '作者卡片')
  assert.equal(draft.copy.subtitle, '封面测试')
  await p.reload()
  await importFile.setInputFiles({
    name: 'test.mopai',
    mimeType: 'application/octet-stream',
    buffer,
  })
  await sheet.getByText('封面测试').waitFor()
  await sheet.getByText('ABOUT AUTHOR').waitFor()
  assert.equal(await sheet.locator('img').count(), 2)
  assert.equal(await sheet.locator('span[style*="ffed91"]').count(), 4)
  await tab('组件')
  await title('应用组件预设：我的组件')
  await p.keyboard.press('Control+2')
  await p.getByText('发布文案', { exact: true }).click()
  assert.doesNotMatch(
    await p.locator('.caption').innerText(),
    /封面测试|留言分享/,
  )
  await p.reload()
  draft.wechat.quote = '渐变'
  draft.wechat.ending = '渐变作者卡片'
  draft.copy.subtitle = '旧版渐变草稿'
  archive['document.json'] = strToU8(JSON.stringify(draft))
  await importFile.setInputFiles({
    name: 'gradient.mopai',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(zipSync(archive, { level: 0 })),
  })
  await sheet.getByText('旧版渐变草稿').waitFor()
  assert.equal(await gradients.count(), 2)
  await p.reload()
  const legacy = {
    version: 1,
    mode: 'rich',
    platform: 'wechat',
    title: '旧文章',
    doc: {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: '旧正文' }] },
      ],
    },
    red: draft.red,
    wechat: {
      index: 0,
      ink: '#222222',
      paper: '#ffffff',
      accent: '#326bd2',
      heading: '色块',
      quote: '引号',
      divider: '短线',
      signature: '旧署名',
    },
  }
  await importFile.setInputFiles({
    name: 'v1.mopai',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(
      zipSync(
        { 'document.json': strToU8(JSON.stringify(legacy)) },
        { level: 0 },
      ),
    ),
  })
  await sheet.getByText('旧署名').waitFor()
  assert.match(await sheet.innerText(), /旧正文/)
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'WeChat components, independent presets, cover, keyword isolation, clipboard and v1 drafts passed',
  )
}

async function testWorkspace(browser) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  const button = (title) => p.getByTitle(title, { exact: true }).click()
  await p.goto('http://127.0.0.1:4285')
  const rich = p.locator('.tiptap'),
    md = p.locator('.compose textarea')
  await rich.waitFor()
  assert.equal(
    await p.getByLabel('同步滚动', { exact: true }).inputValue(),
    'both',
  )
  assert.deepEqual(
    await p
      .locator('main > .pane')
      .evaluateAll((panes) => panes.map((el) => el.clientWidth)),
    [600, 500, 338],
  )
  await rich.click()
  await p.keyboard.insertText('试写内容')
  await button('撤销')
  assert.equal(await rich.textContent(), '')
  await button('重做')
  assert.equal(await rich.textContent(), '试写内容')
  await p.locator('.compose .seg').getByText('Markdown').click()
  await md.press('Control+End')
  await p.keyboard.insertText('加字')
  await button('撤销')
  assert.equal(await md.inputValue(), '试写内容')
  await button('重做')
  assert.equal(await md.inputValue(), '试写内容加字')
  await md.fill(
    Array.from(
      { length: 30 },
      (_, i) => `## 章节${i}\n\n${'测试正文。'.repeat(8)}`,
    ).join('\n\n'),
  )
  await p.getByLabel('文章大纲').click()
  await p.locator('.foot .flyout').getByText('章节15', { exact: true }).click()
  await p.waitForFunction(
    () => document.querySelector('.stage').scrollTop > 500,
  )
  await button('预览返回顶部')
  await p.waitForFunction(
    () => document.querySelector('.compose textarea').scrollTop === 0,
  )
  const splitter = p.getByRole('separator', { name: '原稿宽度' })
  await splitter.press('ArrowLeft')
  assert.ok((await p.locator('.compose').boundingBox()).width < 600)
  await splitter.dblclick()
  assert.equal((await p.locator('.compose').boundingBox()).width, 600)
  await p.setViewportSize({ width: 1100, height: 680 })
  await p.locator('.title').fill('很长的标题'.repeat(20))
  for (const device of ['手机预览', '电脑预览', '普通预览']) {
    await button(device)
    await p.waitForFunction(() =>
      ['.stage', '.tools', '.zoom', '.settings'].every((sel) => {
        const el = document.querySelector(sel)
        return el.scrollWidth <= el.clientWidth + 1
      }),
    )
  }
  assert.ok(
    await p.evaluate(
      () =>
        document.querySelector('.filename').getBoundingClientRect().left >
        document.querySelector('.filetools').getBoundingClientRect().right,
    ),
  )
  await p.keyboard.press('Control+2')
  await button('图卡网格')
  const picked = p.locator('.card-grid button').nth(2)
  const expected = await picked.locator('[data-body]').textContent()
  await picked.click()
  assert.equal(
    await p.locator('.sheet.card [data-body]').textContent(),
    expected,
  )
  await button('适应高度')
  await p.waitForFunction(() => {
    const el = document.querySelector('.stage')
    return el.scrollHeight <= el.clientHeight + 1
  })
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'Editor undo/redo, outline, default reverse sync, responsive layout and device/card preview passed',
  )
}

async function testPreferences(browser) {
  const p = await browser.newPage({ viewport: { width: 1100, height: 680 } })
  p.setDefaultTimeout(5000)
  await p.goto('http://127.0.0.1:4285')
  await p.locator('.tiptap').waitFor()
  const dialog = p.getByRole('dialog', { name: '偏好设置' })
  const tab = (name) => dialog.getByRole('tab', { name })
  await p.getByRole('separator', { name: '原稿宽度' }).press('ArrowLeft')
  await p.keyboard.press('Control+,')
  assert.equal(
    await dialog.getByRole('tab', { selected: true }).innerText(),
    '通用设置',
  )
  await dialog.getByText('恢复默认宽度').click()
  assert.equal((await p.locator('.compose').boundingBox()).width, 385)
  await dialog.getByText('深色', { exact: true }).click()
  await p.locator('.app.dark').waitFor()
  await tab('通用设置').press('ArrowDown')
  await dialog.getByLabel('预览背景').selectOption('暖白')
  await dialog.getByLabel('公众号预览模式').selectOption('phone')
  await dialog.getByLabel('公众号同步滚动').selectOption('follow')
  await tab('草稿与保存').click()
  const interval = dialog.getByLabel('保存间隔')
  assert.ok(await interval.isDisabled())
  await dialog.getByLabel('自动保存到草稿箱').check()
  await interval.selectOption('60')
  await tab('草稿与保存').press('End')
  await dialog.getByRole('tabpanel', { name: '关于与更新' }).waitFor()
  await dialog.getByText('下载桌面版', { exact: true }).waitFor()
  assert.equal((await dialog.boundingBox()).width, 880)
  assert.equal((await dialog.boundingBox()).height, 568)
  await tab('关于与更新').press('ArrowUp')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await dialog.getByText(/无法导入/).waitFor()
  p.once('dialog', (d) => d.dismiss())
  await dialog.getByText('恢复默认配置', { exact: true }).click()
  const download = p.waitForEvent('download')
  await dialog.getByText('导出配置').click()
  const backup = JSON.parse(
    await readFile(await (await download).path(), 'utf8'),
  )
  assert.equal(backup.autoSave, true)
  assert.equal(backup.saveInterval, 60)
  assert.equal(backup.scrollSync, 'follow')
  await tab('配置管理').press('Home')
  await dialog.getByRole('tabpanel', { name: '通用设置' }).waitFor()
  await p.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('mopai.settings'))?.saveInterval === 60,
  )
  await p.reload()
  await p.locator('.app.dark .preview[data-tone="暖白"]').waitFor()
  assert.equal(
    await p.getByLabel('同步滚动', { exact: true }).inputValue(),
    'follow',
  )
  assert.equal(
    await p
      .getByTitle('手机预览', { exact: true })
      .getAttribute('aria-pressed'),
    'true',
  )
  await p.close()
  console.log('Preferences navigation, layout, backup and persistence passed')
}

// Exercise the shipped UI and JS plugin with an isolated desktop IPC boundary.
async function testUpdates(
  browser,
  info = ['windows', 'x86_64', 'nsis'],
  label = 'Windows x64',
) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(6000)
  await p.addInitScript((info) => {
    Object.defineProperty(navigator, 'platform', {
      value: { macos: 'MacIntel', linux: 'Linux x86_64', windows: 'Win32' }[
        info[0]
      ],
    })
    window.isTauri = true
    const state = (window.fixture = {
      installed: info[0] !== 'windows',
      restarts: 0,
      failInstall: info[0] === 'linux',
      offline: false,
      badSignature: false,
      confirm: false,
      installs: 0,
      checks: 0,
      settings: { version: 1 },
    })
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      transformCallback: () => 1,
      async invoke(cmd, args) {
        switch (cmd) {
          case 'plugin:store|load':
            return 5
          case 'plugin:store|get':
            return [state.settings, true]
          case 'plugin:store|set':
            state.settings = args.value
            return
          case 'desktop_info':
            return info
          case 'installed_copy':
            return state.installed
          case 'plugin:updater|check':
            state.checks++
            if (state.offline) throw Error('offline')
            return {
              rid: 6,
              version: '1.2.3',
              body: '新的排版工具',
              date: '2026-12-21T00:00:00Z',
            }
          case 'plugin:updater|download':
            if (state.badSignature) throw Error('Invalid signature')
            return 7
          case 'plugin:dialog|message':
            return state.confirm ? args.buttons.OkCancelCustom[0] : '取消'
          case 'plugin:dialog|save':
            return null
          case 'plugin:updater|install':
            state.installs++
            if (state.failInstall) throw Error('authorization failed')
            return
          case 'restart_after_update':
            state.restarts++
            return
        }
      },
    }
  }, info)
  await p.goto('http://127.0.0.1:4285')
  await p.locator('.tiptap').waitFor()
  const click = async (name) =>
    p.getByRole('button', { name, exact: true }).click()
  if (info[0] !== 'windows') {
    const mac = info[0] === 'macos'
    assert.equal(await p.locator('header .window').count(), 0)
    await p.getByTitle(mac ? '保存草稿 ⌘+S' : '保存草稿 Ctrl+S').waitFor()
    await p.keyboard.press(mac ? 'Meta+,' : 'Control+,')
    await p.getByRole('tab', { name: '关于与更新' }).click()
    await p.getByText(new RegExp(label)).waitFor()
    await click('检查更新')
    await click('下载更新')
    await p.evaluate(() => {
      window.fixture.confirm = true
    })
    if (!mac) {
      await p.getByText(/可能需要系统管理员授权/).waitFor()
      await click('安装并重启')
      await p.getByText(/请检查安装权限/).waitFor()
      assert.equal(await p.evaluate(() => window.fixture.restarts), 0)
      await p.evaluate(() => {
        window.fixture.failInstall = false
      })
    }
    await click('安装并重启')
    await p.waitForFunction(() => window.fixture.restarts === 1)
    assert.equal(await p.evaluate(() => window.fixture.installs), mac ? 1 : 2)
    await p.close()
    console.log(`${label}: shortcuts, update and restart IPC passed`)
    return
  }
  await p.locator('.tiptap').fill('保留我的未保存原稿')
  await click('查看更新')
  await p.getByText(new RegExp(label)).waitFor()
  await p.getByText(/请从发布页下载/).waitFor()
  assert.equal(await p.getByRole('button', { name: '下载更新' }).count(), 0)
  await click('跳过此版本')
  await p.waitForFunction(
    () => window.fixture.settings.skippedUpdate === '1.2.3',
  )
  await p.getByLabel('启动时自动检查更新').uncheck()
  await p.waitForFunction(
    () => window.fixture.settings.autoCheckUpdates === false,
  )
  await p.evaluate(() => {
    window.fixture.offline = true
  })
  await click('检查更新')
  await p.getByText(/无法获取更新信息/).waitFor()
  await p.evaluate(() =>
    Object.assign(window.fixture, {
      offline: false,
      installed: true,
      badSignature: true,
    }),
  )
  await click('检查更新')
  await click('下载更新')
  await p.getByText(/已阻止安装/).waitFor()
  await p.evaluate(() => {
    window.fixture.badSignature = false
  })
  await click('下载更新')
  await click('保存并安装')
  await p.evaluate(() => {
    window.fixture.confirm = true
  })
  await click('保存并安装')
  await p.getByText(/未保存原稿，已取消安装/).waitFor()
  assert.equal(await p.evaluate(() => window.fixture.installs), 0)
  assert.equal(await p.locator('.tiptap').innerText(), '保留我的未保存原稿')
  await p.close()
  console.log(
    'Updater: manual fallback, skip, offline, signature and cancelled save passed',
  )
}
