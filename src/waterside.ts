import { exhibitLights } from './monuments.ts'
import { artHeight, meniscus, horizon } from './coastline.ts'
import { terrain } from './scenery-cache.ts'
import type { Shore } from './terrain.ts'
import { plants } from './riverbed.ts'
import { clamp, random, TAU } from './math.ts'
import { hex, tint, Tile } from './pixels.ts'
import { liveStamp } from './neighbors.ts'
import { patchAt, patchFloor, settled, ripeness, type PlaceLife } from './shallows.ts'
type BankLight = Pick<
  Ecology,
  'daylight' | 'night' | 'sunset' | 'cloud' | 'rain' | 'lunarLight' | 'wind' | 'flash'
> & { moon: { turns: number } }
import type { Ecology } from './ecology.ts'

const { floor, sin, cos, round, min } = Math
type Pen = CanvasRenderingContext2D
const patchCache = new Map<string, HTMLCanvasElement>()
const thumbs = new Map<string, HTMLCanvasElement>()
function fresh(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const pen = c.getContext('2d', { alpha: false, willReadFrequently: true })!
  pen.imageSmoothingEnabled = false
  return pen
}
function stamp(g: Pen, x: number, y: number, c: string, width = 1, height = 1) {
  g.fillStyle = c
  g.fillRect(round(x), round(y), width, height)
}
// The thumbnail is made from the same original panorama as the tank.
// Hold only a small proof when browsing an atlas of several homes.
export function specimen(home: number, built = false, exhibit = false) {
  const key = home + '-' + Number(built) + '-' + Number(exhibit)
  let c = thumbs.get(key)
  if (!c) {
    const g = fresh(448, 252)
    const src = terrain([704, home, built, false, exhibit, true])
    g.imageSmoothingEnabled = true
    g.drawImage(src.image, 0, 0, 448, 252)
    thumbs.set(key, (c = g.canvas))
  }
  return c
}
// Three distinct gardens gradually take root. Plants and anemones lean
// in the current. Keep only a handful of the most recent growth frames.
const patchColors = [0xdda06a, 0xfac590, 0xffb6a1, 0xeca894, 0x9ed4de, 0xd4afea]
export function patch(home: number, site: number, stage: number, phase: number) {
  const key = [home, site, stage, phase].join('-')
  let item = patchCache.get(key)
  if (item) return item
  const r = random(97 + site * 78 + home * 137)
  const t = new Tile(128, 123),
    b = plants[home],
    f = (phase * TAU) / 8
  if (site === 0) {
    for (let j = 0; j < stage * 4 + 6; j++) {
      const rt = 64 + (r() - 0.5) * (20 + stage * 8),
        v = 112 - r() * 13
      const h = min(86, (14 + 12 * stage) * (0.44 + 0.57 * r())),
        extent = 7 + stage * 4
      const x = rt + (r() - 0.5) * extent * 1.8
      const w = 1 + r() * 2
      const sway = sin(f + rt * 0.19) * min(h * 0.16, 7)
      const tone = (j % 3) + 1
      for (let i = 0; i < h; i++) {
        const q = i / h
        const u = rt + (x - rt) * q * q + sin(q * 5 + rt) * 3 * q + sway * q
        const k = w * (1 - q * q),
          c = tone + Number(q > 0.21) + Number(q > 0.69)
        t.span(u - k, u + k, v - i, b[c])
        t.pixel(u - k, v - i, b[c - 1])
        t.pixel(u + k * 0.6, v - i, b[c + 1])
      }
      if (j % 6 === 0 && stage >= 3) {
        const u = x + sin(5 + rt) * 3 + sway
        t.oval(u, v - h, 2, 3, b[6])
        t.line(u, v - h, u + 1, v - h - 5, 0xffcf7d)
      }
    }
  } else if (site === 1) {
    for (let i = 0; i < 5 + stage * 3; i++) {
      const x = 64 + (r() - 0.5) * (28 + stage * 9),
        y = 96 + r() * 16,
        w = 2 + r() * 4
      t.oval(x, y, w, w * 0.45, b[0])
      t.oval(x, y - 1, w * 0.77, w * 0.42, tint(b[1], 0xd79874, 0.62 * r()))
    }
    for (let j = 0; j < 1 + (stage >> 1); j++) {
      const x = 64 + [-20, 18, -7, 29][j] * (0.3 + stage * 0.13),
        y = [100, 97, 107, 107][j]
      const w = 6 + stage * 1.32 - j * 0.75
      for (let i = 0; i < 15; i++) {
        const a = i * 0.147 - 1.04
        const u = x + sin(a) * w * 1.2,
          v = y - cos(a) * w
        const c = tint(0x7c4843, patchColors[home], i % 2 ? 0.54 : 0.83)
        t.line(x, y + 1, u, v, c, 0.8)
        t.oval(u, v, w / 10, w / 9, i % 2 ? patchColors[home] : 0xf7dfbc)
      }
      t.line(x - w * 0.65, y - 1, x + w * 0.6, y - 1, 0x865449, 1)
      t.line(x - w * 0.6, y, x + w * 0.51, y, patchColors[home])
      if (stage > 3) {
        t.oval(x, y - 2, 3, 3, 0xe6cbae)
        t.oval(x, y - 3, 2, 1.5, 0xfff4d4)
      }
    }
  } else {
    for (let j = 0; j < stage * 6 + 5; j++) {
      const x = 64 + (r() - 0.5) * (24 + stage * 9),
        y = 109 - r() * 12
      const w = 3 + r() * 2
      const k = (7 + 8 * stage) * (0.34 + 0.62 * r())
      const c = patchColors[(home + 3) % 6]
      const d = tint(c, b[0], 0.65)
      const sway = sin(f + x * 0.08) * 3
      for (let z = 0; z < k; z++) {
        const u = x + (sin(z * 0.25 + x) * 2 * z) / k + (sway * z) / k
        const j = z / k,
          g = w - j * w * 0.5
        t.span(u - g, u + g, y - z, d)
        t.span(u - g * 0.4, u + g * 0.7, y - z, tint(d, c, 0.24 + 0.44 * j))
        if (z > k - 2) {
          t.oval(u, y - z, 2, 2.5, c)
          t.pixel(u, y - z - 2, 0xfff6ce)
        }
      }
    }
  }
  if (patchCache.size >= 64) patchCache.delete(patchCache.keys().next().value!)
  patchCache.set(key, (item = t.canvas()))
  return item
}
export function plantScene(g: Pen, w: number, home: number, t: number, room: PlaceLife) {
  const zoom = clamp(w / 860, 0.49, 1.1)
  for (let i = 0; i < 3; i++) {
    const f = ripeness(home, room, i)
    if (!f && room.focus !== i + 1) continue
    const stage = min(6, floor(6 * f) + Number(room.focus === i + 1))
    const c = patch(home, i, stage, i === 1 ? 0 : floor(t * 2.6 + i * 2) & 7)
    const x = w * patchAt(i),
      v = patchFloor(i) * artHeight
    g.drawImage(c, round(x - 64 * zoom), round(v - 110 * zoom), round(c.width * zoom), round(c.height * zoom))
    // Tiny clear bubbles trace the chosen upwelling.
    if (room.focus === i + 1 || (i === 2 && stage >= 3)) {
      g.globalAlpha = 0.42
      for (let j = 0; j < 10; j++) {
        const age = (t * (0.09 + j * 0.004) + j * 3.309) % 1
        const u = x + (21 * cos(j * 5.77) + 6 * sin(t + j)) * zoom,
          y = v - (150 * age + 25) * zoom
        const c = i === 2 ? hex(patchColors[(home + 3) % 6]) : '#e6efc4'
        stamp(g, u, y, c, j % 3 === 1 ? 2 : 1, 1)
        if (j % 3 === 1 && age < 0.7) {
          stamp(g, u + 2, y + 1, c, 1, 2)
          stamp(g, u + 1, y + 3, c)
        }
      }
      g.globalAlpha = 1
    }
  }
}
export function animalLocation(w: number, home: number, t: number, i: number, show: boolean) {
  const zoom = clamp(w / 850, 0.61, 1.15)
  const full = i === 3,
    hover = i === 2 || (i === 0 && [0, 3].includes(home))
  const along = full ? (0.48 * t) / 10 + 0.2 * home : i === 1 ? t * 0.124 : t * 0.214 + i
  const size = zoom * (full ? 1.78 : i === 2 ? 0.91 : 0.8) * (show ? 1.26 : 1)
  const x = full
    ? w * (0.5 + 0.283 * sin(along))
    : w * patchAt(i) +
      (i === 1 ? -min(w * 0.124, 93) : 0) +
      min(w * 0.079, 65) * sin(along) * (i === 1 ? 0.38 : 0.82)
  const y = full
    ? 187 + sin(t * 0.141) * 24
    : i === 1
      ? artHeight * patchFloor(i) - 29 * zoom + sin(t) * 1.34
      : (hover ? 371 : 415) + sin(t * 0.64 + i) * (hover ? 16 : 3)
  return { x: round(x), y: round(y), size, mirror: cos(along) > 0 }
}

