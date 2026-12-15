import { banks } from './bedscape.ts'
import { placeExhibit } from './monuments.ts'
import { Tile, tint } from './pixels.ts'
import { random, clamp } from './math.ts'
import { artHeight, meniscus, fractal, step, pickRamp } from './coastline.ts'
const { sin, cos, floor, round, abs, pow, sqrt, min, max } = Math
// Atmospheric distance under water has its own value ramp. The far
// bank inherits the color of the water, even when the rocks are warm.
const water = [
  [0xabcfc2, 0x74adb0, 0x487e89, 0x376477, 0x284d5b, 0x142f41],
  [0xc3d2a0, 0x83b197, 0x578f85, 0x326869, 0x274c51, 0x17333e],
  [0xffe3bc, 0xc5b4a6, 0x928499, 0x6d687e, 0x494f70, 0x30364d],
  [0xffcd87, 0xd89971, 0x92717a, 0x625873, 0x453e61, 0x222c46],
  [0xc9e8e7, 0x9ec9dd, 0x729dc1, 0x517399, 0x385979, 0x253956],
  [0xd5b4c2, 0x9588bb, 0x6b70a2, 0x475488, 0x37416b, 0x262749]
]
const slate = [
  [0x0d2028, 0x172f36, 0x304147, 0x475a59, 0x6e7870, 0x9c9c7a, 0xcab385],
  [0x101f28, 0x1d3332, 0x34483b, 0x4f604d, 0x718064, 0xa79c79, 0xc9b186],
  [0x251e32, 0x362e40, 0x504152, 0x725665, 0x9e7777, 0xbc9282, 0xe5bd95],
  [0x201f32, 0x332e3e, 0x503846, 0x795453, 0x976251, 0xb78264, 0xd69975],
  [0x152538, 0x22334b, 0x334862, 0x526982, 0x7a8792, 0xa5afb3, 0xd5d6ca],
  [0x171929, 0x232840, 0x363453, 0x4e4c70, 0x676294, 0x9885aa, 0xd1a7c8]
]
export const plants = [
  [0x102b32, 0x164039, 0x2b5743, 0x4c7851, 0x719958, 0xabc36f, 0xd0d788],
  [0x112c32, 0x1c4235, 0x28553a, 0x407e46, 0x79a94f, 0xb2d166, 0xdbe188],
  [0x262338, 0x492b43, 0x6c4352, 0x975967, 0xbc7674, 0xe79882, 0xffc899],
  [0x282034, 0x462836, 0x642f38, 0x964841, 0xb96b3e, 0xe59a53, 0xffcf81],
  [0x10243b, 0x1a394a, 0x285359, 0x367e7a, 0x58a59b, 0x9ccbaf, 0xcde1ca],
  [0x181b38, 0x302852, 0x473c73, 0x6d5497, 0xab75a1, 0xe0a3c7, 0xffcecb]
]
const tea = [0x1e222a, 0x392a29, 0x513837, 0x87544a, 0xb36e4b, 0xdd9152, 0xe6be72]
const cedar = [0x121c26, 0x1d2d31, 0x343739, 0x49423e, 0x675851, 0x9f8263, 0xc6ad83]
export class RiverBed extends Tile {
  r: () => number
  id: number
  stone: number[]
  leaf: number[]
  pool: number[]
  accent: number[]
  scale: number
  constructor(w: number, id: number, empty = false, exhibit = false) {
    super(w, artHeight)
    this.id = id
    this.r = random(35775 + w * 71 + id * 2131)
    this.stone = slate[id]
    this.leaf = plants[id]
    this.pool = water[id]
    this.accent = id < 2 ? tea : id === 2 ? plants[1] : id === 3 ? plants[0] : id === 4 ? plants[2] : plants[4]
    this.scale = clamp(w / 770, 0.49, 1.2)
    this.column()
    this.distance(empty)
    this.shore()
    if (id < 2 || empty) this.logs(empty)
    if (!empty) banks(this, id, this.pool, this.leaf)
    this.rockery(empty)
    if (exhibit) placeExhibit(this, id, this.pool)
    this.shafts()
    this.underside()
  }
  n(a: number, b: number) {
    return a + floor((b + 1 - a) * this.r())
  }
  private column() {
    const { w, pool } = this
    const tintSun = [0xfffbc2, 0xfbeb9a, 0xffdda5, 0xffcb75, 0xe5faf5, 0xffc6db][this.id]
    for (let y = meniscus - 4; y < this.h; y++) {
      const t = clamp((y - meniscus) / (this.h - meniscus))
      const scale = step(t ** 0.84, 49),
        base = pickRamp(pool, scale)
      for (let x = 0; x < w; x += 2) {
        const fx = x / w
        const d = (fx - 0.465 + t * 0.19) * 1.7
        const sun = clamp(1.03 - t * 1.08 - abs(d)) ** 2
        const shadow = step(clamp(2.93 * (fx - 0.5) ** 2 * (0.74 + t) + 0.028 * sin(x * 0.013 + y * 0.057)), 22)
        const c = tint(tint(base, pool[5], shadow * 0.83), tintSun, step(sun * 0.45, 23))
        this.span(x, x + 1, y, c)
      }
    }
  }
  private distance(empty: boolean) {
    const { w, r, pool } = this
    // Receding shelves of aquatic grass. A gap between the two banks
    // doubles as the open swimming lane for the fish.
    for (let layer = 0; layer < 4; layer++) {
      const n = fractal(w, r, 0, 15, 0.62)
      const top = 357 + layer * 25
      const size = layer + 2
      const a = tint(pool[4], pool[5], layer * 0.23)
      const b = tint(a, pool[1], 0.34 - 0.05 * layer)
      for (let x = 0; x < w; x++) {
        const j = x / w
        const edge = abs(j - 0.49) * 2
        const y = round(top + n[x] - edge ** 3 * (129 + layer * 9) - 22 * cos(j * 11 + layer * 1.73 + this.id))
        const c = tint(a, b, r() * 0.55 + 0.3)
        this.line(x, y, x, 476, c)
        if (x % size === 0 && r() < 0.88) {
          const h = 4 + round((0.2 + 0.8 * edge) * r() * 57 * (empty ? 0.44 : 1))
          const dark = tint(a, b, 0.2 + r() * 0.56)
          const bend = sin(x) * 10
          this.oval(x, y + 5, h * 0.64, h * 0.64, c)
          for (let i = 0; i < 7; i++) {
            const height = h * (r() * 0.65 + 0.45),
              dx = this.n(-8, 8),
              width = round(r() * size * 0.38)
            const stem = x + dx
            for (let sy = 0; sy < height; sy++) {
              const k = sy / height
              const u = stem + k * (dx + bend) + sin(sy * 0.19) * 2
              const half = width * (0.8 + cos(k * 5) * 0.39)
              this.span(u - half, u + half, y - sy, i === 0 ? dark : c)
            }
          }
        }
      }
    }
  }
  private shore() {
    const { r, w, stone, pool } = this
    const n = fractal(w, r, 0, 5, 0.58)
    const light = tint(stone[6], 0xffda9f, 0.32)
    const silt = tint(stone[4], pool[2], 0.45)
    for (let y = 385; y < this.h; y++) {
      const f = (y - 385) / 156
      const bias = sin(y * 0.245) * 6 + 14 * sin(y * 0.073)
      for (let x = 0; x < w; x++) {
        const u = x / w
        const dx = (x - w * 0.5 + bias) / w
        const z = y - 409 - n[x] - 14 * dx + sin(x * 0.033) * 3 + sin((x - 20) * 0.087) * 0.68
        if (z < 0) continue
        const paths = sin(z * 0.09 + 0.3 * sin(x * 0.062)) * 0.046 + cos(y * 0.21 + x * 0.015) * 0.039
        const L = clamp(0.62 + paths - 0.07 * cos(u * 19 + this.id) - 5.7 * dx * dx + 0.42 * f - 1.24 * f ** 5)
        const warm = tint(stone[1], silt, L)
        let c = tint(warm, light, clamp(step(L * L * 0.98, 15)))
        if (z < 11) c = tint(c, pool[3], (1 - z / 11) * 0.48)
        this.pixel(x, y, c)
      }
    }
    // Silty ripples drift into the light, broken by small pieces of gravel.
    for (let i = 0; i < w * 7.7; i++) {
      const x = this.n(0, w - 1),
        y = this.n(410, 539)
      const g = (y - 410) / 132,
        sz = 0.3 + r() * r() * g
      const b = this.get(x, y)
      const c = tint(b, r() > 0.53 ? light : stone[1], 0.13 + r() * 0.3)
      this.span(x, x + sz * (r() < 0.15 ? 12 : 2), y, c)
      if (i % 17 === 0) this.stoneAt(x, y, 1 + sz * 6 * r(), 1 + g * r() * 3, stone, r() * 0.8 + 0.04)
    }
  }
  stoneAt(x: number, y: number, rx: number, ry: number, p: number[], light: number, plant = false) {
    const { r } = this
    x = round(x)
    y = round(y)
    const tilt = (r() - 0.5) * 0.5,
      bend = (r() - 0.5) * 0.46
    const direction = x < this.w * 0.5 ? 1 : -1
    const c = tint(this.get(x, y) || p[1], p[0], 0.51)
    this.oval(x - direction * rx * 0.25, y + ry * 0.76, rx * 1.16, ry * 0.33, c)
    const top = this.n(0, 21)
    for (let j = -round(ry); j <= ry; j++) {
      const f = j / ry
      const span = rx * pow(max(0, 1 - abs(f) ** 2.8), 0.44)
      const offset = rx * tilt * f
      const xl = round(-span * (1 + bend * f) + offset - r() * 0.78),
        xr = round(span * (1 - bend * f) + offset + r() * 0.78)
      for (let i = xl; i <= xr; i++) {
        const u = (i * direction) / rx,
          v = j / ry
        const angle = v + 0.27 * u + tilt
        const lit = u > 0.46 - v * 0.53 ? 1 : 0
        const grain = sin((x + i) * 0.27 + (y + j) * 0.091) + 0.64 * sin(0.41 * (y + j) + top)
        let val = angle < -0.27 + 0.18 * u + 0.076 * grain ? 0.8 : angle < 0.32 ? 0.42 : 0.25
        if (lit) val += 0.19
        if (v > 0.64 || u < -0.7) val -= 0.18
        if (v < -0.83) val += 0.16
        const moss = plant && v < -0.24 + 0.13 * grain + 0.135 * sin(i * 0.16 + top) + r() * 0.18
        const row = moss ? this.leaf : p
        const band = clamp(round((val + grain * 0.056 + r() * 0.119) * light * 5.5), 0, 6)
        this.pixel(x + i, y + j, row[band])
      }
    }
    if (rx > 11) {
      const x1 = x + this.n(-7, 7)
      this.path(
        [
          x1 - rx * 0.76,
          y - ry * 0.41,
          x1 - rx * 0.26,
          y - ry * 0.45,
          x1 + rx * 0.06,
          y - ry * 0.21,
          x1 + rx * 0.35,
          y - ry * 0.25
        ],
        p[1]
      )
      this.span(x1 - rx * 0.24, x1 - 2, y - ry * 0.46, p[round(4 * light)])
      for (let i = 0; i < rx * 0.9; i++) {
        const u = x + this.n(-rx * 0.8, rx * 0.7),
          v = y + this.n(-ry * 0.58, ry * 0.4)
        this.span(u, u + r() * rx * 0.12, v, tint(this.get(round(u), round(v)) || p[2], p[1], r() * 0.75))
      }
    }
  }
  weed(x: number, y: number, h: number, p: number[], light: number, fine = false) {
    const { r } = this
    const count = this.n(8, 15)
    for (let j = 0; j < count; j++) {
      const width = h * (0.014 + 0.035 * r()) * (fine ? 0.39 : 1)
      const length = h * (0.24 + 0.8 * r())
      const lean = (j / count - 0.48) * 1.32 + (r() - 0.5) * 0.31
      const angle = r() * 5
      const phase = r() * 7
      const top = light * (0.46 + r() * 0.48)
      for (let i = 0; i <= length; i++) {
        const k = i / length
        const dx =
          x + lean * k ** 1.28 * h + sin(angle + k * 4) * k * h * 0.088 + sin(k * 9 + angle) * h * 0.028
        const hw = max(0.53, width * sqrt(max(0, sin(k * 3.139))) * (0.69 + 0.31 * cos(phase + k * 5.2)))
        const luminance = clamp(top * (0.49 + k * 0.62 + 0.21 * sin(k * 5 + angle)))
        const col = round(luminance * 5)
        this.span(dx - hw, dx + hw, y - i, p[col])
        if (hw > 1.5) this.span(dx - hw, dx, y - i, p[max(0, col - 1)])
        if (hw > 1 || k > 0.7) this.pixel(dx + hw, y - i, p[min(6, col + 1)])
        if (r() < 0.065 && hw > 2) this.span(dx - hw, dx, y - i, p[col + 1])
      }
    }
  }
  sprig(x: number, y: number, height: number, colors: number[], brightness: number) {
    const { r } = this
    const width = height * 0.074
    const bend = (r() - 0.5) * height * 0.62
    const n = round(height / 8)
    const at = (t: number) => x + bend * t + sin(t * 4) * height * 0.067
    for (let j = 0; j < n; j++) {
      const t = j / n,
        px = at(t),
        py = y - t * height
      this.line(px, py, at((j + 1) / n), py - height / n, colors[2])
      for (const d of [-1, 1]) {
        const l = width * (0.67 + 0.59 * r()) * (1 - t * 0.74)
        const ex = px + d * (l + 5),
          ey = py - l * 0.72 - (t > 0.5 ? 5 : 2)
        const a = clamp(round(brightness * (1.7 + r() * 2.2 + t * 2)), 1, 5)
        this.poly([px, py, px + d * l, py - l * 0.16, ex, ey, px + d * l * 0.55, ey + 1], colors[a])
        this.line(px, py, ex, ey, colors[a + 1])
        this.line(px, py, px + d * l, py - l * 0.16, colors[a - 1])
      }
    }
  }

