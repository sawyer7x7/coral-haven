import { touchSurface } from './navigation.ts'
import { btn, pushed } from './cards.ts'
import { icon } from './icons.ts'
import { genes } from './genetics.ts'
import { ancestry, cardW, cardH } from './pedigree.ts'
import type { MapView } from './pedigree.ts'
import type { Tank } from './tank.ts'
import { clamp } from './math.ts'
import { treeDrawing, saveDrawing } from './treeart.ts'
import { motif } from './keepsakes.ts'

export function lineagePage(p: MapView) {
  const tool = (key: string, label: string, title: string) =>
    btn('map', label, key, 'game-btn', false, 'aria-label="' + title + '" title="' + title + '"')
  const topics = ['Full tree', 'Color', 'Markings', 'Tail', 'Nature', 'Glow']
  return `<div class="pedigree">
  <div class="ped-topic">${topics.map((label, i) => btn('path-gene', label, genes[i - 1] ?? 'all', 'game-btn', false, pushed(i ? genes[i - 1] === p.gene : !p.gene))).join('')}</div>
  <div class="ped-stage" role="img" aria-label="Family tree"></div>
  <div class="ped-foot">
   <div class="ped-zoom">
     ${tool('out', icon('Minus', 17), 'Zoom out')}
     ${tool('fit', 'Fit', 'Show the entire tree')}
     ${tool('in', icon('Plus', 17), 'Zoom in')}
     ${tool('root', icon('Focus', 17), 'Center on the youngest fish')}
   </div>
   <div class="ped-person">
     ${tool('prev', icon('ArrowLeft', 17), 'Previous fish')}
     ${btn('profile', '<span class="ped-name" aria-live="polite"></span>' + icon('ChevronRight', 12), 0, 'game-btn mint')}
     ${tool('next', icon('ArrowLeft', 17), 'Next fish')}
   </div>
   ${p.gene ? btn('path-side', motif('dna') + (p.side ? 'Hidden' : 'Visible'), '', 'game-btn gold', false, pushed(!!p.side) + ' aria-label="Show ' + (p.side ? 'visible' : 'hidden') + ' copy"') : ''}
  </div>
  <p class="book-note">${p.gene ? 'Pink lines follow a verified copy. Switch between visible and hidden cards.' : 'Drag to explore or pinch to zoom. Select a fish, then open their profile below.'}</p>
 </div>`
}