export function neighbors(g: Pen, w: number, home: number, t: number, room: PlaceLife) {
  for (let i = 0; i < 4; i++) {
    if (!settled(home, room, i)) continue
    const featured = room.pin === i
    const { x, y, size, mirror } = animalLocation(w, home, t, i, featured)
    g.save()
    g.translate(x, y)
    if (mirror) g.scale(-1, 1)
    const sx = round(32 * size),
      sy = round(24 * size)
    g.globalAlpha = featured ? 1 : i === 3 ? 0.74 : 0.91
    g.drawImage(liveStamp(home * 4 + i, floor(t * (i === 3 ? 3 : 5.5))), -sx, -sy, 2 * sx, 2 * sy)
    g.restore()
  }
}
// Separated from the 3D lighting pass so a portable computer without a
// graphics card sees the same dusk light, crescent and lantern reflections.
function sky(g: Pen, L: Shore, t: number, e: BankLight, aurora: boolean) {
  const { w, home, sunset, built, pierSide, building } = L
  const { daylight, night, sunset: dusk, cloud, rain, lunarLight: moon } = e
  const wash = (c: string, v: number, y = 0, h = artHeight) => {
    if (v < 0.003) return
    g.globalAlpha = clamp(v)
    stamp(g, 0, y, c, w, h)
  }
  // Light penetrates the water progressively. A stepped falloff keeps the
  // shore and its reflection together at blue hour without a flat horizon.
  const veil = (color: string, strength: number, top: number, depth: number) => {
    if (strength < 0.003) return
    wash(color, strength, 0, top)
    const layers = 18,
      strip = depth / layers
    for (let i = 0; i < layers; i++) {
      const v = (i + 0.5) / layers
      wash(color, strength * (1 - v * v * (3 - 2 * v)), top + i * strip, strip)
    }
  }
  g.globalCompositeOperation = 'multiply'
  wash('#7c8ea6', cloud * 0.56)
  wash('#fca885', dusk * 0.63)
  wash('#354b7a', (1 - daylight) * 0.82)
  veil('#262d63', night * 0.41, horizon, 144)
  g.globalCompositeOperation = 'source-over'
  wash('#2e375e', night * 0.16)
  veil('#ff974e', dusk * 0.17, 66, 180)
  if (dusk > 0.04) {
    // The last light follows the same path as the morning reflection.
    for (let j = 0; j < 16; j++) {
      const span = round((55 + j * min(w * 0.029, 21)) * (1 - 0.18 * cloud))
      const a = dusk * (1 - cloud * 0.77)
      g.globalAlpha = 0.023 * a
      stamp(g, sunset - span, 20 - j, '#ffc875', 2 * span, 34 + 2 * j)
      g.globalAlpha = 0.016 * a
      stamp(g, sunset - floor(span * 0.42), horizon + 4 + j * 2, '#ffc777', round(span * 0.84), 95 - j * 4)
    }
    for (let j = 0; j < 45; j++) {
      g.globalAlpha = 0.47 * dusk * (1 - cloud * 0.9) * clamp(0.7 + 0.3 * cos(j + t))
      const x = sunset + sin(j * 17.3) * j * 0.76 + cos(t * 1.3 + j) * 5
      stamp(g, x, 89 + j * 1.12, '#ffd986', 1 + (j % 9))
    }
  }
  if (night > 0.06) {
    const r = random(6005)
    const k = night * (1 - cloud * 0.76)
    g.globalAlpha = k
    for (let j = 0; j < w * 0.072; j++) {
      const x = w * (0.12 + 0.76 * r()),
        y = r() * 31
      g.globalAlpha = clamp(k * (0.75 + 0.36 * sin(j * 1.5 + t)))
      stamp(g, x, y, '#fffbd9', j % 9 === 0 ? 2 : 1)
    }
    const x = sunset,
      y = 17
    g.globalAlpha = k * 0.43
    for (let b = 12; b > 0; b--) {
      g.globalAlpha = k * moon * 0.036
      stamp(g, x - b * 3, y + 5 - b * 2, '#c7eef8', b * 6, b * 4)
    }
    const side = e.moon.turns < 0.5 ? 1 : -1
    g.globalAlpha = k
    for (let row = -9; row <= 9; row++) {
      const u = round(Math.sqrt(86 - row * row))
      if (moon > 0.05)
        stamp(g, x + (side === 1 ? round(u * (1 - 2 * moon)) : -u), y + row, '#fff8da', round(u * 2 * moon))
    }
    if (aurora) {
      const p = ['#82eecc', '#72c3dd', '#ddb8f4']
      for (let i = 0; i < w; i += 2) {
        const k0 = i / w
        const y = 13 + sin(i * 0.017 + t * 0.18) * 7 + 7 * cos(i * 0.027 + t * 0.24)
        const amt = sin(i * 0.053) + sin(i * 0.1 + t * 0.4) + 2
        g.globalAlpha = k * clamp(sin(k0 * Math.PI) * 0.16 * amt)
        stamp(g, i, y, p[floor(k0 * 3)], 2, 3)
        g.globalAlpha *= 0.52
        stamp(g, i, y - 9, p[floor(k0 * 3)], 2, 9)
        g.globalAlpha *= 0.51
        stamp(g, i, y - 19, p[floor(k0 * 3)], 2, 10)
      }
    }
    g.globalAlpha = 0.7 * night
    if (built) {
      for (const dx of [-15, 3]) {
        stamp(g, building + dx * pierSide - 2, 72, '#fac07c', 5, 4)
        stamp(g, building + dx * pierSide - 1, 73, '#fff5b4', 2, 3)
      }
      if (home === 3)
        for (let i = 0; i < 5; i++)
          stamp(g, building + (16 + 10 * i) * pierSide, 78 - round(sin(10 * i * 0.068) * 6), '#ffc56b', 3, 4)
    }
    if (home === 3) {
      // The submerged lamps on the two mooring ropes stay alight
      // after the shore has gone dark.
      const d = min(w * 0.12, 128)
      g.globalCompositeOperation = 'lighter'
      for (const edge of [0, 1]) {
        const x0 = w * (edge ? 0.061 : 0.089)
        for (let k = 9; k < d; k += 20) {
          const f = k / d,
            y = 181 + f * 16 + 54 * 4 * f * (1 - f)
          const x = edge ? w - 1 - x0 - k : x0 + k
          const light = (0.93 + 0.07 * cos(t * 3 + k)) * night
          for (let i = 0; i < 5; i++) {
            const a = 12 - i * 2
            g.globalAlpha = light * (i === 4 ? 0.7 : 0.046)
            stamp(g, x - a, y - a, '#ff9740', 2 * a, 2 * a)
          }
          g.globalAlpha = light * 0.79
          stamp(g, x, y - 2, '#ffe480', 2, 3)
        }
      }
      g.globalCompositeOperation = 'source-over'
    }
    const p = building + (built ? 6 : 30) * pierSide
    for (let b = 0; b < 25; b++) {
      g.globalAlpha = (1 - b / 25) * night * 0.62
      stamp(g, p + sin(t * 2.25 + b * 7) * 7, 94 + b, '#f9bc72', 1 + floor(3 + 3 * cos(t * 1.5 - b * 0.89)))
      if (b % 3 === 0) stamp(g, sunset + sin(b * 8 - t * 2) * 8, 90 + b, '#ffeabd', round(10 * moon))
    }
    for (let j = 0; j < w / 16; j++) {
      const x = (j * 87.8) % w
      if (x > w * 0.29 && x < w * 0.71) continue
      g.globalAlpha = night * clamp(0.4 + 0.56 * sin(t * 1.1 + j * 3.71))
      stamp(g, x + 8 * sin(t * 0.33 + j), 61 + 20 * sin(j * 0.57 + t * 0.51), '#fce292', 2, 1)
    }
  }
  if (rain > 0.06) {
    // Soft mist crosses the far bank before the raindrops hit the water.
    g.globalAlpha = rain * 0.079
    for (let j = 0; j < 8; j++) {
      const x = ((j * 0.377 + t * 0.0021) % 1) * w
      g.globalAlpha = 0.039 * rain * (1 - night * 0.62)
      for (let n = 0; n < 5; n++)
        stamp(
          g,
          x - w * 0.145 + n * 7,
          horizon - 13 + round(4 * sin(j * 11 + t * 0.13)) + n * 2,
          '#d9e6de',
          Math.max(2, round(w * 0.29) - n * 14),
          5
        )
    }
    g.globalAlpha = rain * 0.44
    for (let j = 0; j < w * 0.22; j++) {
      const x = (w + j * 16.3511 - ((t * 26) % w)) % w,
        y = (t * (80 + 13 * (j % 8)) + j * 42.7) % 122
      if (home === 4) {
        stamp(g, x + 12 * sin(y * 0.04 + j), y, '#ffffff', 2, 2)
      } else {
        stamp(g, x, y, '#ddebeb', 1, 3)
        stamp(g, x - 1, y + 3, '#ddebeb', 1, 3)
      }
    }
    for (let j = 0; j < w * 0.046; j++) {
      const p = t * (1.5 + (j % 5) * 0.16) + j * 7.19,
        a = p % 1
      const x = w * (0.13 + 0.74 * ((0.31215 * j + floor(p) * 0.61803) % 1))
      const y = horizon + 11 + round((j * 16.87 + floor(p) * 11) % 34)
      const size = round(1 + a * (3 + (j % 8)))
      g.globalAlpha = rain * 0.48 * (1 - a)
      stamp(g, x - size, y, '#dae9e4', 1 + floor(size * 0.69))
      stamp(g, x + size * 0.47, y, '#dae9e4', 1 + floor(size * 0.55))
      if (a < 0.16) {
        stamp(g, x - 2, y - 3, '#f9f7db')
        stamp(g, x + 1, y - 2, '#f9f7db', 1, 2)
      } else {
        g.globalAlpha *= 0.61
        stamp(g, x - size * 0.61, y + 1, '#0d3842', size + 1)
        stamp(g, x - size * 0.51, y - 1, '#cedcdd', size)
      }
    }
  }
  if (e.flash > 0.008) wash('#e7e8f9', e.flash * 0.34)
  g.globalAlpha = 1
}
export class Bank {
  private base: HTMLCanvasElement
  private pen: Pen
  private coast: Shore
  readonly width: number
  readonly home: number
  readonly built: boolean
  readonly empty: boolean
  readonly exhibit: boolean
  constructor(aspect: number, id: number, built = false, empty = false, exhibit = false) {
    const w = (this.width = clamp(round(artHeight * aspect), 190, 2180))
    this.home = id
    this.built = built
    this.empty = empty
    this.exhibit = exhibit
    this.pen = fresh(w, artHeight)
    const backdrop = terrain([w, id, built, empty, exhibit, false])
    this.coast = backdrop.shore
    this.base = backdrop.image
  }
  draw(t: number, room?: PlaceLife, k?: { ecosystem: BankLight; aurora?: boolean; heron?: boolean }) {
    const g = this.pen,
      w = this.width,
      L = this.coast
    const { sunset, home, building, falls, built, pierSide } = L
    const e = k?.ecosystem
    g.drawImage(this.base, 0, 0)
    // A bird passing over the far shore. Two short wing frames are
    // enough at this distance. The flock has a different route each dusk.
    if ((e?.night ?? 0) < 0.65) {
      for (let i = 0; i < 3; i++) {
        const x = ((t * 7 + home * 111 + w * 0.43) % (w * 2.1)) - i * 12
        if (x < 0.05 * w || x > 0.94 * w) continue
        const y = 24 + 5 * sin(x * 0.023) + i * 3,
          wing = round(sin(i + t * 6) * 2)
        stamp(g, x, y, '#38414a', 2)
        stamp(g, x - 1, y + wing * 0.5, '#38414a', 1)
        stamp(g, x + 2, y + wing * 0.5, '#38414a', 1)
        stamp(g, x - 2, y + wing, '#38414a', 1)
        stamp(g, x + 3, y + wing, '#38414a', 1)
      }
    }
    if (home !== 2 && home !== 5) {
      g.globalAlpha = 0.83
      for (let j = 0; j < 13; j++)
        stamp(g, falls - 4 + (j % 8), 65 + ((t * 41 + j * 7.13) % 18), '#ecf6ef', 1, 2)
      for (let j = 0; j < 7; j++) stamp(g, falls - 7 + sin(t * 3 + j * 2) * 6, 83 + (j % 3), '#f3efe1', 3 + j)
      g.globalAlpha = 1
    }
    if (built && home === 4) {
      const x = building + 26 * pierSide,
        y = L.basePoint - 26
      const a = t * 0.19 + sin(t * 0.29) * 0.192
      for (let j = 0; j < 4; j++) {
        const dx = cos(a + j * Math.PI * 0.5) * pierSide,
          dy = sin(a + j * Math.PI * 0.5)
        for (let d = 1; d <= 17; d += 0.6) {
          const px = x + dx * d,
            py = y + dy * d
          if (d > 5) {
            stamp(g, px - dy * 2, py + dx * 2, '#ffe1a7', 2, 1)
            stamp(g, px - dy, py + dx, d % 4 < 1 ? '#764a37' : '#b67b50', 1, 2)
          }
          stamp(g, px, py, '#423034', 1, 1)
        }
      }
      stamp(g, x - 1, y - 1, '#271f28', 3, 3)
      stamp(g, x, y, '#ffdf8f')
    }
    if (built && home !== 5) {
      for (let i = 0; i < 14; i++) {
        g.globalAlpha = (1 - i / 14) * 0.52
        stamp(
          g,
          building + 2 * pierSide + i * 0.49 + 2 * sin(i * 0.64 + t * 1.8),
          55 - i * 2,
          '#efe2c5',
          2 + floor(i / 3),
          2
        )
      }
      g.globalAlpha = 1
    }

    if (k?.heron ?? room?.album?.length === 4) wader(g, building + (built ? 42 : 17) * pierSide, pierSide, t)
    const strength = 0.81 + (e?.wind ?? 0.1) * 0.85
    const inset = round(min(w * 0.18, 170))
    for (let j = horizon + 3; j <= meniscus + 24; j++) {
      const s = round(strength * (1.4 * sin(t * 1.7 + j * 1.68) + sin(t * 2.27 - j * 0.61)))
      if (s !== 0) g.drawImage(this.base, inset, j, w - 2 * inset, 1, inset + s, j, w - 2 * inset, 1)
    }
    for (let j = 0; j < 92; j++) {
      const x = sunset + sin(j * 22.27) * j * 0.7 + sin(1.6 * t + j) * 6,
        y = 86 + ((j * 17.139 + t * 0.94) % 41)
      g.globalAlpha = 0.24 + 0.24 * cos(2.7 * t + j * 0.69)
      stamp(g, x, y, '#ffefc6', 1 + (j % 10))
    }
    g.globalAlpha = 1
    // Small moving caustics run out below the reflection and catch on
    // the sand. The rhythm is shared with the wind-driven surface.
    for (let j = 0; j < w * 0.054; j++) {
      const speed = t * (0.43 + (j % 4) * 0.094) + j * 2.28
      const x = w * (0.19 + 0.62 * ((j * 0.569571) % 1)) + 13 * sin(speed)
      const y = meniscus + 7 + ((j * 21.51) % 39) + sin(j + t) * 1.7
      const shimmer = clamp(0.5 + 0.5 * sin(speed * 2))
      g.globalAlpha = shimmer * 0.19
      stamp(g, x, y, '#fffee0', round(3 + 7 * shimmer + (j % 10)))
      if (j % 2 === 0) {
        g.globalAlpha = shimmer * 0.136 * (1 - (e?.night ?? 0))
        stamp(
          g,
          w * (0.39 + 0.22 * ((0.0677 * j) % 1)) + sin(speed) * 16,
          432 + 13 * sin(j * 53 + t * 0.04),
          '#fff8bb',
          round(2 + 3 * shimmer)
        )
      }
    }
    g.globalAlpha = 1
    if (room) {
      plantScene(g, w, home, t, room)
      neighbors(g, w, home, t, room)
    }
    if (e) sky(g, L, t, e, !!k?.aurora)
    if (this.exhibit) exhibitLights(g, w, home, t, e?.night ?? 0)
    if (room) {
      // The glow survives after dusk.
      const strength = (e?.night ?? 0) * ripeness(home, room, 2)
      for (let j = 0; j < strength * 24; j++) {
        const x = patchAt(2) * w + min(w * 0.08, 61) * cos(t * 0.24 + j * 2.49)
        const y = 409 - 74 * ((j * 0.61 + t * 0.064) % 1)
        g.globalAlpha = strength * clamp(0.6 + 0.4 * sin(t * 1.91 + j))
        stamp(g, x, y, '#ffeeb3', j % 2 ? 2 : 1, 2)
      }
      g.globalAlpha = 1
    }
    return g.canvas
  }
}

