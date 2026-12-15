import http from 'node:http'
import { existsSync, watch } from 'node:fs'
import { readFile } from 'node:fs/promises'
const developing = process.argv.includes('--watch')
if (developing) {
  const { bundle } = await import('./build.mjs')
  await bundle()
  let timer,
    queue = Promise.resolve()
  for (const directory of ['src', 'assets'])
    watch(directory, () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        queue = queue.then(bundle).catch(console.error)
      }, 150)
    })
}
const app = process.argv.includes('--app')
const local = app || process.argv.includes('--local')
const readGame = () =>
  readFile(new URL('../index.html', import.meta.url)).catch((error) =>
    local && error.code === 'ENOENT'
      ? readFile(new URL('../Coral-Haven.html', import.meta.url)).catch(() => null)
      : null
  )
const kit = app ? await import('./desktop.mjs') : null
const serveDesktop = kit ? await kit.desktop(await readGame()) : null
// Only offer the packaged releases when serving the prepared preview.
const releases =
  !local &&
  !developing &&
  [
    'Coral-Haven-Play.zip',
    'Coral-Haven-source.zip',
    'Coral-Haven-Desktop.zip',
    'Coral-Haven.html',
    'Quick start.txt'
  ].every((name) => existsSync(new URL('../' + name, import.meta.url)))
    ? await import('./delivery.mjs')
    : null
const host = local ? '127.0.0.1' : '0.0.0.0'
const port = process.env.PORT === '0' ? 0 : Number(process.env.PORT) || (local ? 8765 : 3000)
const server = http
  .createServer(async (req, res) => {
    const path = req.url.split('?')[0]
    if (serveDesktop) return serveDesktop(path, req, res)
    if (path !== '/' && path !== '/index.html') {
      if (releases && (await releases.deliver(path, req, res))) return
      res.writeHead(404)
      res.end()
      return
    }
    // A portable kit may ship the exact HTML under its desktop name.
    const page = await readGame()
    if (!page) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Keep index.html or Coral-Haven.html beside the scripts directory, then reload this page.')
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': page.length,
      'Cache-Control': 'no-store'
    })
    res.end(page)
  })
  .listen(port, host, () =>
    console.log(
      'Aquarium ready at http://127.0.0.1:' + server.address().port + (kit ? kit.scope + '?setup' : '/')
    )
  )
