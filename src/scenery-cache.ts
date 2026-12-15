import { renderTerrain, type Landscape, type TerrainPlan, type Shore } from './terrain.ts'
import type { Tank } from './tank.ts'
import { exhibited } from './exhibits.ts'
import { arrangement, paneWidth } from './panes.ts'
import { artHeight } from './coastline.ts'
import { clamp } from './math.ts'

// Bounded, shared, read-only pixel surfaces. Keep each display, its photo
// finder and its thumbnail from redrawing the same procedural scene.
declare const WORKER_TERRAIN: string
type Surface = { image: HTMLCanvasElement; shore: Shore }
const store = new Map<string, Surface>()
const maximum = 36 * 1024 * 1024
let bytes = 0
// The only still image that differs is the windmill. Its moving
// blades are painted over a bare hub on the two live displays.
const key = (p: TerrainPlan) => p.slice(0, 5).join(':') + (p[1] === 4 && p[2] && p[5] ? ':still' : '')
function keep({ plan, shore, data, height }: Landscape): Surface {
  const id = key(plan)
  const old = store.get(id)
  if (old) return old
  while (bytes + data.byteLength > maximum && store.size) {
    const [name, first] = store.entries().next().value!
    bytes -= first.image.width * first.image.height * 4
    store.delete(name)
  }
  const image = document.createElement('canvas')
  image.width = shore.w
  image.height = height
  image.getContext('2d', { alpha: false })!.putImageData(new ImageData(data, shore.w, height), 0, 0)
  bytes += data.byteLength
  const saved = { image, shore }
  store.set(id, saved)
  return saved
}
export function terrain(p: TerrainPlan) {
  const id = key(p),
    saved = store.get(id)
  if (!saved) return keep(renderTerrain(p))
  store.delete(id)
  store.set(id, saved)
  return saved
}
let worker: Worker | undefined
let queue: TerrainPlan[] = []
let busy = false
let unsupported = false
let last = ''
function end() {
  worker?.terminate()
  worker = undefined
  busy = false
}
function cancel() {
  unsupported = true
  queue = []
  end()
}
function next() {
  if (busy || unsupported) return
  while (queue.length && store.has(key(queue[0]))) queue.shift()
  const request = queue.shift()
  if (!request) {
    end()
    return
  }
  try {
    if (!worker) {
      const url = URL.createObjectURL(new Blob([WORKER_TERRAIN], { type: 'text/javascript' }))
      try {
        worker = new Worker(url, { name: 'Coral Haven scenery' })
      } finally {
        URL.revokeObjectURL(url)
      }
      worker.onmessage = ({ data }: MessageEvent<Landscape>) => {
        busy = false
        keep(data)
        next()
      }
      worker.onerror = (e) => {
        e.preventDefault()
        cancel()
      }
      worker.onmessageerror = cancel
    }
    busy = true
    worker.postMessage(request)
  } catch {
    // Rendering synchronously uses precisely the same pixels when a
    // browser does not support local workers.
    cancel()
  }
}
export function prepareViews(t: Tank) {
  const l = t.keeper.life
  if (!l?.natural || unsupported || typeof WORKER_TERRAIN !== 'string' || typeof Worker === 'undefined') return
  const wide = clamp(Math.round(artHeight * t.aspect), 190, 2180)
  const panes = arrangement(l.places.length, Math.max(1, innerWidth), Math.max(1, innerHeight))
  const signature =
    wide + ':' + l.places.map((_, i) => Number(l.project.includes(i)) + Number(exhibited(l, i)) * 2).join(',')
  if (signature === last) return
  last = signature
  const work: TerrainPlan[] = []
  for (let i = 0; i < 6; i++) {
    const built = l.project.includes(i),
      shown = exhibited(l, i)
    work.push([704, i, built, false, shown, true])
  }
  for (const [id, { w, h }] of panes.entries()) {
    work.push([paneWidth(w / h), id, l.project.includes(id), false, exhibited(l, id), false])
  }
  for (let i = 0; i < l.places.length; i++) {
    const built = l.project.includes(i),
      shown = exhibited(l, i)
    work.push([wide, i, built, false, shown, false])
  }
  for (let i = 0; i < 6; i++) if (l.project.length) work.push([704, i, true, false, true, true])
  queue = work
  next()
}
