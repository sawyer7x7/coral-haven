// Every pane is a view of the same saved population. A second monitor
// never creates another simulation, spends resources or writes a save.
import { exhibited } from './exhibits.ts'
import { Bank, specimen, plantScene, neighbors } from './waterside.ts'
import { naturalFish } from './naturalist.ts'
import { vessels } from './journey.ts'
import { visibleGroup } from './estates.ts'
import { activePair } from './courtship.ts'
import { nestArt, eggStage } from './poolart.ts'
import { clamp, TAU, mix, smooth } from './math.ts'
import type { Tile } from './pixels.ts'
import type { Tank } from './tank.ts'
const { sin, cos, abs, floor, round, min, max, sqrt } = Math
import { arrangement, paneWidth } from './panes.ts'
export { arrangement } from './panes.ts'

const shapes = new WeakMap<Tile, HTMLCanvasElement>()
function ink(tile: Tile) {
  let stamp = shapes.get(tile)
  if (!stamp) shapes.set(tile, (stamp = tile.canvas()))
  return stamp
}

// Each shoal meanders in several depth bands. Fish anticipate their turn
// and yield to passing neighbours. Position is a function of game time,
// so opening a menu or a second view does not teleport the school.
function school(t: Tank, id: number, w: number, h: number, now: number) {
  const l = t.keeper.life!
  const ids = visibleGroup(l, id)
  const court = l.places[id].court
  const pair = activePair(t, id, ids.length)
  const shelter = l.single ? smooth(0.61, 0.95, t.eco.rain) : 0
  const count = ids.length,
    rows = clamp(Math.round(1.33 * sqrt(count)), 1, 6)
  const size = min(w * 0.32, h * 0.39, 0.401 * sqrt((w * h) / (count + 0.4)))
  const list = ids.map((n, i) => {
    const fish = t.roster[n],
      row = i % rows
    const copies = Math.ceil((count - row) / rows)
    const partner = pair?.indexOf(n) ?? -1
    const bond = partner >= 0 && t.eco.health >= 0.7 ? (1 - shelter) * (0.58 + 0.38 * court!.progress) : 0
    const circle = 0.139 * now + (partner === 1 ? Math.PI : 0)
    const phase =
      now * (0.075 + 0.022 * sin(id * 13 + row * 5.37)) +
      (id + 0.4) * 0.81 +
      row * 2.07 +
      (TAU * floor(i / rows)) / copies
    const depth = sin(n * 18.73 + 0.035 * now)
    const length =
      size * (1 + depth * 0.092) * clamp(fish.scale, 0.75, 1.12) * clamp(0.54 + fish.age / 395, 0.54, 1)
    const yaw = mix(cos(phase), cos(circle), bond)
    const swish = clamp(abs(yaw) * 5.2, 0.35, 1)
    const width = length * swish
    const x = w * (0.5 + mix(0.32 * sin(phase) + 0.023 * sin(phase * 3.4 + n), 0.175 * sin(circle), bond))
    const regular =
      h *
      (0.378 +
        0.309 * ((row + 0.5) / rows) +
        0.037 * sin(0.24 * now + n * 12.7 + id) +
        0.018 * cos(0.128 * now + id))
    const y = mix(regular, h * (0.535 + 0.082 * cos(circle)), bond) + h * 0.073 * shelter
    return { fish, x, y, width, length, depth, yaw }
  })
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < count; i++) {
      const a = list[i]
      for (let j = 0; j < i; j++) {
        const b = list[j]
        const rx = 0.47 * (a.width + b.width) + 3,
          ry = 0.226 * (a.length + b.length) + 3
        const dx = (a.x - b.x) / rx,
          dy = (a.y - b.y) / ry
        const d = dx * dx + dy * dy
        if (d >= 1) continue
        // Circulate around each other when crossing paths head on.
        const force = (1 - sqrt(d)) * 0.46
        const sx = rx * force * dx
        const sy = ry * force * (dy >= 0 ? 1 : -1)
        a.x += sx
        b.x -= sx
        a.y += sy
        b.y -= sy
      }
      a.y = clamp(a.y, h * 0.36, h * 0.707)
      a.x = clamp(a.x, a.width * 0.57, w - a.width * 0.57)
    }
  }
  return list.sort((a, b) => a.depth - b.depth)
}
function swimmers(ctx: CanvasRenderingContext2D, t: Tank, id: number, now: number, detailed: boolean) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  const night = t.eco.night
  ctx.imageSmoothingEnabled = false
  // Only the home with a reserved place shows the egg, even if an adult
  // now lives elsewhere. Like the school this view owns no timers.
  const egg = t.keeper.egg
  if (egg?.nestStory?.home === id) {
    const left = egg.due - t.keeper.time
    const size = round(min(h * 0.102, w * 0.14))
    const y = h * (0.76 - 0.005 * sin(now * (left < 8 ? 8 : 3)))
    ctx.drawImage(
      ink(nestArt[eggStage(left, egg.duration)]),
      round(0.609 * w - size / 2),
      round(y - size / 2),
      size,
      size
    )
  }
  for (const { fish, x, y, width, length, yaw, depth } of school(t, id, w, h, now)) {
    const art = naturalFish(fish.kind, fish.profile.genes)
    const sleep = night > 0.72 && cos(now * 0.08 + fish.id) > 0.46
    const sprite = ink(sleep ? art.closed : art.normal)
    const a = max(4, round(width)),
      b = max(4, round((length * 78) / 96))
    ctx.save()
    ctx.translate(round(x), round(y))
    if (yaw > 0) ctx.scale(-1, 1)
    ctx.globalAlpha = clamp(0.94 + 0.065 * depth - night * (fish.profile.genes.glow[0] ? 0.087 : 0.36))
    const left = -round(a / 2),
      top = -round(b / 2)
    if (detailed && a > 44) {
      // Bend the peduncle and tail independently from the gill plate.
      const p = now * (3.6 + 0.5 * sin(fish.id)) + fish.offset
      const bands = min(15, floor(a / 6))
      for (let j = 0; j < bands; j++) {
        const u = j / bands
        const x0 = round(a * u),
          x1 = round((a * (j + 1)) / bands)
        const offset = round(b * (0.047 * u * u * sin(p - 3.9 * u) + 0.013 * sin(p - 2 * u)))
        ctx.drawImage(
          sprite,
          sprite.width * u,
          0,
          sprite.width / bands,
          sprite.height,
          left + x0,
          top + offset,
          x1 - x0,
          b
        )
      }
    } else ctx.drawImage(sprite, left, top, a, b)
    ctx.restore()
  }
}

