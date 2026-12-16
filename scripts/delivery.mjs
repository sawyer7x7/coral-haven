// Serve a fixed set of release files. The primary ZIP is also embedded in
// the download page so a browser can save it without another HTTP request.
import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const files = new Map([
  ['Coral-Haven-Play.zip', 'Coral-Haven-Play.zip'],
  ['Coral-Haven-Desktop.zip', 'Coral-Haven-Desktop.zip'],
  ['Coral-Haven.html', 'Coral-Haven.html'],
  ['Coral-Haven-source.zip', 'Coral-Haven-source.zip'],
  ['Quick-start.txt', 'Quick start.txt'],
  ['Coral-Haven-soundtrack.zip', 'Coral-Haven-soundtrack.zip'],
  ['Changing-Skies.mp3', 'assets/Changing-Skies.mp3'],
  ['Tank-Themes.mp3', 'assets/Tank-Themes.mp3'],
  ['Coral-Haven-Six-Homes.zip', 'Coral-Haven-Six-Homes.zip']
])
const small = await readFile(new URL('Coral-Haven-Play.zip', root))
const desktop = await readFile(new URL('Coral-Haven-Desktop.zip', root))
const project = await readFile(new URL('Coral-Haven-source.zip', root))
const units = (size) =>
  size < 1000000 ? Math.round(size / 1000) + ' KB' : Number((size / 1000000).toFixed(2)) + ' MB'
const htmlBytes = (await stat(new URL('Coral-Haven.html', root))).size
const textBytes = (await stat(new URL('Quick start.txt', root))).size
const chunkSize = 768 * 1024
const hash = createHash('sha256').update(desktop).digest('hex')
const logo = await readFile(new URL('assets/emblem.svg', root), 'utf8')
async function album(name, label) {
  const file = await stat(new URL(name, root)).catch(() => null)
  return file
    ? `<a class="row" href="/download/${name}" download>${label}<span>ZIP · ${units(file.size)}</span></a>`
    : ''
}
async function listen(name, label) {
  const file = await stat(new URL('assets/' + name, root)).catch(() => null)
  return file
    ? `<figure><figcaption>${label}</figcaption><audio preload="none" controls aria-label="${label}" src="/${name}"></audio></figure>`
    : ''
}
const soundtrack = [
  await album('Coral-Haven-soundtrack.zip', 'Both albums · 11 tracks'),
  await album('Coral-Haven-Six-Homes.zip', 'Six Homes · 6 tracks'),
  await listen('Tank-Themes.mp3', 'A Morning Tour · Six tanks in 1:21'),
  await listen('Changing-Skies.mp3', 'Changing Skies · Five weather themes in 1:11')
].join('')
const page = Buffer.from(
  (await readFile(new URL('downloads.html', import.meta.url), 'utf8'))
    .replace('<!--EMBLEM-->', () => logo)
    .replace('<!--SOUNDTRACK-->', () => soundtrack)
    .replace('SMALL_LABEL', units(small.length))
    .replace('FULL_LABEL', units(desktop.length))
    .replace('PROJECT_LABEL', units(project.length))
    .replace('HTML_LABEL', units(htmlBytes))
    .replace('HELP_LABEL', units(textBytes))
    .replace('PROJECT_SIZE', String(project.length))
    .replace('PROJECT_DIGEST', createHash('sha256').update(project).digest('hex'))
    .replace('FULL_SIZE', String(desktop.length))
    .replace('FULL_DIGEST', hash)
    .replace('BLOCK_SIZE', String(chunkSize))
    .replace('INLINE_PACKAGE', () => small.toString('base64'))
)

export async function deliver(path, req, res) {
  const home = path === '/downloads' || path === '/downloads/'
  const part = path.match(/^\/downloads\/(part|project)\/(\d{1,3})$/)
  const key = path.replace(/^\/(?:downloads?\/)?/, '')
  if (!home && !files.has(key) && !part) return false
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return true
  }
  if (home) {
    res.writeHead(200, {
      ...headers,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': page.length
    })
    res.end(req.method === 'GET' ? page : undefined)
    return true
  }
  if (part) {
    const body = part[1] === 'project' ? project : desktop
    const start = Number(part[2]) * chunkSize
    if (start >= body.length) return false
    const data = body.subarray(start, start + chunkSize)
    res.writeHead(200, {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Length': data.length
    })
    res.end(req.method === 'GET' ? data : undefined)
    return true
  }
  const file = new URL(files.get(key), root)
  const size = (await stat(file).catch(() => null))?.size
  if (!size) return false
  const type = key.endsWith('.mp3')
    ? 'audio/mpeg'
    : key.endsWith('.zip')
      ? 'application/zip'
      : key.endsWith('.txt')
        ? 'text/plain; charset=utf-8'
        : 'application/octet-stream'
  const range = req.headers.range
  const span = range?.match(/^bytes=(\d+)-(\d*)$/)
  const start = span ? Number(span[1]) : 0
  const end = span?.[2] ? Math.min(size - 1, Number(span[2])) : size - 1
  if ((range && !span) || start > end) {
    res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
    return true
  }
  if (span) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size
  res.writeHead(span ? 206 : 200, {
    ...headers,
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Content-Type': type,
    'Content-Disposition': (type === 'audio/mpeg' ? 'inline' : 'attachment') + '; filename="' + key + '"'
  })
  if (req.method === 'HEAD') res.end()
  else await pipeline(createReadStream(file, { start, end }), res).catch(() => res.destroy())
  return true
}
