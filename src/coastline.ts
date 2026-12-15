import { Tile, tint } from './pixels.ts'
import { random, clamp, smooth, mix } from './math.ts'
const { sin, cos, floor, round, abs, pow, max, min } = Math

// The land above the tank is a small panorama of the place that supplies
// its water. Behind the ripples are four planes of mountains, then an
// irregular fringe of trees whose needles are only a pixel across.
export const horizon = 84,
  meniscus = 128,
  artHeight = 540
export const sunPosition = [0.45, 0.52, 0.61, 0.48, 0.44, 0.52]
export const coasts = [
  // sky, light, clouds, far ridge, mountains, snow, far trees, tree shadows, sunlit tree, bank, cliff, lake
  [
    0x85a8c2, 0xffe9c7, 0xf9ecda, 0xa1a9bc, 0x626e87, 0xf4edeb, 0x507075, 0x182f30, 0x98a15a, 0x514040,
    0xba9f84, 0x83a9af
  ],
  [
    0x9cb6b6, 0xfff4cc, 0xffefc1, 0xa2bbad, 0x678989, 0xdbe7ca, 0x547767, 0x182f2a, 0xacc965, 0x47463d,
    0xb6aa78, 0x82b5a7
  ],
  [
    0xb7acc3, 0xffd9b1, 0xffebcd, 0xbfa2a3, 0x907784, 0xffe5db, 0x7f727e, 0x382c3c, 0xd98273, 0x59404a,
    0xd3ab8f, 0xc39796
  ],
  [
    0x9e8794, 0xffc576, 0xffd989, 0xb77b70, 0x885968, 0xffe6bc, 0x87515d, 0x302639, 0xd76c3f, 0x47303d,
    0xca7559, 0xba8074
  ],
  [
    0x85aace, 0xfff3d4, 0xfaf2f0, 0xa1b2ca, 0x647f9e, 0xf3f3fb, 0x4b7489, 0x1b3846, 0x74aba9, 0x3b4d66,
    0xacc7d8, 0x8dbed6
  ],
  [
    0x47496f, 0xf2beb4, 0xd59fa1, 0x92819c, 0x59577b, 0xc0bdda, 0x414866, 0x1a223c, 0x6c7295, 0x333044,
    0x8985a8, 0x826e8f
  ]
]
export const pineNeedle = [0xa58d4b, 0x9ad050, 0xf1a8a2, 0xffae48, 0xcfe7ea, 0xbc93c8]
export const step = (n: number, count: number) => round(n * count) / count
export function pickRamp(p: number[], t: number) {
  const f = clamp(t) * (p.length - 1),
    i = floor(f)
  return tint(p[i], p[min(i + 1, p.length - 1)], f - i)
}
export function fractal(n: number, r: () => number, initial: number, spread: number, fall = 0.54) {
  const a = new Float32Array(n + 1)
  for (let i = 0; i <= n; i++) a[i] = initial
  for (let k = 0, spacing = 128; spacing >= 1; spacing /= 2, k++) {
    let l = (r() - 0.5) * 2,
      h = (r() - 0.5) * 2
    for (let i = 0; i <= n; i++) {
      if (i % spacing === 0) {
        l = h
        h = (r() - 0.5) * 2
      }
      a[i] += mix(l, h, (i % spacing) / spacing) * spread * pow(fall, k)
    }
  }
  return a
}
export class Coastline extends Tile {
  readonly home: number
  readonly r: () => number
  readonly p: number[]
  readonly sunset: number
  readonly building: number
  readonly falls: number
  readonly basePoint: number
  readonly pierSide: number
  readonly built: boolean
  constructor(w: number, home: number, built = false, still = true) {
    super(w, meniscus + 2)
    this.r = random(229 + 9805 * home + 3 * w)
    this.p = coasts[home]
    this.home = home
    this.built = built
    this.sunset = round(w * sunPosition[home])
    this.building = round(w * [0.265, 0.712, 0.302, 0.685, 0.3, 0.735][home])
    this.pierSide = this.building > w / 2 ? -1 : 1
    this.falls = round(w * [0.72, 0.305, 0.626, 0.335, 0.705, 0.28][home])
    this.basePoint = horizon + 7
    this.air()
    this.range()
    this.woods()
    this.cliffs()
    this.dock(still)
    this.reflect()
  }
  int(a: number, b: number) {
    return a + floor((b + 1 - a) * this.r())
  }
  private air() {
    const { r, w, p, home } = this
    const sun = this.sunset
    for (let y = 0; y < horizon; y++) {
      const f = y / horizon,
        c = tint(p[0], p[1], step(smooth(-0.22, 0.78, f), 24))
      for (let x = 0; x < w; x++) {
        const l = 1 / (1 + ((x - sun) * 0.011) ** 2 + ((y - 36) * 0.028) ** 2)
        this.pixel(x, y, tint(c, home === 5 ? 0xc79ebb : p[2], step(l * 0.38, 18)))
      }
    }
    // A few open broken trails of altocumulus in warm reflected light.
    for (let i = 0; i < w / 26; i++) {
      const a = this.int(0, w),
        b = this.int(-2, 38)
      const shade = tint(p[3], p[2], r() * 0.8 + 0.15)
      for (let j = 0; j < 11; j++) {
        const x = a + this.int(-36, 45),
          y = b + this.int(-4, 3)
        this.rect(x, y, this.int(4, 36), r() < 0.36 ? 2 : 1, shade)
        if (r() < 0.3) this.span(x - 2, x + this.int(2, 16), y + 1, p[2])
      }
    }
    if ([1, 2, 3, 5].includes(home)) {
      const x = sun,
        y = home === 5 ? 18 : 27
      const light = home === 5 ? 0xffebbd : 0xfff4cc
      this.oval(x, y, home === 5 ? 12 : 8, home === 5 ? 12 : 8, light)
      if (home === 5) this.oval(x - 4, y - 3, 11, 11, tint(p[0], p[2], 0.61))
      this.span(x - 23, x + 11, y + 6, p[2])
    }
  }
  private range() {
    const { w, p, r, home } = this
    const center = this.sunset
    for (let j = 0; j < 4; j++) {
      const side = home % 2 === 1 ? -1 : 1
      const ridge = fractal(w, r, j === 0 ? 26 : 40 + j * 8, j === 1 ? 20 : 13, 0.59)
      const peak = home === 1 || home === 3 ? 10 : 0
      for (let x = 0; x < w; x++) {
        const dx = (x - center) / w
        ridge[x] +=
          j < 2
            ? (j === 0 ? peak + 10 : peak * 0.33) + 10 * sin(x / 81 + home + 3.5 * j)
            : 12 * cos((dx + side * 0.08 * (5 - 2 * j)) * 11) - 22 * abs(dx)
        ridge[x] = clamp(round(ridge[x]), j === 1 ? 8 : 18, 77)
      }
      const base = tint(p[4], p[6], j * 0.25)
      for (let x = 0; x < w; x++) {
        const y0 = ridge[x],
          x0 = clamp(x - 8, 0, w - 1)
        const streak = (ridge[x] - ridge[x0]) * side
        const sunward = clamp(0.28 - streak * 0.078)
        const col = tint(base, p[1], j === 0 ? 0.52 : 0.07 + j * 0.033)
        for (let y = y0; y <= horizon; y++) {
          const d = y - y0
          const bank = clamp((y - 15) / 65)
          const nx = clamp(round(x + side * (d * 0.53 + cos(y * 0.43) * 1.2)), 0, w - 1)
          const rough = sin(nx * 1.453 + y * 0.51) + sin(nx * 0.315 - y * 0.27) + cos((nx + d) * 0.49)
          const bright = streak + ridge[nx] - y0 > rough * 2
          let c = tint(col, p[3], step(0.18 * sunward + (bright ? 0 : 0.1), 12))
          if (j === 1 && home !== 1 && home !== 3) {
            const snow = clamp((home === 4 ? 49 : 36) - y + 4 * sin(x * 0.073) - 0.32 * d - rough * 2, -20, 30)
            if (snow > 0) c = tint(p[5], p[4], bright ? 0.37 : 0.05)
            else if (snow > -4 && d < 9) c = tint(c, p[5], 0.46)
            else if (snow < -7 && cos(nx * 0.48 + y * 0.23) + sin(nx * 0.214) > 1) c = tint(c, p[4], 0.58)
          }
          this.pixel(x, y, tint(c, p[3], step(bank * bank * 0.46, 12)))
        }
      }
    }
  }
  pine(x: number, y: number, h: number, base: number, top: number, lean = 0) {
    const { r } = this
    const width = 0.08 + r() * 0.109
    x = round(x)
    y = round(y)
    h = round(h)
    const a = x + lean
    this.line(x, y, a, y - h, base)
    if (h > 45) this.line(x + 1, y, x + 1 + lean, y - h * 0.76, base)
    const shade = tint(base, top, 0.36)
    for (let j = 1; j < h * 0.93; j += h < 24 ? 1 : 1 + floor(r() * max(h / 35, 1))) {
      const py = y - h + j
      const half = j * width * (0.54 + r() * 0.61)
      const px = a - (lean * j) / h
      for (const d of [-1, 1]) {
        const size = round(half * (0.35 + r() * 0.8))
        const slope = r() * 0.5 + 0.04
        const lit = (x - this.sunset) * d < 0
        for (let i = 0; i <= size; i++) {
          const qx = round(px + i * d),
            qy = round(py + i * slope)
          const col = r() < 0.14 ? shade : base
          this.rect(qx, qy, 1, 1 + floor(r() * max(1, h / 16)), col)
          if (r() < 0.28) this.pixel(qx, qy - 1, shade)
          if (lit && r() < 0.52) this.span(qx, qx + floor(r() * 2), qy, r() < 0.39 ? top : shade)
        }
      }
    }
    this.line(a, y - h - 1, a, y - h * 0.86, tint(top, base, 0.4))
  }
  bush(x: number, y: number, w: number, h: number, low: number, high: number) {
    const { r } = this
    this.oval(x, y, w * 0.84, h * 0.68, low)
    for (let i = 0; i < 10 + w * 1.35; i++) {
      const ang = r() * 6.28,
        q = r() * 0.6 + 0.4,
        u = cos(ang) * q,
        v = sin(ang) * q
      const c = tint(
        low,
        high,
        step(clamp(0.32 - v * 0.52 + r() * 0.28 + (x > this.sunset ? -u : u) * 0.22), 5)
      )
      const a = x + w * u,
        b = y + h * v,
        rad = 1 + r() * w * 0.34
      this.oval(a, b, rad, 0.78 * rad, c)
      for (let j = 0; j < 4; j++) {
        const xo = a + this.int(-3, 3),
          yo = b + this.int(-3, 2)
        this.span(xo, xo + this.int(0, 2), yo, r() < 0.64 ? c : v < 0 ? high : low)
      }
    }
  }
  private woods() {
    const { w, p, r, home } = this
    for (let layer = 0; layer < 3; layer++) {
      const n = fractal(w, r, 0, 8, 0.63)
      const upper = tint(p[8], p[6], 0.42 + layer * 0.1)
      const lower = tint(p[7], p[6], 0.85 - layer * 0.25)
      for (let x = 0; x < w; x++) {
        const f = x / w,
          edge = abs(2 * f - 1)
        const base = round(76 + layer * 3)
        const h = round(
          3 +
            n[x] +
            (12 + layer * 4) * edge +
            (1 + sin(f * 13 + layer * 2.2 + home)) * 4 +
            min(0, layer === 2 ? 3 - 11 * (1 - edge) : 0)
        )
        const y = base - max(1, h)
        this.line(x, base, x, y, tint(upper, lower, 0.68 + r() * 0.31))
        if (r() < 0.26 + layer * 0.06) this.pine(x, y + 5, this.int(4, 11) + 10 * edge, lower, upper)
      }
    }
    this.rect(0, horizon - 1, w, meniscus - horizon + 3, p[11])
    for (let layer = 0; layer < 2; layer++) {
      for (const d of [-1, 1]) {
        const x0 = d === 1 ? 0 : w - 1
        const width = w * (layer ? 0.21 : 0.363)
        for (let j = 0; j < width * 0.41; j++) {
          const f = r(),
            x = x0 + d * f * width,
            y = horizon + layer * 5
          const h = (layer ? 91 : 60) * (1 - 0.8 * f) * (0.29 + r() * 0.96) + 4
          const base = tint(p[7], p[6], layer ? 0.15 : 0.48)
          const color = tint(base, p[8], r() * 0.46 + 0.11)
          this.pine(x, y, h, base, color, this.int(-3, 3))
        }
      }
    }
    this.span(0, w - 1, horizon, tint(p[11], p[1], 0.61))
  }