type Point = { x: number; y: number }
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function mountTree(box: HTMLElement, t: Tank, root: number, p: MapView) {
  const area = box.querySelector<HTMLElement>('.ped-stage')!
  const person = box.querySelector<HTMLButtonElement>('.ped-person [data-act=profile]')!
  const label = person.querySelector<HTMLElement>('.ped-name')!
  const sheet = ancestry(t.roster, root)
  const { w, h, nodes, order } = sheet
  const drawing = treeDrawing(t.roster, sheet, p)
  area.innerHTML = drawing
  const svg = area.querySelector('svg')!
  const cards = svg.querySelectorAll<SVGGElement>('[data-point]')
  const min = box.querySelector<HTMLButtonElement>('[data-act=map][data-id=out]')!
  const max = box.querySelector<HTMLButtonElement>('[data-act=map][data-id=in]')!
  area.setAttribute(
    'aria-label',
    t.roster[root].profile.name + ' · ' + sheet.layers + ' generations · ' + sheet.count + ' fish'
  )
  let width = 0,
    height = 0,
    fit = 0.01,
    zoom = 1,
    top = 0,
    left = 0
  const limit = 3
  function paint() {
    zoom = p.zoom ? clamp(p.zoom, fit, limit) : fit
    const vw = width / zoom,
      vh = height / zoom
    p.x = vw < w ? clamp(p.x, vw / 2, w - vw / 2) : w * 0.5
    p.y = vh < h ? clamp(p.y, vh / 2, h - vh / 2) : h * 0.5
    top = p.y - vh / 2
    left = p.x - vw / 2
    svg.setAttribute('viewBox', [left, top, vw, vh].join(' '))
    const moving = zoom - fit > 1e-5
    if (min.disabled === moving) min.disabled = !moving
    if (max.disabled !== zoom >= limit) max.disabled = zoom >= limit
    area.classList.toggle('pannable', moving)
  }
  function resize() {
    if (width === area.clientWidth && height === area.clientHeight) return
    width = area.clientWidth
    height = area.clientHeight
    if (!width || !height) return
    fit = Math.min(width / w, height / h, 1.5)
    paint()
  }
  function select(index: number, center = false, opening = false) {
    cards[p.target]?.classList.remove('current-card')
    p.target = index
    const entry = nodes[index]
    cards[index].classList.add('current-card')
    const fish = t.roster[entry.fish]
    label.textContent = fish.profile.name
    person.dataset.id = String(fish.id)
    person.setAttribute(
      'aria-label',
      'Open ' +
        fish.profile.name +
        ' · Gen ' +
        fish.profile.generation +
        ' · ' +
        (order.indexOf(index) + 1) +
        ' of ' +
        order.length
    )
    person.title = person.getAttribute('aria-label')!
    if (center || (!opening && zoom < 0.69)) {
      p.x = entry.x
      p.y = entry.y
      if (zoom < 0.7) p.zoom = Math.min(1.2, Math.max(0.6, width / 214))
      paint()
    }
  }
  function scale(next: number, x?: number, y?: number) {
    const preferred = clamp(next, fit, limit)
    if (x !== undefined && y !== undefined) {
      p.x = left + x / zoom + (width / 2 - x) / preferred
      p.y = top + y / zoom + (height / 2 - y) / preferred
    } else {
      p.x = nodes[p.target].x
      p.y = nodes[p.target].y
    }
    p.zoom = preferred <= fit ? 0 : preferred
    paint()
  }
  const active = new Map<number, Point>()
  let down: Point | null = null
  const touch = (e: PointerEvent | WheelEvent) => {
    const rect = area.getBoundingClientRect()
    return { x: e.clientX - rect.left - area.clientLeft, y: e.clientY - rect.top - area.clientTop }
  }
  area.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const a = touch(e)
    scale(zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1) * 0.002, -0.36, 0.36)), a.x, a.y)
  }
  touchSurface(area)
  area.onpointerdown = (e) => {
    if (e.button !== 0 || active.size >= 2) return
    area.setPointerCapture(e.pointerId)
    const a = touch(e)
    down = active.size ? null : a
    active.set(e.pointerId, a)
  }
  area.onpointermove = (e) => {
    const prev = active.get(e.pointerId)
    if (!prev) return
    const current = touch(e)
    if (down && gap(current, down) > 5) down = null
    if (active.size === 2) {
      const other = Array.from(active.values()).find((q) => q !== prev)!
      const ratio = gap(current, other) / Math.max(1, gap(prev, other))
      scale(zoom * clamp(ratio, 0.5, 2), other.x, other.y)
    } else {
      p.x += (prev.x - current.x) / zoom
      p.y += (prev.y - current.y) / zoom
      paint()
    }
    active.set(e.pointerId, current)
  }
  area.onpointerup = (e) => {
    if (!active.delete(e.pointerId)) return
    const pos = touch(e)
    if (down && gap(pos, down) <= 5) {
      const x = left + pos.x / zoom,
        y = top + pos.y / zoom
      const i = nodes.findIndex((n) => Math.abs(x - n.x) <= cardW / 2 && Math.abs(y - n.y) <= cardH / 2)
      if (i >= 0) select(i)
    }
    down = null
  }
  area.onlostpointercapture = area.onpointercancel = (e) => {
    if (active.delete(e.pointerId)) down = null
  }
  resize()
  select(p.target, false, true)
  return {
    resize,
    save: () => saveDrawing(drawing, sheet, root),
    action: (key: string) => {
      if (key === 'fit') {
        p.zoom = 0
        paint()
      }
      if (key === 'root') select(0, true)
      if (key === 'in' || key === 'out') scale(key === 'in' ? Math.max(0.5, zoom * 1.45) : zoom / 1.45)
      if (key === 'prev' || key === 'next') {
        const i = order.indexOf(p.target) + (key === 'prev' ? -1 : 1)
        select(order[(i + order.length) % order.length], true)
      }
    }
  }
}
