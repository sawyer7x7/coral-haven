// The tank itself is a second layer of scenery. Landmarks are drawn on
// a finer grid than the island postcards, at the aspect of the glass.
// A wide screen reveals more of the banks. A narrow one keeps the house.
import { Tile, tint } from './pixels.ts'
import { clamp, random, smooth, TAU, RATIO } from './math.ts'
import { mill } from './seasons.ts'

const { floor, round, sin, cos, sqrt, abs, min, max } = Math
export const firstHome = mill + 4
const H = 432
export const lamps = [0xffac5f, 0xffde80, 0xffefb0]
const milk = 0xfff9d7
const ink = 0x253251
const floorColors = [
  [0x42577c, 0x67829a, 0xacc0c3, 0xe0cfad, 0xffdda9, 0xffefc6, 0xfff8d9],
  [0x354d67, 0x558376, 0x89a78a, 0xc2bf8f, 0xe9d493, 0xfbe5ac, 0xffefbc],
  [0x755788, 0x9877ac, 0xcc9fc1, 0xf4bcb1, 0xffd3aa, 0xffe3c6, 0xfff7dc],
  [0x3d3961, 0x655a83, 0xa27790, 0xda9488, 0xffae79, 0xffd495, 0xffeaa3],
  [0x475c84, 0x7d99ae, 0xa8c9ca, 0xcbdcd7, 0xe9e6c7, 0xffebba, 0xfff4d9],
  [0x302957, 0x504589, 0x7961a7, 0xab8ec9, 0xd3abd5, 0xfedccc, 0xffefce]
]
const waterColors = [
  [0xa0efea, 0x64e1df, 0x38c3d5, 0x268dc8, 0x355eb8, 0x314481],
  [0xf3f9c4, 0xb1e5ad, 0x73c69f, 0x2d9999, 0x2e6283, 0x273e69],
  [0xfff0d6, 0xffc3c1, 0xe09ac1, 0xb27ab2, 0x72549c, 0x45438a],
  [0xffcf93, 0xf49c85, 0xbb7793, 0x80589e, 0x524280, 0x2d2d5a],
  [0xd3f8f5, 0x9fddfa, 0x73bcea, 0x5d8bd0, 0x5860aa, 0x3f447e],
  [0x9879d0, 0x785dbf, 0x5e4cad, 0x41399a, 0x272566, 0x1c1b4f]
]
const rockColors = [
  [0x202858, 0x303d67, 0x455984, 0x5987a5, 0x81b7c1, 0xb6e0d1],
  [0x1c3050, 0x274766, 0x3f6473, 0x598679, 0x86b793, 0xd4eead],
  [0x392653, 0x694379, 0x875483, 0xb7799b, 0xe8a7ab, 0xffd4bb],
  [0x241c40, 0x423059, 0x65456c, 0x975572, 0xc47b7f, 0xffbd95],
  [0x272d60, 0x39467c, 0x5164a2, 0x6e89bf, 0xa2cadb, 0xe3f8e1],
  [0x171846, 0x282264, 0x43358f, 0x6856b3, 0xa277db, 0xffc0ec]
]
const jade = [0x162e49, 0x155e62, 0x238979, 0x55b980, 0xa2df7c, 0xf0f9a9]
const mint = [0x1a3559, 0x176681, 0x1b8ca0, 0x3dcbbb, 0x8ce4c4, 0xd8ffc6]
const rose = [0x3e2356, 0x903e69, 0xc95576, 0xf77e83, 0xffac9a, 0xffdfaf]
const iris = [0x352764, 0x634190, 0x8c58b3, 0xb889d2, 0xefaced, 0xffdfed]
const sun = [0x492648, 0x9f3f55, 0xd76546, 0xf5914a, 0xffcd63, 0xfff4ac]
const wood = [0x292247, 0x543653, 0x824d58, 0xb47563, 0xe0a56b, 0xffdd97]
const wall = [0x462f50, 0x764767, 0xb77f73, 0xe1a07d, 0xffcf98, 0xffedb8]
const leaves = [jade, jade, rose, sun, mint, iris]

