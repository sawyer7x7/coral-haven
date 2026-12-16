// Build a clean source archive from project files. Include the offline
// game, the images in the guide, the test suite and the original sample
// data. Exclude dependencies, desktop exports and local work directories.
import { readFile, readdir, writeFile, rename, chmod } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { zipSync, unzipSync } from 'fflate'
import { strict as assert } from 'node:assert'
import { shortcuts } from './shortcuts.mjs'
const root = fileURLToPath(new URL('..', import.meta.url))
const names = [
  '.gitignore',
  '.prettierrc.json',
  'README.md',
  'Quick start.txt',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'index.html'
]
for (const [folder, pattern] of [
  ['src', /\.(?:ts|html|css)$/],
  ['assets', /\.(?:json|png|svg|mp3)$/],
  ['scripts', /\.(?:mjs|js|html)$/],
  ['tests', /\.mjs$/]
]) {
  const entries = await readdir(root + '/' + folder, { withFileTypes: true })
  for (const item of entries) {
    if (!item.isFile() || !pattern.test(item.name) || item.name.startsWith('.')) continue
    names.push(folder + '/' + item.name)
  }
}
for (const file of await readdir(root)) {
  if (/^Coral-Haven(?:-[a-zA-Z0-9]+)*\.png$/.test(file)) names.push(file)
}
const source = shortcuts('index.html')
const parent = 'Coral Haven'
for (const name of names.sort()) source[name] = await readFile(root + '/' + name)
for (const [, href] of source['README.md'].toString().matchAll(/\]\(([^)]+)\)/g)) {
  if (!/^https?:/.test(href)) assert(decodeURIComponent(href) in source, 'Missing guide link ' + href)
}
assert(!source['index.html'].toString().includes('<!--SCRIPT-->'))
const bundle = zipSync({ [parent]: source }, { level: 5, mtime: new Date(2026, 0, 1) })
const entries = unzipSync(bundle)
for (const [name, bytes] of Object.entries(source)) {
  const packed = entries[parent + '/' + name]
  assert(packed && bytes.equals(Buffer.from(packed)), name)
}
const destination = root + '/Coral-Haven-source.zip'
const temporary = root + '/.preview-source-' + process.pid + '.tmp'
await writeFile(temporary, bundle)
await chmod(temporary, 0o644)
await rename(temporary, destination)
console.log('Verified source archive', Object.keys(source).length, 'files,', bundle.length, 'bytes')
