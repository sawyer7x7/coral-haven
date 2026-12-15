// Keep local builds reproducible and omit profiles, backups and dependencies.
// The two optional servers use Node's standard library.
import { readFile, writeFile, rename, chmod } from 'node:fs/promises'
import { zipSync, unzipSync } from 'fflate'
import { shortcuts } from './shortcuts.mjs'
import { strict as assert } from 'node:assert'
const root = new URL('../', import.meta.url)
export const content = shortcuts('Coral-Haven.html')
content['Coral-Haven.html'] = await readFile(new URL('index.html', root))
for (const name of [
  'scripts/server.mjs',
  'scripts/desktop.mjs',
  'scripts/offline.js',
  'assets/icon192.png',
  'assets/icon512.png',
  'assets/mask512.png',
  'Quick start.txt'
])
  content[name] = await readFile(new URL(name, root))
const portable = zipSync({ 'Coral Haven': content }, { level: 8, mtime: new Date(2026, 0, 1) })
const files = unzipSync(portable)
for (const [name, bytes] of Object.entries(content))
  assert(Buffer.from(files['Coral Haven/' + name]).equals(Buffer.from(bytes)), name)
const file = new URL('Coral-Haven-Play.zip', root)
const temp = new URL('.preview-portable-' + process.pid + '.tmp', root)
await writeFile(temp, portable)
await chmod(temp, 0o644)
await rename(temp, file)
console.log('Portable kit verified', Object.keys(content).length, 'files', portable.length, 'bytes')
