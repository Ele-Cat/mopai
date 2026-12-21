import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zipSync } from 'fflate'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const release = 'src-tauri/target/release'
const output = 'src-tauri/target/distribution'
const name = `Mopai-${version}-Windows-x64`
const installer = readFileSync(
  `${release}/bundle/nsis/Mopai_${version}_x64-setup.exe`,
)
const app = readFileSync(`${release}/mopai.exe`)
const portable = zipSync({ 'mopai.exe': app })
mkdirSync(output, { recursive: true })
const checksums = []
for (const [filename, bytes] of [
  [`${name}-Setup.exe`, installer],
  [`${name}-Portable.zip`, portable],
]) {
  writeFileSync(`${output}/${filename}`, bytes)
  const digest = createHash('sha256').update(bytes).digest('hex')
  checksums.push(`${digest}  ${filename}`)
}
writeFileSync(`${output}/SHA256SUMS.txt`, checksums.join('\n') + '\n')
console.log(checksums.join('\n'))