export function proof(image: HTMLCanvasElement, t: Tank, id: number, staticView = false) {
  const c = image.getContext('2d')!,
    w = image.width,
    h = image.height,
    k = t.keeper,
    l = k.life!
  c.imageSmoothingEnabled = true
  c.drawImage(specimen(id, l.project.includes(id), exhibited(l, id)), 0, 0, w, h)
  if (staticView || !l.places[id]) return
  const f = k.time
  c.imageSmoothingEnabled = false
  c.save()
  c.scale(w / 704, h / 540)
  plantScene(c, 704, id, f, l.places[id])
  neighbors(c, 704, id, f, l.places[id])
  c.restore()
  if (t.eco.night > 0.02) {
    c.fillStyle = 'rgba(13,24,65,' + t.eco.night * 0.44 + ')'
    c.fillRect(0, 0, w, h)
  }
  swimmers(c, t, id, k.time, false)
}

class Pane {
  image = document.createElement('canvas')
  private scene?: Bank
  private lastSize = 0
  private nextSize = 0
  draw(t: Tank, id: number, ratio: number, now: number) {
    const k = t.keeper,
      l = k.life!
    const built = l.project.includes(id)
    // Discrete widths avoid recreating landscape art for every pixel of a
    // drag resize. Scale the last complete frame until the window settles.
    const width = paneWidth(ratio)
    if (this.nextSize !== width) {
      this.nextSize = width
      this.lastSize = performance.now()
    }
    if (
      !this.scene ||
      this.scene.built !== built ||
      this.scene.exhibit !== exhibited(l, id) ||
      (this.scene.width !== width && performance.now() - this.lastSize > 260)
    ) {
      this.scene = new Bank(width / 540, id, built, false, exhibited(l, id))
      this.image.width = width
      this.image.height = 540
    }
    const c = this.image.getContext('2d', { alpha: false })!
    c.drawImage(this.scene.draw(now, l.places[id], k), 0, 0)
    swimmers(c, t, id, now, true)
    return this.image
  }
}

