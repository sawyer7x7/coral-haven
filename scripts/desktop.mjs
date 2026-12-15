import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

export const scope = '/coral-haven/'
const read = (path) => readFile(new URL(path, import.meta.url))
const icons = [
  { src: 'icon192.png', sizes: '192x192', type: 'image/png' },
  { src: 'icon512.png', sizes: '512x512', type: 'image/png' },
  { src: 'mask512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
]
const manifest = JSON.stringify({
  id: scope,
  scope,
  start_url: scope,
  name: 'Coral Haven',
  short_name: 'Coral Haven',
  description: 'Raise a family and build six pixel-art lakeside aquariums for a second screen.',
  display: 'standalone',
  background_color: '#10242e',
  theme_color: '#183139',
  icons,
  categories: ['games', 'entertainment', 'personalization'],
  shortcuts: [
    { name: 'Watch aquarium', url: scope + '#watch', icons: [icons[0]] },
    { name: 'Sunroom', url: scope + '#room', icons: [icons[0]] },
    { name: 'Lantern Cove', url: scope + '#lantern', icons: [icons[0]] },
    { name: 'Willow Pond', url: scope + '#pond', icons: [icons[0]] }
  ]
})

// Read a complete edition at startup. A download or rebuild halfway
// through setup must never mix two editions in one offline cache.
export async function desktop(page) {
  if (!page) throw Error('Keep Coral-Haven.html or index.html beside the scripts folder.')
  const worker = await read('offline.js')
  const images = await Promise.all(icons.map((icon) => read('../assets/' + icon.src)))
  const hash = createHash('sha256')
  const link = '<link rel="manifest" href="manifest.webmanifest">'
  const shell = page.toString('utf8').replace('<head>', '<head>' + link)
  for (const bytes of [shell, worker, manifest, ...images]) hash.update(bytes)
  const build = hash.digest('hex').slice(0, 24)
  const html = shell.replace('<html lang="en">', '<html lang="en" data-desktop="' + build + '">')
  const files = new Map([
    [scope, [Buffer.from(html), 'text/html; charset=utf-8']],
    [scope + 'manifest.webmanifest', [Buffer.from(manifest), 'application/manifest+json; charset=utf-8']],
    [
      scope + 'worker.js',
      [Buffer.from(worker.toString('utf8').replace('__BUILD__', build)), 'text/javascript; charset=utf-8']
    ],
    ...icons.map((icon, i) => [scope + icon.src, [images[i], 'image/png']])
  ])
  return (path, req, res) => {
    if (req.headers.host !== '127.0.0.1:' + req.socket.localPort || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(403).end()
    } else if (path === '/' || path === scope.slice(0, -1)) {
      res.writeHead(302, { Location: scope + '?setup' }).end()
    } else if (!files.has(path)) {
      res.writeHead(404).end()
    } else {
      const [body, type] = files.get(path)
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
        'X-Coral-Build': build,
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Referrer-Policy': 'no-referrer'
      })
      res.end(body)
    }
  }
}
