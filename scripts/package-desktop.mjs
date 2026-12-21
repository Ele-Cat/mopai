import { createHash, randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const prefix = `Mopai-${version}`
const base = `https://github.com/Ele-Cat/mopai/releases/download/v${version}`
const output = 'src-tauri/target/distribution'
const [mode, system, arch] = process.argv.slice(2)
const platforms = ['windows', 'darwin', 'linux']
const cpus = ['x64', 'arm64']
function packages(os, cpu) {
  const intel = cpu === 'x64'
  const machine = intel ? 'x86_64' : 'aarch64'
  const target = `${os}-${machine}`
  switch (os) {
    case 'windows':
      return [
        {
          target,
          name: `${prefix}-Windows-${cpu}-Setup.exe`,
          source: 'nsis',
          ext: '-setup.exe',
        },
      ]
    case 'darwin':
      return [
        { name: `${prefix}-macOS-${cpu}.dmg`, source: 'dmg', ext: '.dmg' },
        {
          target,
          name: `${prefix}-macOS-${cpu}.app.tar.gz`,
          source: 'macos',
          ext: '.app.tar.gz',
        },
      ]
    case 'linux':
      return [
        {
          target: `${target}-deb`,
          name: `${prefix}-Linux-${intel ? 'amd64' : cpu}.deb`,
          source: 'deb',
          ext: '.deb',
        },
        {
          target: `${target}-rpm`,
          name: `${prefix}-Linux-${machine}.rpm`,
          source: 'rpm',
          ext: '.rpm',
        },
      ]
  }
}
const all = platforms.flatMap((os) => cpus.flatMap((cpu) => packages(os, cpu)))
function collect() {
  assert(platforms.includes(system) && cpus.includes(arch))
  const triple = process.env.RUST_TARGET || ''
  const release = join('src-tauri/target', triple, 'release')
  const bundle = join(release, 'bundle')
  const run = (cmd, ...args) =>
    execFileSync(cmd, args, { encoding: 'utf8' }).trim()
  if (system === 'darwin') {
    const app = join(bundle, 'macos', 'Mopai.app')
    run('codesign', '--verify', '--deep', '--strict', app)
    assert.equal(
      run('lipo', '-archs', join(app, 'Contents/MacOS/mopai')),
      arch === 'x64' ? 'x86_64' : 'arm64',
    )
    assert.equal(
      run(
        'plutil',
        '-extract',
        'CFBundleShortVersionString',
        'raw',
        '-o',
        '-',
        join(app, 'Contents/Info.plist'),
      ),
      version,
    )
    run(
      'tar',
      '-czf',
      join(bundle, 'macos', 'Mopai.app.tar.gz'),
      '-C',
      join(bundle, 'macos'),
      'Mopai.app',
    )
  } else if (system === 'windows') {
    const pe = readFileSync(join(release, 'mopai.exe'))
    assert.equal(
      pe.readUInt16LE(pe.readUInt32LE(0x3c) + 4),
      arch === 'x64' ? 0x8664 : 0xaa64,
    )
  }
  mkdirSync(output, { recursive: true })
  for (const { name, source, ext } of packages(system, arch)) {
    const dir = join(bundle, source)
    const matches = readdirSync(dir).filter(
      (f) => f.endsWith(ext) && (ext === '.app.tar.gz' || f.includes(version)),
    )
    assert.equal(matches.length, 1, `Expected one ${ext}: ${matches}`)
    const path = join(dir, matches[0])
    if (source === 'deb') {
      assert.equal(
        run('dpkg-deb', '-f', path, 'Architecture'),
        arch === 'x64' ? 'amd64' : 'arm64',
      )
      assert.equal(run('dpkg-deb', '-f', path, 'Version'), version)
    } else if (source === 'rpm') {
      assert.equal(
        run('rpm', '-qp', '--qf', '%{VERSION}:%{ARCH}', path),
        `${version}:${arch === 'x64' ? 'x86_64' : 'aarch64'}`,
      )
    } else if (source === 'dmg') run('hdiutil', 'verify', path)
    copyFileSync(path, join(output, name))
    console.log(name)
  }
}
function sign() {
  // Sign only final bytes, after package renaming; never pass secrets to a build job.
  const production = mode === 'release'
  if (production) {
    assert.equal(process.env.GITHUB_REF, `refs/tags/v${version}`)
    assert.equal(process.env.GITHUB_EVENT_NAME, 'push')
    assert(
      process.env.TAURI_SIGNING_PRIVATE_KEY &&
        process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD,
    )
  }
  assert.deepEqual(readdirSync(output).sort(), all.map((x) => x.name).sort())
  const tmp = mkdtempSync(join(tmpdir(), 'mopai-sign-'))
  try {
    const env = { ...process.env }
    const signer = (...args) =>
      execFileSync(
        process.execPath,
        ['node_modules/@tauri-apps/cli/tauri.js', 'signer', ...args],
        { env, stdio: 'ignore' },
      )
    if (!production) {
      const key = join(tmp, 'test.key')
      const password = randomBytes(32).toString('hex')
      signer('generate', '--ci', '-p', password, '-w', key)
      env.TAURI_SIGNING_PRIVATE_KEY = readFileSync(key, 'utf8').trim()
      env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD = password
      copyFileSync(`${key}.pub`, join(output, 'TEST-ONLY.pub'))
    }
    const notesFile = `releases/${version}.md`
    const notes = existsSync(notesFile)
      ? readFileSync(notesFile, 'utf8').trim().replaceAll('\r\n', '\n')
      : `墨排 v${version} 已发布。`
    const manifest = {
      version,
      notes,
      pub_date: new Date().toISOString(),
      platforms: {},
    }
    for (const { name, target } of all) {
      if (!target) continue
      const path = join(output, name)
      signer('sign', '--app-version', version, path)
      const signature = readFileSync(`${path}.sig`, 'utf8').trim()
      assert(signature)
      manifest.platforms[target] = { signature, url: `${base}/${name}` }
    }
    assert.equal(Object.keys(manifest.platforms).length, 8)
    writeFileSync(
      join(output, 'latest.json'),
      JSON.stringify(manifest, null, 2) + '\n',
    )
    const link = (os, cpu, ext) => {
      const { name } = packages(os, cpu).find((f) => f.ext === ext)
      return `[${cpu === 'x64' ? 'x64' : 'ARM64'}](${base}/${name})`
    }
    const rows = [
      ['Windows · EXE', 'windows', '-setup.exe'],
      ['macOS · DMG', 'darwin', '.dmg'],
      ['Ubuntu / Debian · DEB', 'linux', '.deb'],
      ['Fedora · RPM', 'linux', '.rpm'],
    ]
    writeFileSync(
      'release-notes.md',
      `${notes}\n\n### 下载安装\n\n| 系统 | Intel / AMD | ARM / Apple 芯片 |\n| --- | --- | --- |\n${rows.map(([title, os, ext]) => `| ${title} | ${link(os, 'x64', ext)} | ${link(os, 'arm64', ext)} |`).join('\n')}\n\nMac 用户请将墨排拖入「应用程序」。本版采用本地签名，未经 Apple 公证。安装前请核对来源和 SHA256。其余签名、清单和 .app.tar.gz 文件供自动更新使用。\n`,
    )
    const lines = readdirSync(output)
      .sort()
      .map(
        (name) =>
          createHash('sha256')
            .update(readFileSync(join(output, name)))
            .digest('hex') +
          '  ' +
          name,
      )
    writeFileSync(join(output, 'SHA256SUMS.txt'), lines.join('\n') + '\n')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
if (mode === 'collect') collect()
else if (mode === 'test' || mode === 'release') sign()
else throw Error('Expected collect, test or release')
