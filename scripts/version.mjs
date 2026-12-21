import { readFileSync, writeFileSync } from 'node:fs'

// Only edit the app's version entries. Preserve whitespace and dependency versions.
const files = new Map()
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const current = pkg.version
const command = process.argv[2] ?? 'check'
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(current)) {
  throw new Error(`Expected a stable version, got ${current}`)
}
const parts = current.split('.').map(Number)
if (command !== 'check') {
  const index = ['major', 'minor', 'patch'].indexOf(command)
  if (index < 0) throw new Error('Use check, major, minor or patch')
  parts[index]++
  parts.fill(0, index + 1)
}
const next = parts.join('.')
const tag = process.env.RELEASE_TAG
if (tag && tag !== `v${current}`) {
  throw new Error(`Tag ${tag} does not match v${current}`)
}
function entry(path, pattern) {
  const source = files.get(path) ?? readFileSync(path, 'utf8')
  const match = pattern.exec(source)
  if (!match || match[2] !== current) {
    throw new Error(
      `${path}: expected ${current}, found ${match?.[2] ?? 'no version'}`,
    )
  }
  files.set(
    path,
    source.replace(pattern, (_, prefix) => prefix + next),
  )
}
for (const path of [
  'package.json',
  'package-lock.json',
  'src-tauri/tauri.conf.json',
]) {
  entry(path, /^(  "version":\s*")([^"]+)/m)
}
entry(
  'package-lock.json',
  /("packages":\s*\{\s*"":\s*\{[^{}]*?"version":\s*")([^"]+)/,
)
entry('src-tauri/Cargo.toml', /(^\[package\][^[]*?^version\s*=\s*")([^"]+)/m)
entry('src-tauri/Cargo.lock', /(^name = "mopai"\r?\nversion = ")([^"]+)/m)
entry('installer.nsi', /(^!define APP_VERSION ")([^"]+)/m)
if (command !== 'check') {
  for (const [path, text] of files) writeFileSync(path, text)
}
console.log(`Mopai v${next}`)