export class Painter extends Tile {
  // Only little living details need to be redrawn after the first pass.
  readonly motion: ((seconds: number) => void)[] = []
  pose(seconds: number) {
    for (const change of this.motion) change(seconds)
  }
  readonly id: number
  readonly r: () => number
  readonly water: number[]
  readonly rock: number[]
  readonly sand: number[]
  readonly leaf: number[]
  readonly narrow: number
  constructor(id: number, aspect = RATIO) {
    super(round(H * clamp(aspect, 0.42, 3.7)), H)
    this.id = id
    this.r = random(1729 + id * 11987)
    this.rock = rockColors[id]
    this.water = waterColors[id]
    this.sand = floorColors[id]
    this.leaf = leaves[id]
    this.narrow = clamp(this.w / 540, 0.54, 1)
  }
  n(a: number, b: number) {
    return a + floor(this.r() * (1 + b - a))
  }
  spark(x: number, y: number, length = 3, c = milk) {
    this.line(x - length + 1, y, x + length - 1, y, c)
    this.line(x, y - length, x, y + length, c)
    if (length > 3) this.oval(x, y, 1, 2, 0xfffff7)
  }
  reflect() {
    const { w, id, water: p, r } = this
    const white = id >= 3 && id !== 4 ? 0xffdca8 : 0xe7ffdc
    const sky = id === 5 ? 0x292763 : 0x315979
    const stops = [0, 0.17, 0.34, 0.58, 0.82, 1]
    for (let y = 0; y < H; y++) {
      const v = y / H
      const i = stops.findIndex((x) => x > v)
      const level = (v - stops[i - 1]) / (stops[i] - stops[i - 1])
      const c = tint(p[i - 1], p[i], round(level * 14) / 14)
      const teardrop = 0.35 + v * 0.14
      for (let x = 0; x < w; x += 2) {
        const u = x / w,
          d = abs(u - teardrop)
        const edge = (0.37 + 0.16 * v) * ((u - 0.5) * 2) ** 2
        const light = (id === 5 ? 0.23 : 0.52) * (1 - smooth(0, 0.62, v)) * max(0, 1 - d * 2.6) ** 2
        const mixed = tint(tint(c, sky, round(22 * edge) / 22), white, round(42 * light) / 42)
        this.pixel(x, y, mixed)
        this.pixel(x + 1, y, mixed)
      }
    }
    // Rippled reflections break over the surface. The mesh animation
    // and light shafts are applied after this painting is sampled.
    for (let j = 0; j < 22; j++) {
      const base = 1 + j * 2.2
      for (let a = -this.n(0, 70); a < w; ) {
        const x = round(a),
          y = round(base + sin(x * 0.04) * 2 + this.n(-3, 3))
        const width = this.n(8, 49) * (1 - j / 28)
        const c = this.get(clamp(x, 1, w - 1), clamp(y, 0, 60))
        const dx = width * 0.23
        this.path(
          [x, y, x + dx, y + 1, x + width * 0.7, y - 1, x + width, y],
          tint(c, r() > 0.4 ? sky : white, (1 - j / 24) * (0.1 + r() * 0.44)),
          j < 9 ? 1 : 0
        )
        if (r() < 0.41) this.span(x + 2, x + width * 0.55, y - 1, tint(c, white, 0.6 * (1 - j / 24)))
        a += width + this.n(1, 9 + j * 2)
      }
    }
    for (let i = 0; i < w * 0.62; i++) {
      const x = this.n(0, w - 1),
        y = this.n(13, 319),
        c = this.get(x, y)
      this.span(x, x + (r() > 0.86 ? 1 : 0), y, tint(c, white, r() * 0.36 + 0.08))
    }
  }
  hills() {
    const { w, r, id, rock, water } = this
    for (let layer = 0; layer < 3; layer++) {
      const c = tint(water[3], rock[0], 0.12 + 0.176 * layer)
      const b = tint(water[3], rock[0], 0.045 + 0.15 * layer)
      const high = layer === 0 ? 26 : 17
      let y = 0
      const span = (x: number) =>
        267 +
        layer * 26 +
        21 * sin(x * 0.019 + layer * 0.86) +
        7 * cos(x * 0.06 - layer * 2) -
        98 * (abs(x / w - 0.5) * 2) ** 2
      for (let x = 0; x < w; x += 2) {
        y = span(x) + sin(x * 0.08) * 4
        this.span(x, x + 2, 320, c)
        this.rect(x, y, 2, 360 - y, c)
      }
      for (let i = 0; i < w / 6; i++) {
        const x = this.n(0, w),
          y = span(x) + 8
        const h = this.n(6, high * 2)
        const tone = r() < 0.76 ? c : b
        // Distant coral fans and narrow shafts of seagrass.
        if (id === 1 || id === 4) {
          this.poly([x - 1, y, x, y - h, x + 2, y], tone)
          for (let j = 0; j < 3; j++) {
            const dy = y - h + j * h * 0.26
            this.poly(
              [x - h * (0.1 + j * 0.04), dy + h * 0.4, x, dy, x + h * (0.1 + j * 0.04), dy + h * 0.4],
              tone
            )
          }
        } else {
          for (let j = 0; j < 3; j++) {
            const dx = this.n(-15, 15),
              cy = y - this.n(3, h)
            this.path([x, y, x, y - 9, x + dx, cy + 5, x + dx, cy], tone, this.n(1, 3))
          }
        }
      }
    }
  }
  bed() {
    const { w, r, sand: p } = this
    for (let x = 0; x < w; x++) {
      const d = (x / w - 0.5) * 2
      const y0 = round(313 - 35 * d * d + 6 * sin(x * 0.031) + 4 * cos(x * 0.055))
      for (let y = y0; y < H; y++) {
        const ripple = sin(x * 0.046 + y * 0.13) * 1.5 + sin(x * 0.019 - y * 0.2)
        const f = clamp((y - y0) * 0.033 + ripple * 0.14, 0, 1)
        const g = clamp(0.31 + 0.55 * f - 0.56 * d * d + 0.034 * ripple, 0.02, 0.975) * 6
        const i = floor(g)
        this.pixel(x, y, tint(p[i], p[i + 1], floor((g - i) * 4) / 4))
      }
    }
    for (let i = 0; i < w * 0.96; i++) {
      const x = this.n(0, w - 1),
        y = this.n(322, H - 1)
      const b = this.get(x, y)
      const size = round(1 + (r() ** 2 * 5 * (y - 300)) / 93)
      const sparkle = r() < 0.53
      this.span(x, x + size, y, tint(b, sparkle ? p[6] : p[1], 0.26 + r() * 0.4))
      if (size >= 3 && !sparkle) this.span(x - 1, x + size - 2, y - 1, p[6])
    }
  }
  // Faceted pebbles, with a chipped edge along the wet upper face.
  stone(cx: number, cy: number, w: number, h: number, p = this.rock) {
    const { r } = this,
      tilt = (r() - 0.5) * 0.5,
      seed = r() * 8
    const top = round(cy - h)
    this.oval(cx, cy + h * 0.48, w * 0.95, h * 0.64, p[0])
    for (let y = top; y <= cy + h * 0.87; y++) {
      const f = (y - cy) / h
      const rw = w * sqrt(max(0, 1 - abs(f) ** 2.6))
      const dx = cx + f * tilt * w
      const a = round(dx - rw),
        b = round(dx + rw)
      this.span(a - 1, b + 1, y, p[0])
      for (let x = a; x <= b; x++) {
        const u = (x - dx) / w
        const s =
          -0.65 * f - 0.32 * u - 0.27 * u * u + 0.11 * cos(u * 7 + seed + f) + 0.04 * sin(11 * u + f * 3)
        const n = s > 0.73 ? 5 : s > 0.47 ? 4 : s > 0.13 ? 3 : s > -0.21 ? 2 : s > -0.59 ? 1 : 0
        this.pixel(x, y, p[n])
      }
    }
    if (w < 6) return
    for (let i = 0; i < w * 0.42; i++) {
      const u = r() * 1.56 - 0.78,
        v = (r() - 0.5) * 1.15
      const x = round(cx + u * w),
        y = round(cy + v * h)
      const n = p.indexOf(this.get(x, y))
      if (n > 0) this.span(x - 1, x + this.n(0, 2), y, p[clamp(n + (r() > 0.25 ? -1 : 1), 0, 5)])
    }
  }
  sprig(x: number, y: number, h: number, dx: number, radius: number, p = this.leaf) {
    let a = x,
      b = y
    const bend = this.r() * 0.66 - 0.33
    for (let j = 0; j <= h; j++) {
      const u = j / h
      const nx = x + dx * u + sin(u * 3.13) * h * bend + sin(u * 6) * 1.2
      const ny = y - j
      const w = max(0, round(radius * sin(u * 3.14) ** 0.72))
      if (j) this.line(a, b, nx, ny, p[0], max(1, w + 1))
      a = nx
      b = ny
    }
    for (let j = 0; j <= h; j++) {
      const u = j / h
      const nx = x + dx * u + sin(u * 3.13) * h * bend + sin(u * 6) * 1.2
      const w = max(0, round(radius * sin(u * 3.14) ** 0.72))
      const k = u > 0.78 ? 3 : u > 0.41 ? 2 : 1
      this.span(nx - w, nx + w, y - j, p[k])
      this.span(nx - w, nx, y - j, p[k + 1])
      if (u > 0.13) this.pixel(nx, y - j, p[k + 2])
    }
  }
  tuft(x: number, y: number, h: number, n: number, p = this.leaf) {
    for (let i = 0; i < n; i++) {
      const f = i % 2 === 0 ? -1 : 1
      const scale = 1 - (i / n) * 0.59
      this.sprig(x + this.n(-7, 7), y, h * scale, f * h * (1 - scale + 0.07), min(7, round(h * 0.101)), p)
    }
  }
  moss(x: number, y: number, w: number, p = this.leaf) {
    for (let a = -w; a < w; a += 4) {
      const b = y + abs(a) * 0.12 + this.n(-2, 3)
      const r = this.n(4, 10)
      this.oval(x + a, b + 2, r, r * 0.72, p[1])
      this.oval(x + a, b, r, r * 0.54, p[2])
      this.oval(x + a - 1, b - 2, r - 1, r * 0.41, p[3])
      this.span(x + a - 4, x + a, b - 4, p[this.n(4, 5)])
    }
  }
  flower(x: number, y: number, size = 2, p = rose) {
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5
      const px = x + sin(a) * size * 1.18,
        py = y - cos(a) * size * 1.15
      this.oval(px, py + 1, size + 0.3, size + 0.65, p[1])
      this.oval(px, py, size, size, p[3])
      this.pixel(px - 1, py - 1, p[5])
    }
    this.oval(x, y, size * 0.73, size * 0.73, 0xffd671)
    this.pixel(x, y - 1, milk)
  }
}