  private logs(empty: boolean) {
    const { w, r, id, leaf, scale } = this
    // Waterlogged roots fork and taper. Moss follows the lit upper surface.
    const branch = (x: number, y: number, dx: number, dy: number, thick: number, depth: number) => {
      const span = round(Math.hypot(dx, dy))
      const bend = r() * 50 - 25
      const turn = r() * 7
      for (let j = 0; j <= span; j++) {
        const f = j / span
        const a = x + dx * f + sin(f * 6) * bend * 0.55
        const b = y + dy * f + sin(f * 5) * bend * 0.58 + sin(f * 11) * 3
        const size = thick * (1 - 0.81 * f) * (0.88 + 0.2 * sin(f * 18 + turn))
        this.oval(a, b, size, size * 0.86, cedar[1])
        this.oval(a, b - size * 0.29, size * 0.85, size * 0.56, cedar[2])
        this.oval(a, b - size * 0.63, size * 0.66, size * 0.27, cedar[3])
        if (j % 4 < 3) this.oval(a, b - size * 0.77, size * 0.57, size * 0.13, cedar[r() < 0.3 ? 5 : 4])
        if (!empty && sin(f * 18 + turn) > -0.38 && r() > 0.21) {
          const c = this.n(1, 4)
          this.oval(a, b - size * 0.78, r() * size * 0.5 + 1, r() * size * 0.32, leaf[c])
          this.oval(a, b - size * 0.98, 3, 1, leaf[c + 1])
        }
        if (depth > 0 && j === floor(span * 0.46))
          branch(a, b, dx * 0.65, dy * 0.78 - 47 * scale, size * 0.53, depth - 1)
        if (depth === 2 && j === floor(span * 0.72))
          branch(a, b, dx * 0.41, dy * 0.38 + 51 * scale, size * 0.79, 1)
      }
    }
    const side = id === 1 || id === 3 ? -1 : 1
    branch(side > 0 ? -12 : w + 12, 470, side * min(w * 0.406, 342), -98 * scale, 36 * scale, 2)
    branch(side > 0 ? w + 12 : -12, 445, -side * min(w * 0.31, 235), -44 * scale, 24 * scale, 1)
  }
  private rockery(empty: boolean) {
    const { w, id, stone, scale, r, leaf, accent } = this
    for (const side of [-1, 1]) {
      const u = side === 1 ? 0 : w - 1
      // Tall back leaves; a breathing space between the two banks.
      for (let j = 0; j < (empty ? 1 : id < 2 ? 16 : id === 4 ? 5 : 9); j++) {
        const a = r() ** 1.45
        const x = u + side * w * 0.259 * a
        const h = (137 + r() * 132) * (1 - 0.67 * a) * [1, 1.12, 0.67, 0.82, 0.48, 0.61][id]
        if (!empty) this.weed(x, 430 + r() * 22, h * scale, j % 3 ? leaf : plants[4], 0.4 + r() * 0.27, true)
      }
      const boulders = 9 + (id % 3)
      for (let j = 0; j < boulders; j++) {
        const f = j / boulders
        const x = u + side * (f * 0.31 * w + this.n(-16, 16))
        const size = (33 + r() * 47) * (1 - f * 0.59) * scale
        const y = round(413 + 32 * f - 102 * (1 - f) ** 4)
        this.stoneAt(x, y, size, size * (0.58 + r() * 0.33), stone, 0.6 + r() * 0.25, true)
      }
      if (!empty)
        for (let j = 0; j < 22; j++) {
          const f = r() ** 1.08
          const x = u + side * f * w * 0.253
          const y = 446 + f * 15 + this.n(-8, 21)
          const h = (76 + 116 * r()) * (1 - 0.77 * f) * scale
          if ((j + id) % 3 === 0) this.sprig(x, y, h, j % 2 ? leaf : accent, r() * 0.46 + 0.52)
          else this.weed(x, y, h, j % 4 === 0 ? accent : leaf, r() * 0.35 + 0.53, j % 2 === 0)
        }
      for (let j = 0; j < 52; j++) {
        const f = r(),
          x = u + side * min(w * 0.391, 367) * f
        const y = round(457 + sin(f * 12) * 12 + r() * 36 - 13 * f)
        const size = (6 + 39 * r() ** 1.7) * scale * (1 - 0.63 * f)
        this.stoneAt(
          x,
          y,
          size,
          size * (0.39 + 0.34 * r()),
          j % 4 === 2 ? cedar : stone,
          0.57 + r() * 0.37,
          true
        )
        if (!empty && j % 5 === 0) this.weed(x, y - size * 0.3, size * 1.9, leaf, 0.83, true)
      }
      for (let j = 0; j < w * 0.079; j++) {
        const f = r() ** 1.48,
          x = u + side * f * w * 0.53
        const y = 534 + this.n(-14, 12) - 91 * (1 - f) ** 2
        const h = (0.62 - f) * 90
        const size = (12 + abs(h) * r() * 0.95) * scale
        this.stoneAt(x, y, size, size * (0.41 + 0.57 * r()), stone, 0.38 + r() * 0.41, true)
        if (!empty && f < 0.69 && j % 3 === 1) this.weed(x, y, h * scale * (0.24 + r()), leaf, 0.56, true)
      }
      if (!empty) {
        for (let j = 0; j < 8; j++) {
          const f = j / 8
          this.sprig(
            u + side * w * (0.012 + f * 0.086),
            539,
            scale * (205 - 124 * f + r() * 34),
            j % 2 ? leaf : accent,
            0.5 + r() * 0.28
          )
          this.weed(
            u + side * w * f * 0.2,
            547,
            scale * (107 + 64 * r()) * (1 - f * 0.67),
            leaf,
            0.45 + r() * 0.51
          )
        }
      }
    }
    for (let j = 0; j < 27; j++) {
      const x = round((0.27 + 0.48 * r()) * w),
        y = 453 + round(73 * r())
      const sx = r() * 6
      this.stoneAt(x, y, sx + 1, sx * 0.54 + 1, j % 2 ? stone : cedar, 0.8 + r() * 0.16)
    }
  }
  private shafts() {
    const { w, id, r } = this
    const light = id === 4 ? 0xe6ffff : id === 5 ? 0xd5cedd : 0xfff7c1
    const rays = Array.from({ length: 26 }, () => [r() * w, r() ** 2 * 40 + 3, 0.026 + r() ** 2 * 0.152])
    for (let j = 0; j < 3; j++) rays.push([[0.39, 0.444, 0.696][j] * w, 23 - j * 4, 0.166 - j * 0.028])
    for (const [base, width, intensity] of rays) {
      const dx = (base - w * 0.53) * 0.002 - 0.145
      for (let y = meniscus; y < 539; y++) {
        const h = (y - meniscus) / 410
        const cx = base + dx * (y - meniscus),
          rx = (0.7 + h) * width
        const gain = (1 - h ** 0.69) * intensity
        for (let x = max(0, floor(cx - rx)); x < min(cx + rx, w); x++) {
          const strength = (1 - (abs(x - cx) / rx) ** 4) * gain
          if (strength > 0.016) {
            const i = y * w + x
            this.color[i] = tint(this.color[i], light, step(strength, 35))
          }
        }
      }
    }
    for (let j = 0; j < 3 * w; j++) {
      const x = this.n(1, w - 3),
        y = this.n(meniscus, 470)
      const col = this.get(x, y)
      const c = tint(col, light, 0.04 + r() ** 4 * 0.36)
      this.span(x, x + Number(r() < 0.11), y, c)
    }
    // Thin moving-current patterns on the bright patches of sand.
    for (let j = 0; j < 56; j++) {
      const a = this.n(w * 0.24, w * 0.71),
        b = this.n(414, 506),
        L = this.n(10, 98)
      for (let x = 0; x < L; x++) {
        const y = round(b + sin(x * 0.067 + j) * 2 + x * 0.019)
        const px = round(x + a)
        const col = this.get(px, y)
        if (col >> 16 > 99) this.pixel(px, y, tint(col, light, r() * 0.33))
      }
    }
  }
  private underside() {
    const { w, pool, r } = this
    for (let i = 0; i < w * 1.4; i++) {
      const x = this.n(0, w - 2),
        y = round(meniscus + r() ** 2 * 34)
      const c = tint(this.get(x, y), r() < 0.5 ? pool[5] : 0xfffee1, r() * 0.33)
      this.span(x, x + this.n(2, 32), y, c)
    }
    for (const d of [0, 1]) {
      const x0 = d === 1 ? w : 0
      for (let i = 0; i < w * 0.036; i++) {
        const x = round(x0 + (d === 1 ? -1 : 1) * r() * w * 0.19)
        const size = this.n(9, 34)
        for (let j = 0; j < size; j++) {
          const a = x + sin(0.12 * j + i) * 2,
            y = meniscus + j
          this.pixel(a, y, tint(this.leaf[1], pool[1], 0.24))
          if (r() < 0.2) this.line(a, y, a - 2, y + 2, this.leaf[3])
        }
        this.oval(x, meniscus + this.n(0, 4), this.n(7, 23), 2, this.leaf[this.n(1, 3)])
      }
    }
  }
}
