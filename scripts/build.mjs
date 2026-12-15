import { build } from 'esbuild'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFile(root + '/' + path, 'utf8')
export async function bundle() {
  const worker = await build({
    entryPoints: [root + '/src/terrain-worker.ts'],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
    legalComments: 'none'
  })
  const [css, html, emblem, ...licenses] = await Promise.all([
    build({
      entryPoints: [root + '/src/style.css'],
      bundle: true,
      minify: true,
      write: false,
      loader: { '.woff2': 'dataurl' },
      legalComments: 'none'
    }),
    read('src/template.html'),
    readFile(root + '/assets/icon192.png'),
    ...[
      'three/LICENSE',
      'fflate/LICENSE',
      '@fontsource/pixelify-sans/LICENSE',
      '@fontsource/jersey-10/LICENSE'
    ].map((path) => read('node_modules/' + path))
  ])
  // Only the static wrapper is duplicated. The loaded script and stylesheet
  // fill these slots on demand so a hosted game can save itself offline.
  // No fetch, rendered markup, browser storage or location is involved.
  const document = html
    .replace('EMBLEM_DATA', () => Buffer.from(emblem).toString('base64'))
    .replace('<!--LICENSES-->', () => '<!--\n' + licenses.join('\n\n') + '\n-->')
    .replaceAll('\r\n', '\n')
  const [before, body, after] = document.split(/<!--(?:STYLES|SCRIPT)-->/)
  const wrapper = [before + '<style id="reef-skin">', '</style>' + body + '<script>', '</script>' + after]
  const js = await build({
    entryPoints: [root + '/src/main.ts'],
    define: {
      WORKER_TERRAIN: JSON.stringify(worker.outputFiles[0].text),
      OFFLINE_FRAME: JSON.stringify(wrapper)
    },
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
    legalComments: 'none'
  })
  const page = wrapper[0] + css.outputFiles[0].text + wrapper[1] + js.outputFiles[0].text + wrapper[2]
  const temporary = root + '/.preview-' + process.pid + '.tmp'
  await writeFile(temporary, page)
  await rename(temporary, root + '/index.html')
  console.log('Built index.html (' + (Buffer.byteLength(page) / 1e6).toFixed(2) + ' MB)')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await bundle()