// Restoring the whole photographic record brings a regular visitor to the pier.
function wader(g: Pen, x: number, d: number, t: number) {
  g.save()
  g.translate(x, 87)
  g.scale(d, 1)
  const dot = (x: number, y: number, c: string, a = 1, h = 1) => stamp(g, x, y, c, a, h)
  const ink = '#253843',
    milk = '#f7ebce',
    blue = '#95adac',
    gold = '#dda654'
  const blink = sin(t * 0.73) > 0.97
  const nod = 1 + round(sin(t * 0.72))
  dot(-2, -4, ink, 1, 4)
  dot(1, -3, ink, 1, 4)
  dot(-6, -8, ink, 10, 4)
  dot(-9, -6, ink, 5, 2)
  dot(-5, -9, ink, 5)
  dot(-5, -8, blue, 8, 3)
  dot(-6, -7, milk, 7)
  dot(-3, -5, blue, 3, 2)
  dot(-1, -4, ink, 3)
  dot(1, -12 + nod, ink, 3, 7 - nod)
  dot(2, -11 + nod, milk, 1, 6 - nod)
  dot(2, -14 + nod, ink, 3, 3)
  dot(3, -13 + nod, milk, 2, 3)
  dot(3, -16 + nod, ink, 5, 3)
  dot(2, -15 + nod, ink, 3)
  dot(4, -15 + nod, milk, 4, 2)
  dot(7, -14 + nod, gold, 5)
  dot(6, -15 + nod, blink ? blue : ink)
  g.restore()
}