  private cliffs() {
    const { w, p, home, r } = this
    const bank = p[9],
      light = p[10]
    for (const d of [-1, 1]) {
      const edge = d === 1 ? 0 : w
      const near = this.pierSide === d
      const a = w * (near ? 0.306 : 0.255)
      for (let i = 0; i < 5; i++) {
        const width = a * (1.1 - i * 0.125)
        for (let x = 0; x < width; x++) {
          const u = x / width,
            y = round(63 + 26 * u + i * 2 + 3 * sin(x * 0.088 + home + i) + r() * 2)
          this.line(edge + d * x, y, edge + d * x, 90 + 2 * i, tint(bank, p[7], 0.28))
        }
        for (let j = 0; j < width / 7; j++) {
          const f = r(),
            x = round(edge + d * f * width)
          const y = round(69 + 16 * f + i * 3 + 3 * sin(x * 0.045))
          const c = tint(p[8], pineNeedle[home], r())
          if (f < 0.93 && r() < 0.52)
            this.bush(x, y, 4 + r() * 7, 2 + r() * 8, p[7], tint(p[7], c, r() * 0.55 + 0.36))
          if (f < 0.81 && r() < 0.36)
            this.pine(
              x,
              y,
              (52 + 38 * r()) * (1.12 - 0.93 * f),
              tint(p[7], bank, 0.13 + r() * 0.32),
              tint(p[8], p[7], r() * 0.28),
              r() * 7 - 3
            )
        }
      }
      for (let n = 0; n < a / 6; n++) {
        const f = r(),
          x = round(edge + d * a * f),
          y = round(83 + 16 * r() - 12 * (1 - f))
        const size = 5 + this.int(0, 19) * (1 - f * 0.5)
        this.rock(x, y, size, size * (0.55 + r() * 0.43), bank, light)
      }
      for (let i = 0; i < 14; i++) {
        const u = r() * 0.21,
          x = edge + d * w * u,
          y = round(93 + 7 * r())
        this.bush(x, y - 9, this.int(3, 10), this.int(3, 10), p[7], tint(p[8], pineNeedle[home], r()))
      }
      for (let j = 0; j < (w > 460 ? 7 : 3); j++) {
        const a = edge + d * r() * min(87, w * 0.11),
          h = 57 + r() * 82
        this.pine(a, 96, h, tint(p[7], 0x0d151d, 0.37), tint(p[8], p[7], 0.53 + r() * 0.36), this.int(-5, 6))
      }
      if (home === 2 || home === 3 || home === 1) {
        for (let n = 0; n < 10; n++) {
          const x = edge + d * (r() * w * 0.194),
            y = 49 + this.int(-19, 23)
          this.line(x, 90, x - 5, y, bank, 2)
          this.bush(
            x - 5,
            y,
            7 + 11 * r(),
            11 + 10 * r(),
            tint(p[9], p[8], 0.27),
            tint(p[8], pineNeedle[home], r())
          )
        }
      }
      // A broken shelf, flecked with a few bleached pebbles.
      for (let j = 0; j < a * 0.31; j++) {
        const f = r(),
          x = round(edge + d * a * f),
          y = round(101 - 12 * f + 2 * sin(x * 0.12) + r() * 3)
        this.rock(x, y, 2 + r() * 10, 2 + r() * 7, bank, light)
      }
    }
    if (home !== 2 && home !== 5) {
      const x = this.falls,
        d = -this.pierSide
      // A shaded shelf with trees backlit through the spray. Start it
      // well inland so there is no isolated column behind the falls.
      const X = (j: number) => x - j * d
      this.poly([X(-9), 88, X(-4), 67, X(11), 61, X(20), 57, X(55), 51, X(84), 84], bank)
      for (let i = 0; i < 22; i++) {
        const q = 8 + r() * 59,
          y = 68 - this.int(1, 9) - q * 0.13
        this.pine(
          X(q),
          y,
          (13 + r() * 35) * Math.min(1, 0.35 + q * 0.025),
          tint(p[7], bank, 0.17),
          tint(p[8], p[7], 0.38 + r() * 0.47),
          this.int(-2, 3)
        )
      }
      for (let i = 0; i < 31; i++) {
        const q = r() * 68,
          py = 68 + r() * 21 - q * 0.06
        this.rock(X(q), py, 11 + r() * 22, 9 + r() * 9, bank, light)
        if (i % 3 === 0)
          this.bush(X(q), py - 13, 5 + r() * 6, 3 + r() * 3, p[7], tint(p[8], pineNeedle[home], r()))
      }
      const c = tint(p[11], p[2], 0.76)
      for (let j = 0; j < 17; j++) {
        const a = round(x + d * ((j - 8) * 0.49 - 3)),
          b = this.int(62, 63)
        this.path(
          [
            a - 7 * d,
            b,
            a - d,
            b,
            a + d,
            b + 2,
            a + 2 * d,
            b + 6,
            a + 2 * d,
            b + 8,
            a + 4 * d,
            84,
            a + 10 * d,
            86
          ],
          r() < 0.55 ? c : p[11]
        )
        this.line(a + d, b + 5, a + 2 * d, b + this.int(7, 14), r() < 0.56 ? p[2] : c)
        this.span(a + this.int(-4, 3), a + 9, 84 + this.int(-2, 2), c)
      }
      for (let i = 0; i < 16; i++) {
        const q = i < 6 ? -10 - r() * 12 : 9 + r() * 31
        this.rock(X(q), 89 + r() * 2, 5 + r() * 16, i < 6 ? 3 + r() * 5 : 8 + r() * 12, bank, light)
      }
      for (let i = 0; i < 45; i++) {
        const a = x + round((r() - 0.5) * 22)
        this.pixel(a, 79 + this.int(0, 6), p[2])
      }
    }
  }
  private rock(x: number, y: number, w: number, h: number, low: number, high: number) {
    const c = tint(low, high, 0.12 + this.r() * 0.27)
    const highSide = x < this.w / 2 ? 0.53 : 0.24
    this.poly(
      [
        x - 0.6 * w,
        y,
        x - 0.47 * w,
        y - 0.61 * h,
        x - 0.12 * w,
        y - h,
        x + 0.31 * w,
        y - 0.8 * h,
        x + 0.57 * w,
        y
      ],
      low
    )
    this.poly(
      [
        x - 0.48 * w,
        y - 0.43 * h,
        x - 0.42 * w,
        y - 0.64 * h,
        x - 0.12 * w,
        y - h,
        x + 0.31 * w,
        y - 0.8 * h,
        x + 0.42 * w,
        y - 0.47 * h,
        x,
        y - 0.65 * h
      ],
      c
    )
    this.path(
      [x - w * 0.42, y - 0.64 * h, x - 0.12 * w, y - h, x + 0.25 * w, y - 0.86 * h],
      tint(c, high, 0.75)
    )
    this.line(x - w * 0.42, y - 0.23 * h, x - 0.12 * w, y - 0.47 * h, tint(c, low, highSide))
    if (this.home === 4) this.span(x - w * 0.27, x + w * 0.26, y - 0.82 * h, 0xe0e7ea)
  }
  private dock(still: boolean) {
    const { p, home, built } = this
    const x0 = this.building,
      y = this.basePoint,
      dir = this.pierSide
    const ink = 0x24252b,
      oak = 0x593b36,
      plank = 0x966044,
      sun = 0xe2ac71,
      cream = 0xffd68a,
      yellow = 0xffefb0
    const rect = (x: number, b: number, w: number, h: number, c: number) =>
      this.rect(x0 + dir * x - (dir === 1 ? 0 : w - 1), y + b, w, h, c)
    const line = (x: number, a: number, end: number, b: number, c: number) =>
      this.line(x0 + dir * x, y + a, x0 + dir * end, y + b, c)
    const py = (arr: number[], c: number) =>
      this.poly(
        arr.map((v, i) => (i % 2 === 0 ? x0 + dir * v : y + v)),
        c
      )
    // All six begin with an abandoned weathered jetty.
    const length = built ? 64 : 33
    for (let x = -4; x <= length; x += 12) {
      rect(x, -5, 3, 10, ink)
      rect(x, -5, 1, 9, plank)
      rect(x - 1, -6, 4, 1, sun)
      line(x, -5, x + 5, -3, oak)
    }
    rect(-21, -3, length + 23, 4, ink)
    rect(-21, -3, length + 23, 2, plank)
    rect(-21, -4, length + 23, 1, sun)
    for (let j = -5; j < length; j += 6) rect(j, -4, 1, 2, oak)
    rect(length - 6, -20, 2, 17, ink)
    rect(length - 6, -20, 1, 14, plank)
    rect(length - 7, -20, 9, 2, ink)
    rect(length, -18, 1, 3, ink)
    rect(length - 2, -16, 5, 7, ink)
    rect(length - 1, -15, 3, 4, 0xffac5f)
    rect(length, -15, 1, 4, yellow)
    if (!built) return
    const hut = (x: number, base: number, size: number, roof: number) => {
      const t = base - size
      rect(x - size, t, size * 2, size, ink)
      for (let j = 1; j < size; j++) {
        rect(x - size + 1, t + j, size * 2 - 2, 1, j % 2 ? oak : plank)
        rect(x + 3, t + j, size - 4, 1, j % 2 ? 0x483335 : 0x644238)
      }
      rect(x - 4, t + 4, 6, size - 4, ink)
      rect(x - 3, t + 6, 4, size - 6, plank)
      for (const u of [x - size + 4, x + 6]) {
        rect(u - 1, t + 4, 6, 7, ink)
        rect(u, t + 5, 4, 5, cream)
        rect(u + 2, t + 5, 1, 5, oak)
        rect(u, t + 7, 4, 1, plank)
        rect(u, t + 6, 1, 1, yellow)
        rect(u - 1, t + 11, 6, 1, sun)
      }
      py([x - size - 3, t + 1, x - 3, t - size * 0.8, x + 5, t - size * 0.8, x + size + 4, t + 1], ink)
      py([x - size, t, x - 3, t - size * 0.8 + 2, x + 5, t - size * 0.8 + 2, x + size + 1, t], roof)
      for (let j = 0; j < size - 3; j += 3)
        line(x - size + j, t - j * 0.78, x + size - j, t - j * 0.78, tint(roof, p[2], 0.19))
      py([x - size - 1, t + 1, x - 4, t - size * 0.8 + 1, x + 6, t + 1], oak)
      rect(x - 6, t - 5, 4, 5, ink)
      rect(x - 5, t - 4, 2, 3, yellow)
      line(x - size - 2, t, x - 4, t - size * 0.8, sun)
      line(x - 4, t - size * 0.8, x + 6, t, plank)
      rect(x + 6, t - size * 0.82 - 2, 4, 7, ink)
      rect(x + 6, t - size * 0.82 - 1, 2, 5, plank)
    }
    hut(-5, -4, 16, [0x8e4b3a, 0x435d51, 0x7d3a38, 0x394860, 0x71949e, 0x473753][home])
    if (home === 0) {
      rect(27, -12, 12, 8, ink)
      rect(28, -11, 10, 6, plank)
      line(27, -11, 37, -5, oak)
      line(37, -11, 27, -5, oak)
      rect(27, -7, 11, 1, sun)
    } else if (home === 1 || home === 3) {
      for (let j = 0; j <= 46; j++) {
        const y0 = -5 - round(6 * sin((j * Math.PI) / 46))
        rect(j + 16, y0, 1, 4, oak)
        rect(j + 16, y0, 1, 1, sun)
        if (j % 5 === 0) rect(j + 16, y0 - 6, 2, 7, ink)
        rect(j + 16, y0 - 5, 1, 1, plank)
        if (home === 3 && j % 10 === 0) {
          rect(j + 16, y0 - 9, 3, 4, 0xffac5f)
          rect(j + 17, y0 - 8, 1, 2, yellow)
        }
      }
    } else if (home === 2) {
      for (let i = 0; i < 3; i++) rect(22 + 11 * i, -18, 2, 14, oak)
      py([17, -16, 32, -25, 49, -16], ink)
      line(18, -17, 32, -25, sun)
      line(32, -25, 50, -17, sun)
      rect(22, -16, 24, 1, 0xe6886a)
    } else if (home === 4) {
      py([16, -5, 21, -32, 31, -32, 36, -5], 0xd5cdc0)
      py([20, -31, 26, -39, 32, -31], 0x6c3435)
      if (still)
        for (let j = 0; j < 4; j++) {
          const a = j * Math.PI * 0.5 + 0.51
          const x = 26 + 17 * cos(a),
            z = -26 + 17 * sin(a)
          line(26, -26, x, z, ink)
          line(26 + 5 * cos(a), -25 + 5 * sin(a), x, z + 1, oak)
          line(26 + 6 * cos(a), -24 + 6 * sin(a), x, z + 2, sun)
        }
    } else {
      rect(17, -31, 17, 27, 0x666078)
      rect(17, -19, 18, 2, 0x483953)
      for (let i = 0; i < 3; i++) rect(19 + 6 * i, -15, 2, 5, yellow)
      this.oval(x0 + dir * 25, y - 30, 11, 11, 0x81708a)
      line(16, -32, 25, -40, cream)
      rect(25, -41, 2, 10, plank)
      line(21, -37, 40, -46, sun)
      line(23, -36, 40, -45, ink)
    }
  }
  private reflect() {
    const { w, r, p, home } = this
    const source = this.clone()
    for (let y = horizon + 1; y <= meniscus + 1; y++) {
      const d = y - horizon
      let dx = this.int(-2, 2)
      for (let x = 0; x < w; x++) {
        if (source.get(x, y) !== p[11]) continue
        if (r() < 0.147) dx = this.int(-2, 3) * (1 + floor(d / 17))
        const sample = round(clamp(x + dx, 0, w - 1))
        const v = source.get(sample, round(horizon - d * 0.86))
        this.pixel(x, y, tint(tint(v, p[11], 0.38 + step(d / 145, 12)), p[7], 0.18))
      }
      for (let j = 0; j < w / 81; j++) {
        const x = floor(r() * w),
          len = this.int(2, 14)
        if (this.get(x, y) !== p[7])
          this.span(x, x + len, y, tint(this.get(x, y), r() > 0.4 ? p[2] : p[4], r() * 0.6))
      }
    }
    for (let j = 0; j < 82; j++) {
      const x = round(this.sunset + (r() - 0.5) * (6 + r() * 121))
      this.span(x, x + this.int(1, 9), this.int(86, 126), tint(p[1], p[11], r() * 0.37))
    }
    if (home === 4) this.span(0, w - 1, meniscus - 2, p[5])
  }
}