export class TankWall {
  private panes: Pane[] = []
  private when = -1
  private stamp = ''
  private game?: Tank['keeper']
  private redraw(t: Tank, w: number, h: number, spot = -1) {
    const k = t.keeper
    const rate = t.eco.prefs.quality === 'Eco' ? 5 : 12
    const index = floor(k.time * rate)
    const key = w + ' ' + h + ' ' + k.version + ' ' + spot
    if (this.stamp === key && this.when === index && k === this.game) return
    this.game = k
    this.when = index
    this.stamp = key
    const rects = arrangement(spot < 0 ? k.life!.places.length : 1, w, h)
    this.panes.length = k.life!.places.length
    return rects.map(({ x, y, w, h }, i) => {
      const id = spot === -1 ? i : spot
      const pane = (this.panes[id] ??= new Pane())
      const image = pane.draw(t, id, w / h, index / rate)
      return { x, y, w, h, image, id }
    })
  }
  mount(element: HTMLElement, t: Tank) {
    const layout = this.redraw(t, element.clientWidth, element.clientHeight)
    if (!layout) return
    const keys = element.querySelectorAll<HTMLButtonElement>('.watch-tank')
    for (const { x, y, w, h, image, id } of layout) {
      const button = keys[id]
      if (!button) continue
      const bounds = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`
      if (button.dataset.rect !== bounds) {
        button.style.cssText = bounds
        button.dataset.rect = bounds
      }
      if (button.firstElementChild !== image) {
        image.setAttribute('aria-hidden', 'true')
        button.prepend(image)
      }
    }
  }
  show(c: CanvasRenderingContext2D, t: Tank, width: number, height: number, labels: boolean, spot = -1) {
    const scale = min(1, 2160 / max(1, width), 1440 / max(1, height))
    const w = max(1, round(width * scale)),
      h = max(1, round(height * scale))
    if (c.canvas.width !== w || c.canvas.height !== h) {
      c.canvas.width = w
      c.canvas.height = h
      this.when = -1
    }
    if (c.canvas.dataset.labels !== String(labels)) {
      this.when = -1
      c.canvas.dataset.labels = String(labels)
    }
    const layout = this.redraw(t, w, h, spot)
    if (!layout) return
    c.fillStyle = '#0e2128'
    c.fillRect(0, 0, w, h)
    for (const { x, y, w, h, image, id } of layout) {
      c.imageSmoothingEnabled = w < image.width * 0.75
      c.drawImage(image, x, y, w, h)
      if (labels) {
        const name = vessels[id].name
        const size = round(clamp(min(w * 0.072, h * 0.084), 14, 38))
        c.font = '400 ' + size + 'px Jersey,monospace'
        c.fillStyle = '#152c36d9'
        const line = round(size * 1.16)
        c.fillRect(x, y + h - line, round(c.measureText(name).width + size * 0.82), line)
        c.fillStyle = '#ffedcc'
        c.fillText(name, x + round(size * 0.38), y + h - round(size * 0.26))
      }
    }
  }
}