export function pebbleHouse(p: Painter, x: number, y: number) {
  const { rock: r } = p
  const roof = [0x343355, 0x763d55, 0xb65351, 0xed7559, 0xffaa61, 0xffe499]
  // Stone foundation with a path of three rounded stepping stones.
  p.oval(x, y + 7, 51, 8, p.sand[1])
  p.oval(x, y + 5, 50, 8, r[1])
  p.stone(x + 14, y - 18, 33, 23)
  p.stone(x - 11, y - 23, 26, 27)
  p.moss(x + 18, y - 40, 16)
  p.tuft(x + 31, y - 32, 21, 4, mint)
  p.flower(x + 38, y - 38, 2)
  // Arched door, recessed planks and a gold round handle.
  const door = x - 12
  for (let j = 0; j < 5; j++) {
    const w = 15 - j
    const c = [ink, r[4], r[3], ink, wood[3]][j]
    p.oval(door, y - 16, w, w, c)
    p.rect(door - w, y - 16, 2 * w + 1, 17, c)
  }
  for (let u = -9; u <= 9; u += 4) {
    const top = y - 16 - sqrt(118 - u * u)
    p.line(door + u, top, door + u, y, wood[1])
    p.line(door + u + 1, top + 1, door + u + 1, y - 6, wood[4])
  }
  p.rect(door - 11, y - 3, 23, 3, wood[1])
  p.rect(door - 11, y - 1, 25, 2, wall[3])
  p.oval(door + 6, y - 11, 2.3, 2.3, wood[0])
  p.oval(door + 6, y - 12, 1.4, 1.4, lamps[1])
  const roundWindow = (a: number, b: number, radius: number) => {
    for (const [i, c] of [ink, wall[3], wall[5], wood[1], lamps[1]].entries())
      p.oval(a, b, radius - i, radius - i, c)
    const s = radius - 4
    p.oval(a, b - 1, s - 0.4, s - 2, lamps[2])
    p.rect(a - 1, b - s, 2, 2 * s + 1, wood[2])
    p.rect(a - s, b - 1, 2 * s + 1, 2, wood[2])
    p.pixel(a - 3, b - 2, milk)
  }
  roundWindow(x + 21, y - 21, 11)
  p.rect(x + 10, y - 11, 23, 4, wood[0])
  p.rect(x + 11, y - 11, 21, 2, wood[4])
  p.rect(x + 9, y - 60, 11, 32, ink)
  p.rect(x + 10, y - 59, 9, 26, wood[2])
  p.rect(x + 10, y - 59, 3, 23, wood[4])
  p.rect(x + 7, y - 62, 15, 6, ink)
  p.rect(x + 8, y - 61, 13, 3, roof[3])
  p.motion.push((time) => {
    light(p, x + 21, y - 21, 29, lamps[1], 0.14 + 0.09 * sin(time * 1.3))
    for (let j = 0; j < 4; j++) {
      const t = (time * 0.235 + j * 0.25) % 1
      const c = round(x + 14 + sin(t * 10 + time * 0.6) * (1 + t * 5) + t * 3),
        b = round(y - 66 - t * 49)
      const s = round(2 + t * 3.2),
        k = 1 - smooth(0.78, 1, t)
      const bg = p.get(c, b)
      p.oval(c, b, s, s, tint(bg, 0xe1ffff, 0.59 * k))
      p.oval(c, b, s - 1, s - 1, tint(bg, 0x449fb7, 0.35 * k))
      p.span(c - 1, c, b - s + 1, tint(bg, milk, k))
    }
  })
  // Tiled roof. Rows fan out as they approach the curved eaves.
  const peak = x - 14
  for (let i = 0; i < 6; i++) {
    const h = y - 68 + i * 5
    for (let j = 0; j <= i + 1; j++) {
      const x0 = peak + (j - i * 0.5 - 0.5) * (i === 0 ? 4 : 10)
      const b = h + cos(j * 2.4) * 0.72
      p.oval(x0, b, 7, 5, roof[0])
      p.oval(x0, b - 1, 6, 4, roof[1])
      p.oval(x0, b - 2, 6, 3, roof[j > i * 0.64 ? 2 : 3])
      p.span(x0 - 5, x0, b - 3, roof[4])
      p.span(x0 - 3, x0 - 2, b - 4, roof[5])
    }
  }
  roundWindow(peak, y - 38, 7)
  p.tuft(x - 9, y - 72, 13, 4, jade)
  p.flower(x - 17, y - 74, 2, sun)
  p.tuft(x - 37, y, 24, 4)
  p.tuft(x + 39, y + 1, 17, 5, jade)
  for (const j of [11, 21, 27]) p.flower(x + j, y - 6 + p.n(-2, 2), 1.7, j === 21 ? sun : rose)
  p.stone(x - 30, y + 1, 8, 4)
  p.stone(x + 36, y + 2, 9, 4)
  p.stone(x + 13, y + 2, 16, 5)
  p.stone(x - 30, y + 5, 12, 5)
  p.tuft(x + 21, y + 8, 9, 4, mint)
  for (let i = 0; i < 4; i++) p.stone(x - 12 - i * 5, y + 3 + i * 6, 12 - i * 1.5, 3, i ? wall : r)
}

function floaters(p: Painter) {
  const { w, r, id } = p
  const lily = (x: number, y: number, s: number, f: number) => {
    const a = id === 2 ? rose : id === 5 ? iris : jade
    const cx = x + f * s * 0.15
    const sway = p.n(7, 15)
    const n = p.n(33, 88)
    for (let j = 1; j <= n; j++) {
      const q = j / n
      const cx = x + f * sin(q * 4.8) * sway,
        m = y + j
      const c = tint(a[2], p.water[2], 0.33 + 0.5 * q)
      p.span(cx, cx + 1, m, c)
      if (j % 9 === 1 && j < n - 4) {
        const d = j % 2 === 0 ? 1 : -1
        p.path([cx, m, cx + 4 * d, m - 3, cx + 7 * d, m - 2], c, 1)
        p.line(cx + 2 * d, m - 1, cx + 5 * d, m + 1, c)
        p.pixel(cx + 4 * d, m - 4, tint(a[4], p.water[2], 0.27 + q * 0.3))
      }
    }
    for (let i = 0; i < 4; i++) {
      const ix = x + f * (r() * s - 0.5 * s)
      const h = p.n(19, 78)
      let lx = ix
      for (let j = 0; j < h; j++) {
        const nx = ix + sin(j * 0.094 + i * 3) * 3
        const b = p.get(clamp(round(nx), 0, w - 1), y + j)
        p.line(lx, y + j - 1, nx, y + j, tint(a[2], b, 0.25 + (j / h) * 0.71))
        lx = nx
      }
    }
    p.oval(cx, y, s, s * 0.172, a[1])
    p.oval(cx, y - 1, s, s * 0.156, a[2])
    p.oval(cx, y - 3, s - 1, s * 0.11, a[3])
    for (let i = -3; i <= 3; i++) p.line(cx, y + 1, cx + s * 0.29 * i, y - 3, a[4])
    p.span(cx - s * 0.66, cx - 0.1 * s, y - round(s * 0.1), a[5])
  }
  for (const side of [-1, 1]) {
    const x = (u: number) => round(side === 1 ? u : w - u)
    for (let i = 0; i < 4; i++) {
      const depth = p.n(12, 38)
      const start = p.n(12, round(w * 0.22))
      lily(x(start), depth, p.n(19, 49), side)
    }
    for (let i = 0; i < 15; i++) {
      const f = r() * 0.25
      const py = p.n(11, 39)
      p.oval(x(w * f), py, p.n(2, 6), 1, mint[p.n(2, 4)])
    }
  }
}

