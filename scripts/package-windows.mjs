import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { zipSync } from 'fflate'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const release = 'src-tauri/target/release'
const output = 'src-tauri/target/distribution'
const name = `Mopai-${version}-Windows-x64`
const source = `${release}/bundle/nsis/Mopai_${version}_x64-setup.exe`
const filename = `${name}-Setup.exe`
const files = new Map([
  [filename, readFileSync(source)],
  [
    `${name}-Portable.zip`,
    zipSync({ 'mopai.exe': readFileSync(`${release}/mopai.exe`) }),
  ],
])
if (process.argv.includes('--signed')) {
  const signature = readFileSync(`${source}.sig`, 'utf8').trim()
  if (!signature) throw new Error('Missing updater signature')
  const changelog = `releases/${version}.md`
  const notes = existsSync(changelog)
    ? readFileSync(changelog, 'utf8').trim()
    : `墨排 v${version} 已发布，完整更新内容请查看更新日志。`
  const manifest = {
    version,
    notes,
    pub_date: new Date().toISOString(),
    platforms: {
      'windows-x86_64': {
        signature,
        url: `https://github.com/Ele-Cat/mopai/releases/download/v${version}/${filename}`,
      },
    },
  }
  files.set(`${filename}.sig`, Buffer.from(signature))
  files.set(
    'latest.json',
    Buffer.from(JSON.stringify(manifest, null, 2) + '\n'),
  )
}
mkdirSync(output, { recursive: true })
// Avoid mixing a previous release or its signed manifest into a manual build.
for (const old of readdirSync(output)) {
  if (
    /^(?:Mopai-\d+\.\d+\.\d+-Windows-x64-(?:Setup\.exe(?:\.sig)?|Portable\.zip)|latest\.json)$/.test(
      old,
    ) &&
    !files.has(old)
  ) {
    unlinkSync(`${output}/${old}`)
  }
}
const checksums = []
for (const [filename, bytes] of files) {
  writeFileSync(`${output}/${filename}`, bytes)
  const digest = createHash('sha256').update(bytes).digest('hex')
  checksums.push(`${digest}  ${filename}`)
}
writeFileSync(`${output}/SHA256SUMS.txt`, checksums.join('\n') + '\n')
console.log(checksums.join('\n'))