// Separate ledges for the living coral beds, the starfish and the clam.
// The sandy mouth of the channel stays empty for feeding and foraging.
function shoreline(p: Painter) {
  const { w, r, narrow: s, id, sand, rock, leaf } = p
  const cold = id === 0 || id === 1 || id === 4
  const plants = [leaf, cold ? mint : iris, id === 2 ? iris : rose]
  const shades = [rock, wood, wall, sand, rock, wood, rock]
  for (let j = 0; j < w / 9; j++) {
    const a = p.n(0, w - 1),
      b = p.n(338, H - 1)
    p.stone(a, b, p.n(1, 5), p.n(1, 3), shades[p.n(0, 6)])
  }
  for (const f of [-1, 1]) {
    const x = (u: number) => round(f === 1 ? w * u : w - w * u)
    p.poly([x(0), 231, x(0.095), 294, x(0.217), 338, x(0.31), 361, x(0.225), H, x(0), H], rock[0])
    // Two long, gently sloping bluffs lead the eye into the valley.
    for (let j = 0; j < 19; j++) {
      const u = j * 0.015
      const b = round(242 + 110 * sqrt(u * 2.94)) + (f < 0 ? 8 : 0)
      const a = x(u)
      const width = round(p.n(20, 49) * s)
      if (j < 8 || j === 14) p.tuft(a, b - 10, p.n(25, 62) * s, 4, plants[j % 2])
      p.stone(a, b, width, p.n(21, 37))
      if (j % 3 === 1) p.moss(a, b - 22, width * 0.5)
    }
    for (let i = 0; i < 12; i++) {
      const u = 0.068 + r() * 0.186
      const a = x(u),
        b = round(223 + 99 * sqrt(u * 3.3)) + p.n(-6, 13)
      p.stone(a, b, p.n(9, 23) * s, p.n(7, 14), i % 3 ? rock : wood)
      p.moss(a, b - 9, p.n(5, 13) * s)
      if (i % 4 === 1) p.tuft(a, b - 10, p.n(15, 26) * s, 4, plants[i % 3])
      else {
        p.flower(a - 2, b - 14, p.n(2, 3), i % 2 ? sun : rose)
        p.flower(a + 6, b - 11, 1, i % 2 ? rose : sun)
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = x(0.017 + r() * 0.08),
        b = f === 1 ? 237 : 280
      p.tuft(a, b, p.n(58, 114) * s, 6, plants[i % 2])
    }
    if (f === 1) {
      p.stone(x(0.035), 298, 56 * s, 69)
      p.stone(x(0.061), 237, 54 * s, 32)
      p.stone(x(0.083), 218, 31 * s, 13)
      p.moss(x(0.065), 210, 32 * s)
      p.tuft(x(0.072), 204, 33 * s, 5, plants[1])
      p.flower(x(0.11), 206, 2, sun)
    } else {
      p.stone(x(0.028), 334, 55 * s, 49)
      p.stone(x(0.047), 297, 36 * s, 25)
      p.moss(x(0.047), 280, 32 * s)
      p.flower(x(0.068), 273, 2, rose)
    }
    for (let j = 0; j < 24; j++) {
      const u = r() * 0.3
      const a = x(u),
        b = p.n(361, 432) + 23 * u
      const scale = (0.85 + r() * 0.3) * s
      p.stone(a, b, round(p.n(18, 42) * scale), p.n(12, 26))
      if (j % 4 === 0) p.tuft(a, b, p.n(20, 42) * s, 5, plants[j % 3])
    }
    for (let i = 0; i < 7; i++) {
      const a = x(0.116 + r() * 0.167)
      p.tuft(a, p.n(344, 375), p.n(15, 34) * s, 4, plants[i % 3])
    }
    p.stone(x(0.127), 368, 35 * s, 18)
    p.moss(x(0.127), 355, 21 * s)
    for (let i = 0; i < 14; i++) {
      const u = r() * 0.26
      const b = p.n(375, 447),
        a = x(u)
      p.tuft(a, b, p.n(21, 59) * s, 6, plants[i % 3])
      if (i % 3 === 0) p.flower(a, b - 16, p.n(2, 3), i % 2 ? sun : rose)
    }
    for (let i = 0; i < 12; i++) {
      const u = 0.253 + 0.16 * r()
      const b = round(360 + r() * 77),
        a = x(u)
      p.stone(a, b, p.n(5, 13), p.n(3, 8), i % 3 ? rock : wood)
      if (i % 3 === 0) p.tuft(a, b - 4, p.n(9, 19) * s, 4, leaf)
    }
  }
}

function shellOnSand(p: Painter, x: number, y: number, c: number[]) {
  p.oval(x, y + 1, 8, 2, p.sand[2])
  for (let i = -2; i <= 2; i++) {
    const a = x + i * 3,
      b = y - 7 + abs(i)
    p.line(x, y - 1, a, b, c[1], 2)
    p.line(x, y - 2, a, b - 1, c[3], 1)
    p.pixel(a, b - 1, c[5])
  }
  p.span(x - 2, x + 2, y, milk)
}

export function brook(id: number, landmark: (p: Painter, x: number, y: number) => void, aspect = RATIO) {
  const p = new Painter(id, aspect)
  const { w } = p
  p.reflect()
  p.hills()
  if (id < 3) floaters(p)
  horizons[id]?.(p)
  p.bed()
  shoreline(p)
  landmark(p, round(w * (w > 520 ? 0.611 : 0.59)), 322)
  shellOnSand(p, round(w * 0.38), 378, rose)
  shellOnSand(p, round(w * 0.62), 393, sun)
  shellOnSand(p, round(w * 0.45), 417, mint)
  return p
}

const horizons = [null, woods, seaFans, lanterns, overlook, evening]
const landmarks = [pebbleHouse, fernHollow, pearlCradle, moonBridge, windmill, palace]
export function aquascape(id: number, aspect = RATIO) {
  const p = brook(id, landmarks[id], aspect)
  p.pose(0)
  return p
}
const plates = new Map<string, HTMLCanvasElement>()
export function homePainting(id: number, aspect = RATIO) {
  // Keep the two most recently visited glasses for crossfades. Reuse
  // the same painting while the window moves within a single texel.
  const key = id + '-' + round(H * clamp(aspect, 0.42, 3.7))
  let canvas = plates.get(key)
  if (!canvas) canvas = aquascape(id, aspect).canvas()
  plates.delete(key)
  plates.set(key, canvas)
  if (plates.size > 2) plates.delete(plates.keys().next().value!)
  return canvas
}

// A live plate is separate from the postcards. The renderer gets the
// same canvas and typed array on every tick, including during a crossfade.
function stage(id: number, aspect: number) {
  const p = brook(id, landmarks[id], aspect)
  const base = p.color.slice()
  const output = document.createElement('canvas')
  output.width = p.w
  output.height = p.h
  const ctx = output.getContext('2d', { alpha: false })!
  const image = new ImageData(p.w, p.h)
  return { p, base, ctx, image, output, last: -1 }
}
const stages = new Map<string, ReturnType<typeof stage>>()
export function liveHome(id: number, aspect: number, seconds: number) {
  const key = id + '-' + round(H * clamp(aspect, 0.42, 3.7))
  const scene = stages.get(key) ?? stage(id, aspect)
  stages.delete(key)
  stages.set(key, scene)
  if (stages.size > 2) stages.delete(stages.keys().next().value!)
  const step = floor(seconds * 8)
  if (step !== scene.last) {
    const { p, base, ctx, image } = scene
    p.color.set(base)
    p.pose(step / 8)
    p.rgba(image.data)
    ctx.putImageData(image, 0, 0)
    scene.last = step
  }
  return scene
}

function light(p: Painter, x: number, y: number, radius: number, c: number, power = 0.4) {
  x = round(x)
  y = round(y)
  for (let j = -radius; j <= radius; j++)
    for (let i = -radius; i <= radius; i++) {
      const a = x + i,
        b = y + j,
        d = sqrt(i * i + j * j) / radius
      if (d >= 1) continue
      const raw = p.get(a, b)
      if (!raw || lamps.includes(raw)) continue
      p.pixel(a, b, tint(raw, c, round(16 * power * (1 - d) ** 2) / 16))
    }
}
function limb(p: Painter, shape: number[], w: number, palette = wood) {
  for (let j = 0; j < 4; j++) {
    for (let i = 2; i < shape.length; i += 2) {
      const [a, b, c, d] = shape.slice(i - 2, i + 2)
      const f = 1 - i / (shape.length + 2)
      const thickness = round((0.3 + f) * w * [1, 0.85, 0.56, 0.14][j])
      const dx = round(w * f * [0, 0, -0.17, -0.51][j])
      p.line(a + dx, b, c + dx, d, palette[j], max(0, thickness))
    }
  }
}
function woods(p: Painter) {
  const { w, r } = p
  const distant = wood.map((c) => tint(c, p.water[2], 0.64))
  const near = wood.map((c) => tint(c, p.water[3], 0.28))
  for (const f of [-1, 1]) {
    const x = (v: number) => round((f === 1 ? 1 - v : v) * w)
    const g = x(0.135)
    limb(p, [x(0.07), 287, g, 239, x(0.13), 168, x(0.21), 129, x(0.208), 108], 9, distant)
    limb(p, [g, 199, x(0.249), 146, x(0.245), 122, x(0.294), 105], 4, distant)
    for (let i = 0; i < 18; i++) {
      const a = round((r() - 0.42) * w * 0.16 + x(0.235)),
        y = p.n(99, 131)
      p.oval(a, y, p.n(7, 21), p.n(7, 15), tint(jade[p.n(1, 4)], p.water[2], 0.61))
    }
    limb(p, [x(0.084), 327, x(0.058), 228, x(0.111), 189, x(0.065), 126, x(0.077), 79, x(0.135), 35], 14, near)
    limb(p, [x(0.103), 189, x(0.189), 166, x(0.23), 128, x(0.254), 129], 7, near)
    limb(p, [x(0.084), 159, x(0.04), 151, x(0.006), 86], 6, near)
    for (let i = 0; i < 23; i++) {
      const a = round((r() - 0.5) * w * 0.14 + x(0.22)),
        b = p.n(125, 161)
      p.oval(a, b, p.n(8, 18), p.n(5, 11), tint(jade[p.n(1, 4)], p.water[2], 0.36))
    }
    for (let i = 0; i < 14; i++) {
      const a = x(r() * 0.19 + 0.026),
        b = p.n(38, 94)
      p.moss(a, b, p.n(7, 17))
      if (i % 3 === 1) p.flower(a + 2, b - 6, 2, sun)
      if (i % 2) {
        const len = p.n(19, 69)
        for (let j = 0; j < len; j++) {
          const xx = a + sin(j * 0.08) * 4
          p.pixel(xx, j + b, jade[2])
          if (j % 8 === 2) {
            p.oval(xx + 1, j + b, 3, 2, jade[2])
            p.pixel(xx + 2, j + b - 1, jade[4])
          }
        }
      }
    }
  }
}
function fernHollow(p: Painter, x: number, y: number) {
  const w = p.w
  x = round(w * 0.381)
  const r = round(32 * p.narrow)
  p.oval(x, y + 7, 68 * p.narrow, 11, p.sand[1])
  // The fallen trunk is hollow. Spreading roots shelter the small caps.
  const dx = round(-r * 1.7)
  limb(p, [x + dx * 2, y + 8, x + dx, y - 41, x + dx, y - 74, x + dx + 18, y - 98, x + dx + 36, y - 98], 13)
  limb(p, [x + dx - 6, y - 44, x + dx - 22, y - 81, x + dx - 16, y - 127], 8)
  for (let j = 0; j < 9; j++) {
    const a = x + dx + p.n(-25, 16),
      b = y - p.n(63, 105)
    p.tuft(a, b, p.n(17, 32), 4, jade)
  }
  for (let i = dx; i <= 0; i += 3) {
    const a = sin((i + dx) * 0.26)
    p.oval(
      x + i,
      y - r * 0.73 + round(i * 0.25),
      r * (i === dx ? 1.14 : 1),
      r,
      i === dx ? ink : wood[a > 0.77 ? 3 : a > 0.5 ? 2 : a > 0.36 ? 1 : 2]
    )
  }
  const b = y - r * 0.73
  for (const [i, c] of [
    ink,
    wood[3],
    wood[5],
    wood[4],
    wood[2],
    wood[3],
    wood[1],
    wood[0],
    0x18203d
  ].entries()) {
    const size = r * (1.09 - i * 0.059)
    p.oval(x, b, size, size, c)
  }
  p.moss(x + dx * 0.58, b - r * 0.99, abs(dx) * 0.48)
  p.moss(x + 2, b - r, r * 0.67)
  p.stone(x - r, y + 3, 16, 9)
  p.stone(x + r, y + 1, 14, 7)
  const cap = (a: number, b: number, s: number, col: number[]) => {
    const h = round(s * 1.28)
    p.oval(a, b - h * 0.4, s * 0.39, h * 0.59, wood[0])
    p.oval(a, b - h * 0.4, s * 0.3, h * 0.56, wall[4])
    p.oval(a, b - h * 0.53, s * 0.16, h * 0.3, wall[5])
    p.oval(a, b - h, s + 1, s * 0.64, col[0])
    p.oval(a, b - h - 1, s, s * 0.64, col[3])
    p.oval(a - 2, b - h - s * 0.25, s * 0.76, s * 0.38, col[4])
    p.oval(a, b - h * 0.8, s - 1, s * 0.22, col[1])
    p.oval(a - s * 0.33, b - h - 4, s * 0.18, s * 0.22, milk)
    p.oval(a + s * 0.45, b - h - 2, s * 0.14, s * 0.14, lamps[2])
  }
  cap(x + r + 3, y - 5, 11, rose)
  cap(x + r + 18, y, 7, sun)
  cap(x + dx + 8, y - r * 1.95, 8, sun)
  cap(x - r, y, 9, rose)
  p.tuft(x - 20, y + 9, 22, 5, mint)
  p.tuft(x + 23, y + 5, 21, 5, jade)
  p.moss(x, y + 4, 11)
  for (let i = 0; i < 23; i++) {
    const a = p.n(0, w - 1),
      b = p.n(113, 328)
    p.motion.push((time) => {
      const phase = i * 2.86 + time * 0.56
      const u = round(a + sin(phase) * 9),
        v = round(b + cos(phase * 1.4) * 7)
      const glow = 0.44 + 0.35 * sin(phase * 2.27)
      light(p, u, v, 13, lamps[1], glow)
      p.oval(u, v, 1.32, 1.32, tint(p.get(u, v), lamps[1], glow + 0.21))
      p.pixel(u, v - 1, lamps[2])
    })
  }
}
function seaFans(p: Painter) {
  const { r, w } = p
  const fan = (x: number, y: number, v: number, d: number, steps: number, pal: number[]) => {
    const a = x + cos(v) * d,
      b = y + sin(v) * d
    p.line(x, y, a, b, pal[1], max(1, steps))
    p.line(x - 1, y - 1, a - 1, b - 1, pal[steps > 2 ? 2 : 3], max(1, steps - 2))
    if (!steps) {
      p.oval(a, b, 1, 2, pal[4])
      return
    }
    fan(a, b, v + r() * 0.64, d * 0.68, steps - 1, pal)
    fan(a, b, v - r() * 0.62, d * 0.71, steps - 1, pal)
  }
  for (const side of [-1, 1]) {
    for (let n = 0; n < 4; n++) {
      const x = (0.015 + r() * 0.19) * w,
        y = p.n(201, 352),
        d = p.n(39, 69)
      const a = side === 1 ? x : w - x
      const colors = (n === 3 ? rose : iris).map((c) => tint(c, p.water[n === 3 ? 3 : 2], 0.57))
      fan(a, y, -1.54 + side * 0.06, d, 6, colors)
    }
    // Pearl swags under the glass.
    for (let i = 0; i < 24; i++) {
      const d = w * (0.01 + i * 0.011)
      const a = side === 1 ? d : w - d,
        b = round(36 + 62 * sin((TAU * i) / 46))
      p.oval(a, b, 3, 4, iris[2])
      p.oval(a, b - 1, 3, 3, iris[4])
      p.oval(a - 1, b - 2, 1, 1, 0xfffedf)
    }
  }
}
function pearlCradle(p: Painter, x: number, y: number) {
  const { narrow: s } = p
  const b = y - 14
  p.oval(x, y + 9, 62 * s, 8, p.sand[1])
  p.stone(x, y + 3, 54 * s, 8)
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.265
    const len = 65 + cos(a) * 5
    const u = x + len * sin(a) * s * 0.78,
      v = b - len * cos(a)
    for (let k = 0; k < 5; k++) {
      const r = 12 - k * 2
      p.line(x - (k > 2 ? 3 : 0), b, u - (k > 2 ? 3 : 0), v, rose[k], r)
    }
    p.oval(u - 2, v - 3, 5, 6, 0xffeaba)
    p.pixel(u, v - 4, milk)
  }
  p.oval(x, b + 1, 53 * s, 14, rose[0])
  p.oval(x, b - 2, 48 * s, 10, rose[1])
  p.oval(x, b - 4, 40 * s, 7, iris[1])
  light(p, x, b - 26, 55, 0xffffcd, 0.46)
  // A sleepy pearl with tiny glints on its upper left.
  const py = b - 22
  const shell = [iris[0], 0x836bae, 0xb88dcc, 0xc4b2ff, 0xa1d6ef, 0xffebf1, 0xfffedd]
  for (let j = 0; j < shell.length; j++) {
    p.oval(x - j * 0.69, py - j * 1.06, 25 - j * 1.84, 25 - j * 2.02, shell[j])
  }
  p.oval(x - 12, py - 13, 5, 4, 0xffffff)
  p.oval(x - 5, py - 17, 1.4, 1.4, 0xffffff)
  for (const dx of [-9, 9]) {
    p.oval(x + dx + Math.sign(dx) * 2, py + 6, 4, 2, 0xff9caa)
    p.motion.push((time) => {
      if (time % 12 < 8.25 || abs((time % 12) - 10) < 0.16) {
        p.path([x + dx - 3, py + 1, x + dx, py + 3, x + dx + 3, py + 1], ink, 1)
      } else {
        p.oval(x + dx, py + 1, 2.75, 3.5, ink)
        p.oval(x + dx - 1, py - 1, 1, 1, milk)
      }
    })
  }
  p.path([x - 2, py + 5, x, py + 6, x + 2, py + 5], ink)
  for (let j = -4; j <= 4; j++) {
    const u = x + j * 9 * s
    const v = b + 5 - j * j * 0.72
    p.line(x + j * 5 * s, y + 3, u, v, rose[1], 8)
    p.line(x + j * 5 * s, y + 1, u, v - 1, rose[3], 6)
    p.oval(u, v - 3, 6, 4, rose[4])
    p.span(u - 3, u + 3, v - 6, rose[5])
  }
  p.tuft(x - 45 * s, y + 5, 26, 4, mint)
  p.tuft(x + 42 * s, y + 8, 32, 4, iris)
  p.flower(x + 32 * s, y + 5, 3, sun)
  p.motion.push((time) => {
    for (const dx of [-24, -14, 24]) {
      const shine = 0.5 + 0.5 * cos(time * 1.9 + dx * 0.28)
      p.spark(x + dx, b - 39 - abs(dx) * 0.5, 2 + round(shine * (dx === 24 ? 5 : 3)), lamps[2])
    }
  })
}

function lantern(p: Painter, x: number, y: number, s: number) {
  light(p, x, y, round(s * 4), lamps[0], 0.45)
  p.line(x, y, x, y + s * 2.2, wood[2])
  p.rect(x - 1, y + s * 1.85, 3, s * 0.7, rose[3])
  p.oval(x, y, s, s * 1.24, wood[0])
  p.oval(x, y, s - 1, s * 1.13, rose[2])
  p.oval(x, y, s * 0.72, s * 1.01, lamps[0])
  p.oval(x - 1, y, s * 0.34, s * 0.89, lamps[1])
  p.span(x - s * 0.9, x + s * 0.9, y - s * 0.82, wall[1])
  p.span(x - s * 0.84, x + s * 0.84, y + s * 0.82, wood[1])
  p.span(x - s * 0.64, x + s * 0.64, y - s, lamps[2])
}
function lanterns(p: Painter) {
  const { w, narrow: s } = p
  const tiles = round(w / 260)
  const n = max(1, tiles)
  const y = (x: number) => 24 + 48 * abs(sin((Math.PI * x * n) / w))
  for (let i = 0; i < w; i++) {
    p.pixel(i, y(i), wood[0])
    p.pixel(i, y(i) + 1, wood[3])
  }
  for (let i = 0; i < n * 6; i++) {
    const x = round((w * (i + 0.5)) / (n * 6))
    const top = y(x),
      b = top + p.n(14, 23)
    p.line(x, top, x, b, wood[1])
    lantern(p, x, b, round(s * 8))
    p.motion.push((time) => {
      light(p, x, b, 23, lamps[1], 0.28 + 0.19 * sin(time * 1.33 + i * 0.93))
      const u = round(x + sin(time * 1.19 + i) * 1.35)
      p.oval(u, b - 1, 1, 3, lamps[2])
    })
  }
  for (const f of [-1, 1]) {
    const x = (u: number) => round(w * (f === 1 ? 1 - u : u))
    for (let i = 0; i < 3; i++) {
      const h = p.n(35, 72),
        a = x(0.014 + 0.09 * i),
        b = p.n(255, 292)
      const c = tint(p.rock[0], p.water[2], 0.53)
      p.rect(a - 7, b - h, 15, h, c)
      p.rect(a - 11, b - h + 5, 23, h * 0.67, c)
      for (let j = 0; j < 3; j++) {
        const y = b - h - j * 16,
          d = 29 - j * 5
        p.rect(a - 9, y - 14, 19, 19, c)
        p.poly(
          [
            a - d,
            y - 5,
            a - 11,
            y - 10,
            a,
            y - 21,
            a + 12,
            y - 10,
            a + d,
            y - 5,
            a + d + 3,
            y - 9,
            a + d,
            y,
            a - d,
            y
          ],
          c
        )
        p.rect(a - 5, y - 1, 2, 5, p.sand[3])
        p.rect(a + 1, y - 1, 2, 5, p.sand[3])
      }
      p.line(a, b - h - 48, a, b - h - 67, c)
    }
    const c = wood.map((t) => tint(t, iris[1], 0.52))
    // Blossom-laden boughs cup the ends of the lantern string.
    limb(p, [x(0), 236, x(0.044), 181, x(0.039), 145, x(0.092), 119, x(0.202), 104], 10, c)
    limb(p, [x(0.044), 153, x(0.109), 141, x(0.173), 141], 5, c)
    limb(p, [x(0.119), 115, x(0.146), 94, x(0.173), 91], 3, c)
    for (const [u, v, r] of [
      [0.018, 137, 26],
      [0.077, 118, 24],
      [0.113, 143, 17],
      [0.164, 139, 13],
      [0.157, 93, 19],
      [0.198, 105, 18]
    ]) {
      const root = x(u)
      for (let i = 0; i < 18; i++) {
        const a = root + p.n(-r, r) * s,
          b = v + p.n(-10, 9)
        const d = p.n(5, 11)
        p.oval(a, b, d, d * 0.67, rose[1])
        p.oval(a - 1, b - 3, d, d * 0.61, rose[2])
        p.oval(a - 2, b - 5, d * 0.82, d * 0.42, rose[3])
        if (i % 2 === 1) p.flower(a, b - 7, 1.9, rose)
      }
    }
    p.motion.push((time) => {
      for (let i = 0; i < 8; i++) {
        const t = (time * 0.096 + i * 0.479) % 1
        const a = x(0.092 + i * 0.013 + 0.038 * sin(i * 12 + t * 7))
        const b = 124 + 107 * t
        const color = tint(rose[4], p.water[3], t * 0.74)
        p.oval(a, b, 1.4 + 0.6 * sin(time * 1.73 + i), 1, color)
        p.pixel(a - 1, b + 1, rose[3])
      }
    })
  }
}
function moonBridge(p: Painter, cx: number, y: number) {
  const { w, narrow: s } = p,
    x = round(w * 0.5),
    width = round(min(167 * s, w * 0.26))
  const base = y - 4
  const h = (u: number) => round(base - 47 * sqrt(max(0, 1 - (u / width) ** 2)))
  const lacquer = [0x332348, 0x731c45, 0xb33753, 0xde5645, 0xff995e, 0xffde97]
  for (let i = -width; i <= width; i++) {
    const b = h(i),
      a = x + i
    p.rect(a, b, 1, 13, wood[0])
    p.rect(a, b + 3, 1, 7, wood[1])
    p.rect(a, b + 2, 1, 3, lacquer[3])
    p.pixel(a, b + 6, i % 13 === 0 ? wood[0] : wood[2])
    p.rect(a, b - 17, 1, 5, lacquer[1])
    p.rect(a, b - 16, 1, 2, lacquer[3])
    p.pixel(a, b - 17, lacquer[4])
    p.pixel(a, b - 7, lacquer[1])
  }
  for (let i = -7; i <= 7; i++) {
    const u = round((width * i) / 7),
      a = x + u,
      b = h(u)
    p.rect(a - 3, b - 23, 7, 30, lacquer[0])
    p.rect(a - 2, b - 22, 5, 28, lacquer[2])
    p.rect(a - 2, b - 22, 2, 27, lacquer[3])
    p.rect(a - 4, b - 23, 9, 3, lacquer[0])
    p.rect(a - 4, b - 24, 9, 2, lacquer[5])
    if (abs(i) === 5 || !i) {
      p.line(a, b - 23, a, b - 48, wood[0], 1)
      p.line(a - 7, b - 48, a + 7, b - 48, wood[0], 1)
      lantern(p, a, b - 37, 7)
    }
  }
  for (const f of [-1, 1]) {
    const a = x + width * f
    p.stone(a, y, 29, 15)
    p.stone(a - 16 * f, y + 9, 28, 7)
    p.tuft(a + 5 * f, y - 9, 28, 7, rose)
    p.tuft(a - 23 * f, y + 8, 22, 4, jade)
    p.flower(a - 13 * f, y, 2, sun)
  }
  void cx
}
function cloud(p: Painter, x: number, y: number, size: number, shade: number) {
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 6; i++) {
      const a = x + size * (i - 2.5) * 0.71,
        r = size * (0.58 + sin(i * 0.59) * 0.78)
      const c = k ? tint(p.water[1], milk, shade) : tint(p.water[2], iris[4], 0.47)
      p.oval(a, y + (k ? -4 : 0), r, r * 0.75, c)
      p.span(a - size, a + size, y + r * 0.61 - (k ? 5 : 0), c)
    }
}
function overlook(p: Painter) {
  const { w } = p
  for (let i = 0; i < 22; i++) {
    const a = p.n(1, w - 2),
      b = p.n(54, 247)
    if (b > 103 && abs(a / w - 0.5) < 0.35) continue
    cloud(p, a, b, p.n(6, 17), 0.48)
  }
  for (let i = 0; i < 13; i++) {
    const a = p.n(0, w),
      b = p.n(207, 263)
    const size = p.n(11, 23)
    const c = tint(p.water[3], p.rock[2], 0.31)
    p.poly([a - size, b, a + size, b, a, b + size * 1.85], c)
    p.oval(a, b, size, 5, tint(mint[3], p.water[2], 0.35))
    for (let j = -1; j <= 1; j++) {
      const x = a + j * 6,
        h = p.n(10, 22)
      p.line(x, b, x, b - h, c)
      p.poly([x - 5, b - h + 7, x, b - h - 6, x + 5, b - h + 7], c)
      p.poly([x - 6, b - h + 11, x, b - h, x + 6, b - h + 11], c)
    }
    cloud(p, a + 8, b + 12, size * 0.54, 0.15)
  }
}
function windmill(p: Painter, x: number, y: number) {
  const base = round(x - p.w * 0.027)
  p.oval(base, y + 3, 58, 9, p.sand[1])
  const roof = [ink, 0x70395f, 0xb85560, 0xf17566, 0xffb160, 0xffe78c]
  for (let j = -1; j <= 1; j++) {
    const a = base + 36 * j,
      s = j === 0 ? 1 : 0.59
    const h = round(73 * s)
    p.poly([a - 24 * s, y, a - 17 * s, y - h, a + 17 * s, y - h, a + 24 * s, y], ink)
    p.poly([a - 21 * s, y, a - 15 * s, y - h, a + 15 * s, y - h, a + 21 * s, y], wall[5])
    p.poly([a + 7 * s, y, a + 7 * s, y - h, a + 14 * s, y - h, a + 21 * s, y], wall[3])
    p.rect(a - 8 * s, y - 15 * s, 16 * s + 1, 16 * s, wood[1])
    p.oval(a, y - 16 * s, 8 * s, 8 * s, wood[1])
    for (let i = -1; i <= 1; i++) p.rect(a + i * 4 * s, y - 18 * s, 2 * s, 18 * s, wood[3])
    p.oval(a, y - 34 * s, 7 * s, 7 * s, wood[0])
    p.oval(a, y - 34 * s, 5 * s, 5 * s, 0x6a9eca)
    p.line(a - 3 * s, y - 36 * s, a, y - 38 * s, milk)
    p.poly([a - 24 * s, y - h + 1, a, y - h - 27 * s, a + 24 * s, y - h + 1], ink)
    p.poly([a - 20 * s, y - h - 1, a, y - h - 24 * s, a + 20 * s, y - h - 1], roof[2])
    p.poly([a - 19 * s, y - h - 2, a, y - h - 24 * s, a + 4 * s, y - h - 2], roof[3])
    p.line(a - 20 * s, y - h - 2, a, y - h - 24 * s, roof[4], 1)
    p.span(a - 22 * s, a + 20 * s, y - h, roof[4])
  }
  for (const f of [-1, 1]) {
    p.tuft(base + 54 * f, y, 22, 4)
    p.stone(base + 27 * f, y, 21, 5)
    for (let j = 0; j < 7; j++) p.flower(base + f * (20 + 6 * j), y - p.n(0, 10), p.n(1, 3), j % 2 ? sun : rose)
  }
  p.motion.push((time) => blades(p, base, y - 68, 0.32 + time * 0.31))
}
function blades(p: Painter, x: number, y: number, theta: number) {
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + theta,
      dx = cos(a),
      dy = sin(a)
    const q = (i: number, j: number) => [x + dx * i + dy * j, y + dy * i - dx * j]
    p.poly([...q(13, 0), ...q(52, 0), ...q(52, 12), ...q(12, 6)], wood[1])
    p.poly([...q(14, 1), ...q(51, 1), ...q(51, 11), ...q(14, 5)], wall[5])
    p.path([...q(6, 0), ...q(53, 0)], wood[0], 1)
    p.path([...q(6, 0), ...q(53, 0)], wood[3])
    for (let j = 17; j <= 51; j += 6) p.path([...q(j, 1), ...q(j, 4 + j * 0.127)], wall[3])
    p.path([...q(48, 1), ...q(48, 10)], rose[2], 1)
  }
  p.oval(x, y, 7, 7, ink)
  p.oval(x, y - 1, 6, 6, wood[4])
  p.oval(x, y - 1, 4, 4, wood[2])
  p.oval(x - 1, y - 2, 2, 2, lamps[1])
}

function evening(p: Painter) {
  const { w, r } = p
  const x = round(w * 0.288),
    y = round(H * 0.278)
  light(p, x, y, 95, 0xffdeb0, 0.66)
  for (let j = -37; j <= 37; j++)
    for (let i = -37; i <= 37; i++) {
      const q = i * i + j * j
      if (q > 34 * 34 || (i - 15) ** 2 + (j + 11) ** 2 < 30 ** 2) continue
      p.pixel(x + i, y + j, q > 31 * 31 ? lamps[1] : q > 27 * 27 ? lamps[2] : milk)
    }
  for (let i = 0; i < round(w * 0.138); i++) {
    const a = p.n(0, w),
      b = p.n(38, 279),
      s = p.n(1, 4)
    if ((a - x) ** 2 + (b - y) ** 2 < 42 ** 2) continue
    if (r() < 0.28) light(p, a, b, s * 4, 0xffdf8f, 0.52)
    const color = [iris[5], mint[4], lamps[1], milk][p.n(0, 3)]
    if (s < 3) p.spark(a, b, s, color)
    else
      p.motion.push((time) => {
        const glow = 0.48 + 0.48 * sin(a * 0.16 + b * 0.05 + time * 1.76)
        p.spark(a, b, 2 + round(glow * s), tint(p.get(a, b), color, 0.32 + glow * 0.68))
      })
  }
  for (let i = 0; i < 18; i++) {
    const a = p.n(1, w),
      b = p.n(213, 296),
      s = p.n(5, 15)
    const tone = tint(p.rock[0], p.water[3], 0.54)
    p.rect(a - s, b, s * 2, 332 - b, tone)
    p.oval(a, b, s, s + 5, tone)
    p.line(a, b, a, b - 3 * s, tone)
    for (let j = 0; j < 5; j++) p.rect(a + p.n(-s + 2, s - 2), b + p.n(2, 21), 1, 3, iris[3])
  }
}
function palace(p: Painter, x: number, y: number) {
  const s = p.narrow
  const tower = (a: number, b: number, r: number, h: number) => {
    const roof = b - h
    p.rect(a - r, roof, 2 * r + 1, h, ink)
    p.rect(a - r + 2, roof, 2 * r - 3, h, iris[2])
    p.rect(a - r + 2, roof, r, h, iris[3])
    p.rect(a - r + 4, roof, 3, h, iris[4])
    for (let i = 0; i < 2; i++) {
      const y = roof + i * round(h * 0.66)
      p.rect(a - r - 2, y, 2 * r + 5, 6, wood[1])
      p.rect(a - r - 2, y, 2 * r + 5, 2, lamps[1])
      p.rect(a - r - 2, y + 2, 2 * r + 5, 2, wall[3])
    }
    for (let j = -1; j <= 1; j++) {
      const x = round(a + j * r * 0.53),
        y = roof + 14
      const k = round(r * 0.16)
      p.rect(x - k - 1, y, k * 2 + 3, 12, iris[0])
      p.oval(x, y, k + 1, k * 1.29, iris[0])
      p.rect(x - k, y, k * 2 + 1, 10, lamps[1])
      p.oval(x, y, k, k * 1.17, lamps[2])
      if (r >= 15) p.line(x, y, x, y + 10, wood[3])
    }
    // Pointed onion dome with bands of gold leaf.
    for (let i = 0; i < r * 1.71; i++) {
      const t = i / (r * 1.71)
      const d = round((1 - t) ** 2 * r * 0.98 + r * 0.57 * sin(t * Math.PI * 1.12) ** 2 * (1 - t ** 5))
      const y = roof - i - 1
      p.span(a - d - 1, a + d + 1, y, ink)
      p.span(a - d, a + d, y, 0x463579)
      p.span(a - d + 1, a + d * 0.54, y, 0x7263cc)
      p.span(a - d + 1, a - d * 0.49, y, 0x9b96ee)
      p.pixel(a, y, lamps[0])
      p.pixel(a + d * 0.61, y, wall[3])
      p.pixel(a - d * 0.65, y, lamps[1])
    }
    p.line(a, roof - r * 1.35, a, roof - r * 2, lamps[1])
    light(p, a, roof - 2 * r, 16, lamps[1], 0.4)
    p.spark(a, roof - 2 * r, 4, lamps[2])
  }
  p.oval(x, y, 81 * s, 15, p.rock[1])
  for (const f of [-1, 1]) tower(x + round(34 * f * s), y, 10, 84 + 8 * f)
  for (const f of [-1, 1]) tower(x + round(54 * f * s), y, 15, 51 - 4 * f)
  tower(x, y, 25, 74)
  for (const f of [-1, 1]) {
    tower(x + round(26 * f * s), y, 9, 39)
    p.tuft(x + round(55 * f * s), y, 30, 6, mint)
    p.stone(x + round(48 * f * s), y + 5, 25, 9)
    p.flower(x + round(52 * f * s), y + 2, 3, iris)
  }
  for (let j = 0; j < 4; j++) {
    const radius = 15 - j * 2
    const c = [ink, lamps[1], 0x61296c, lamps[2]][j]
    p.rect(x - radius, y - 18, radius * 2 + 1, 21, c)
    p.oval(x, y - 17, radius, radius * 1.26, c)
  }
  for (let i = 0; i < 4; i++) {
    p.rect(x - 14 - i * 2, y + 2 + i * 3, 29 + i * 4, 3, iris[1])
    p.rect(x - 14 - i * 2, y + 2 + i * 3, 29 + i * 4, 2, iris[4])
  }
  light(p, x, y - 17, 38, lamps[1], 0.49)
}
