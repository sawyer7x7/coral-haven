import { Tile, tint } from './pixels.ts'
import { random, clamp } from './math.ts'

const { sin, cos, round, floor, max, PI } = Math
const stone = [0x1c2d37, 0x34424d, 0x4c5e61, 0x677775, 0x93927b, 0xc2b489, 0xf0d5a0]
const moonstone = [0x232547, 0x393965, 0x514d76, 0x786a93, 0x9991ae, 0xc6b5bf, 0xeddaca]
const leaves = [0x122f39, 0x203f35, 0x325b3e, 0x53804b, 0x8c9f50, 0xc0c271, 0xddd991]
const wood = [0x1b2534, 0x302c32, 0x4b3c3b, 0x6e5448, 0x897456, 0xbd9164, 0xe2bc84]
const rust = [0x251d36, 0x4b2843, 0x6e3d46, 0x9e4742, 0xd87942, 0xe6a14e, 0xffd973]
const reefs = [0x452a46, 0x603e5e, 0x965464, 0xba716c, 0xe79680, 0xfcb69c, 0xffe5bd]
const ice = [0x1f2d52, 0x284766, 0x39627b, 0x618094, 0x71a9b8, 0xa7d5d2, 0xe9f6dd]
const cache = new Map<number, Tile>()

// Pixel dioramas are built on a transparent layer so they can be sketched
// in the curator's notebook before the player commits to the construction.
class Model extends Tile {
  id: number
  rnd: () => number
  constructor(id: number) {
    super(256, 180)
    this.id = id
    this.rnd = random(8104 + id * 367)
    const colors = [stone, leaves, reefs, rust, ice, moonstone][id]
    this.oval(128, 161, 106, 7, colors[0])
    this.oval(130, 163, 99, 9, colors[1])
    for (let j = 0; j < 18; j++) {
      const x = 50 + 155 * this.rnd()
      this.rock(x, 151 + 6 * this.rnd(), 9 + 24 * this.rnd(), 8 + 19 * this.rnd(), colors, 0.57)
    }
    switch (id) {
      case 0:
        this.arch()
        break
      case 1:
        this.grove()
        break
      case 2:
        this.fan()
        break
      case 3:
        this.pathLights()
        break
      case 4:
        this.spires()
        break
      case 5:
        this.gate()
        break
    }
    for (let j = 0; j < 94; j++) {
      const x = 16 + 224 * this.rnd(),
        y = 153 + 19 * this.rnd()
      const u = 1 + this.rnd() ** 3 * 17
      const p = this.rnd() < 0.43 ? colors : stone
      this.rock(x, y, u, 0.46 * u, p, 0.58 + 0.42 * this.rnd())
      if (j % 6 === 0) this.tuft(x, y, 9 + 26 * this.rnd(), colors === stone ? leaves : colors)
    }
    for (let j = 0; j < 22; j++) this.pixel(18 + 218 * this.rnd(), 164 + 14 * this.rnd(), colors[2])
  }
  rock(x: number, y: number, w: number, h: number, p: number[], light = 1) {
    const r = this.rnd
    const skew = r() * 0.86 - 0.43,
      mirror = x < 128 ? -1 : 1
    for (let j = -floor(h); j <= h; j++) {
      const v = j / h
      const a = (1 - Math.abs(v) ** 2.75) ** 0.44 * w
      const lo = -a + v * w * skew,
        hi = a + v * w * skew
      for (let i = lo; i <= hi; i++) {
        const grain = r() * 0.64 + 0.38 * cos(0.3 * (x + i) + 0.54 * j) + 0.25 * sin(0.32 * i + j * 0.8)
        const z = (i / w) * mirror
        const band = (v < -0.5 + 0.18 * z ? 4.7 : v < 0.28 + 0.14 * z ? 2.9 : 1.1) - z * 1.13 + grain
        this.pixel(x + i, y + j, p[clamp(round(band * light), 0, 6)])
      }
    }
    this.line(x - w * 0.44, y - h * 0.5, x + w * 0.31, y - h * 0.56, p[round(light * 4)])
  }
  tuft(x: number, y: number, h: number, p: number[]) {
    for (let i = 0; i < 6; i++) {
      const dx = (i - 2.5) * 0.17,
        dy = h * (0.28 + this.rnd() * 0.7)
      for (let j = 0; j < dy; j++) {
        const u = x + dx * j + (2 * sin(j * 0.24 + i) * j) / dy
        const s = round((j / dy) * 3.8 + 0.61)
        this.span(u - 1, u + 1, y - j, p[s])
        if (j > 2) this.pixel(u + 1, y - j, p[s + 1])
      }
    }
  }
  arch() {
    const r = this.rnd
    for (const d of [-1, 1])
      for (let j = 0; j < 4; j++)
        this.rock(128 + d * (79 - 3 * j), 154 - 14 * j, 27 - 2 * j, 19, stone, 0.68 + j * 0.05)
    for (let i = 0; i <= 19; i++) {
      const a = (i * PI) / 19
      const x = 128 + 73 * cos(a),
        y = 118 - 62 * sin(a)
      this.rock(x, y, 14 + r() * 9, 16 + r() * 9, stone, 0.66 + 0.24 * sin(a))
      this.rock(x - 5, y - 3, 9 + r() * 7, 6 + r() * 7, stone, 0.76 + 0.2 * sin(a))
      if (i > 1 && i < 19) {
        for (let j = 0; j < 17; j++) {
          const u = x + r() * 20 - 10,
            v = y - 16 + r() * 8
          this.oval(u, v, r() * 5, 2 + r() * 3, leaves[2 + floor(2 * r())])
          this.span(u - 2, u + 2, v - 3, leaves[3 + floor(3 * r())])
        }
        if (i % 3 === 0) this.tuft(x, y - 12, 17 + r() * 20, leaves)
      }
    }
    for (let i = 0; i < 15; i++) {
      const x = 79 + r() * 108,
        h = 11 + r() * 31
      const y = 62 + Math.abs(x - 128) * 0.31
      for (let j = 0; j < h; j++) {
        const u = x + sin(j * 0.28 + i) * 2
        this.pixel(u, y + j, leaves[1])
        if (j % 4 === 0) this.oval(u + cos(j) * 2, y + j, 2, 3, leaves[2 + floor(r() * 2)])
      }
    }
    this.rock(44, 145, 29, 21, stone)
    this.rock(197, 151, 36, 14, stone)
    this.tuft(198, 138, 33, leaves)
  }
  grove() {
    const r = this.rnd
    const root = (x: number, y: number, dx: number, dy: number, radius: number) => {
      for (let j = 0; j <= 100; j++) {
        const t = j / 100,
          u = x + t * dx + 3 * sin(t * 7),
          v = y + t * dy + 8 * sin(t * 4)
        const b = radius * (1 - t * 0.87) * (1 + 0.086 * sin(t * 30))
        this.oval(u, v, b, b * 0.94, wood[0])
        this.oval(u - 1, v - 2, b * 0.86, b * 0.79, wood[2])
        this.oval(u - 1, v - 4, b * 0.57, b * 0.64, wood[3])
        if (j % 7 !== 0) this.line(u - b * 0.55, v - b * 0.74, u + b * 0.46, v - b * 0.78, wood[4])
      }
    }
    for (const d of [-1, 1]) {
      root(125, 118, d * 100, 38, 23)
      root(130, 125, d * 58, 37, 25)
      root(127, 90, d * 73, -18, 18)
      root(136, 78, d * 41, -40, 11)
    }
    for (let i = -37; i <= 37; i++) {
      const top = 40 + sin(i * 0.3) * 8 + r() * 9
      for (let j = top; j < 151; j++) {
        const n = sin(i * 0.34) + sin(i * 0.71 + j * 0.061) + cos(j * 0.13)
        const edge = i * (1 + ((j - 76) / 112) ** 2) + sin(0.069 * j) * 3
        const s = clamp(round(2.7 + n * 0.51 - i * 0.041 + r() * 0.72), 0, 6)
        this.span(126 + edge, 128 + edge, j, wood[s])
      }
    }
    for (let i = 0; i < 11; i++) {
      this.oval(131, 114 + i * 0.32, 29 - i, 37 - i, wood[i < 3 ? 3 : i === 4 ? 2 : 0])
    }
    this.oval(130, 119, 16, 21, 0x162432)
    for (let j = 0; j < 155; j++) {
      const u = 62 + 128 * r(),
        v = 37 + Math.abs(126 - u) * 0.64 + r() * 9
      this.oval(u, v, 4 + 9 * r(), 4 + 5 * r(), leaves[1 + floor(3 * r())])
      this.oval(u, v - 4, 6, 4, leaves[3 + floor(r() * 3)])
      if (j % 9 === 1) this.tuft(u, v, 12 + r() * 25, leaves)
    }
    for (let j = 0; j < 31; j++) {
      const d = j % 3 === 1 ? 1 : -1,
        x = 128 + d * (29 + 16 * r()),
        y = 72 + r() * 67,
        w = 4 + r() * 13
      this.oval(x, y + 2, w, 5, wood[1])
      this.oval(x, y, w, 4.5, wood[4])
      this.oval(x, y - 1, w, 2.7, leaves[4])
      this.oval(x - d * 3, y - 3, w * 0.74, 1.7, leaves[5])
    }
    this.tuft(76, 153, 48, leaves)
    this.tuft(164, 158, 56, leaves)
  }
  fan() {
    const r = this.rnd
    const coral = (x: number, y: number, l: number, a: number, d: number, p: number[]) => {
      const u = x + l * sin(a),
        v = y - l * cos(a)
      this.line(x, y, u, v, p[d > 2 ? 1 : 3], d + 0.64)
      this.line(x, y - 1, u, v - 2, p[d > 2 ? 3 : 4], d)
      this.line(x - 2, y - 1, u - 1, v - 3, p[d > 2 ? 4 : 5], max(0.6, d * 0.53))
      if (d) {
        for (const sign of [-1, 1])
          coral(u, v, l * (0.6 + 0.24 * r()), 0.61 * a + sign * (0.39 + 0.51 * r()), d - 1, p)
      } else this.oval(u, v - 2, 1.6, 2.45, p[6])
    }
    coral(138, 159, 44, -0.15, 5, reefs)
    coral(78, 151, 36, -0.58, 4, reefs)
    coral(183, 156, 30, 0.76, 4, moonstone)
    for (let j = 0; j < 12; j++) {
      const a = (j / 11 - 0.5) * 2.46
      const x = 127 + 59 * sin(a),
        y = 148 - 55 * cos(a)
      this.line(126, 152, x, y, moonstone[1], 10)
      this.line(127, 151, x - 1, y, moonstone[4], 8.5)
      this.line(127, 150, x - 2, y - 3, moonstone[5], 4)
      this.line(127, 151, x - 3, y, 0xffdbbd, 1.3)
    }
    this.oval(125, 149, 58, 14, moonstone[0])
    this.oval(124, 146, 57, 11, reefs[2])
    this.oval(126, 150, 45, 6, reefs[5])
    const colors = [0x60476c, 0x8f7d9a, 0xb2a3b0, 0xdbc6b6, 0xfee4c7, 0xfff5d8]
    colors.forEach((c, i) => this.oval(126 - i, 128 - i, 21 - i * 2, 22 - 2 * i, c))
    this.oval(118, 118, 6, 4, 0xfffeed)
    this.oval(132, 132, 3, 3, 0xffffff)
    for (let i = -4; i <= 4; i++) this.rock(128 + 12 * i, 157, 13, 6, moonstone)
  }

  pathLights() {
    const { rnd: r } = this
    for (const d of [-1, 1]) {
      const x = 128 + d * 82,
        y = d > 0 ? 66 : 80
      this.rock(x, 144, 31, 24, stone)
      this.rect(x - 6, y, 13, 78, wood[0])
      this.rect(x - 4, y, 8, 77, wood[3])
      this.rect(x - 2, y, 2, 77, wood[4])
      for (let j = 0; j < 3; j++) this.rect(x - 7, y + 18 + j * 3, 15, 2, rust[3])
      const c = d > 0 ? 63 : 77
      this.rect(x - 18, c - 18, 37, 41, wood[1])
      for (let k = 0; k < 3; k++) this.rect(x - 16 + 11 * k, c - 16, 10, 33, rust[3 + (k % 2)])
      this.rect(x - 14, c - 14, 28, 29, rust[5])
      this.rect(x - 10, c - 10, 20, 21, 0xffe891)
      this.rect(x - 6, c - 8, 10, 17, 0xfff6c0)
      for (const b of [-1, 1]) this.rect(x + b * 9, c - 16, 2, 35, rust[2])
      this.rect(x - 18, c + 10, 35, 2, rust[2])
      this.rect(x - 18, c + 4, 35, 1, rust[2])
      for (let j = 0; j < 5; j++) {
        this.rect(x - 22 + j * 2, c + 20 - j * 2, 45 - 4 * j, 3, wood[1 + (j % 3)])
      }
      for (let j = -33; j <= 33; j++) {
        const o = Math.abs(j) / 33
        const v = c - 18 - round(17 * (1 - o) ** 2.05 + 21 * o ** 6)
        this.line(x + j, v, x + j, v + 6, wood[0])
        this.line(x + j, v - 2, x + j, v + 1, rust[j % 4 === 0 ? 4 : 2])
        this.pixel(x + j, v - 3, wood[5])
      }
      this.oval(x, c - 38, 3, 6, rust[4])
      this.oval(x - 1, c - 39, 2, 4, rust[6])
    }
    for (let i = 0; i < 162; i++) {
      const u = i / 162,
        x = 47 + i,
        y = 73 + 44 * sin(PI * u) - u * 12
      this.oval(x, y, 1.6, 1.6, wood[0])
      this.pixel(x, y - 1, wood[5])
      if (i % 19 === 0 && i > 14 && i < 150) {
        this.line(x, y, x, y + 9, wood[2])
        this.oval(x, y + 10, 4, 6, rust[2])
        this.oval(x, y + 10, 3, 5, rust[4])
        this.oval(x - 1, y + 9, 2, 4, 0xffda6d)
        this.pixel(x + 1, y + 13, rust[6])
      }
    }
    for (let i = 0; i < 22; i++) {
      const x = 80 + r() * 96,
        y = 151 + r() * 14
      this.rock(x, y, 12 + r() * 9, 4 + r() * 5, stone, r() * 0.5 + 0.42)
    }
    this.tuft(182, 164, 51, rust)
  }
  spires() {
    const r = this.rnd
    const shard = (x: number, y: number, h: number, w: number, lean: number, p: number[]) => {
      const u = x + h * lean,
        v = y - h
      this.poly([x - w, y, u - w, v + 17, u, v, u + w * 0.71, v + 11, x + w, y], p[0])
      this.poly([x - w + 1, y, u - w + 1, v + 18, u, v + 1, x - 1, y], p[3])
      this.poly([x - 2, y, u - 1, v, u + w * 0.7, v + 11, x + w - 2, y], p[2])
      this.poly([u - w + 2, v + 19, u, v, u + 3, v + 27], p[6])
      this.poly([u, v, u + w * 0.71, v + 11, u + 3, v + 27], p[4])
      this.poly([u - w + 1, v + 21, u + 2, v + 29, x + 2, y], p[4])
      this.line(u, v, u + 3, v + 27, p[6])
      this.line(u + 3, v + 26, x + 3, y, p[5])
      this.line(u - w + 2, v + 18, x - w + 2, y, p[5])
      this.line(u + w * 0.71, v + 11, x + w - 2, y, p[3])
      this.poly([u + 5, v + 36, u + 5, v + 25, u + w * 0.49, v + 15], p[6])
      for (let k = 0; k < 17; k++) {
        const f = 0.28 + 0.7 * r()
        const a = u + f * (x - u) + r() * w * 0.61,
          b = v + h * f
        this.line(a, b, a + 4, b - 2, p[k % 5 === 0 ? 5 : 3])
      }
    }
    shard(133, 151, 137, 23, 0.037, ice)
    shard(91, 159, 109, 17, -0.24, ice)
    shard(172, 152, 102, 16, 0.28, moonstone)
    for (let j = 0; j < 13; j++) {
      const d = (j / 12 - 0.5) * 2
      shard(132 + d * 79, 163, 39 + r() * 45, 9 + r() * 7, d * 0.54, j % 3 === 2 ? moonstone : ice)
    }
    for (let i = 0; i < 46; i++) {
      const x = 45 + r() * 164,
        y = 144 + r() * 20,
        w = 4 + r() * 18
      this.rock(x, y, w, w * 0.43, ice, 0.67 + 0.26 * r())
    }
  }
  gate() {
    const r = this.rnd
    const x = 129,
      y = 94,
      s = 62
    for (const d of [-1, 1]) {
      const p = x + d * 81
      this.rect(p - 11, 78, 21, 74, moonstone[1])
      this.rect(p - 9, 78, 10, 70, moonstone[3])
      this.rect(p - 7, 78, 3, 70, moonstone[4])
      for (const v of [80, 121, 125]) this.rect(p - 11, v, 22, 3, moonstone[0])
      for (let j = 0; j < 4; j++) {
        this.rect(p - 18 + 3 * j, 76 - j * 4, 36 - j * 6, 4, moonstone[j + 2])
      }
      this.oval(p, 54, 6, 12, moonstone[0])
      this.oval(p, 54, 4, 9, 0xffd482)
      this.oval(p, 51, 2, 5, 0xfff1bb)
      this.rock(p, 146, 26, 20, moonstone)
      this.tuft(p + 12 * d, 141, 46, moonstone)
    }
    for (let j = 0; j < 720; j++) {
      const a = (j * PI) / 360,
        u = x + s * sin(a),
        v = y + s * cos(a)
      const side = round(1.45 * cos(a + 1.7))
      this.oval(u, v, 10, 11, moonstone[0])
      this.oval(u - 2, v - 3, 8, 8, moonstone[clamp(3 + side, 2, 5)])
      this.oval(u - 2, v - 5, 5, 5, moonstone[4])
      this.oval(u, v - 4, 4, 4, moonstone[2])
    }
    for (let j = 0; j < 720; j++) {
      const a = (j * PI) / 360,
        u = sin(a),
        v = cos(a)
      if (j % 30 === 0)
        this.line(x + u * (s - 10), y + v * (s - 10) - 3, x + u * (s + 10), y + v * (s + 10) - 2, moonstone[0])
      this.pixel(x + u * s, y + v * s - 4, j % 11 ? (r() < 0.6 ? 0xcfa671 : 0xe5c389) : 0xfff1c0)
      this.pixel(x + u * (s - 11), y + v * (s - 11) - 2, moonstone[5])
      if (j % 30 === 15) this.oval(x + u * s, y + v * s - 4, 2, 2, 0xffdf8f)
    }
    for (let j = 0; j < 5; j++) {
      const u = 92 - j * 7
      this.rect(u, 145 + j * 4, 258 - u * 2, 5, moonstone[1])
      this.rect(u, 145 + j * 4, 258 - u * 2, 2, moonstone[4])
    }
    this.oval(128, 24, 11, 11, moonstone[1])
    this.oval(128, 23, 9, 9, 0xf5c072)
    this.oval(132, 20, 8, 8, moonstone[1])
    this.oval(131, 19, 2, 2, 0xffe6b1)
  }
}
export function exhibitTile(id: number) {
  let tile = cache.get(id)
  if (!tile) cache.set(id, (tile = new Model(id)))
  return tile
}
function mount(width: number, id: number) {
  return {
    scale: clamp(width / 880, 0.33, 1.17),
    x: round(width * [0.521, 0.578, 0.494, 0.511, 0.541, 0.531][id]),
    y: 423
  }
}
export function placeExhibit(layer: Tile, home: number, pool: number[]) {
  const model = exhibitTile(home)
  const { x, y, scale } = mount(layer.w, home)
  const fog = pool[3]
  // The silhouette sits in the middle distance, behind the corals. A
  // secondary cast shadow roots the construction on the gravel.
  for (let u = -130 * scale; u < 130 * scale; u++)
    for (let v = -8; v < 10; v++) {
      const sx = round(u + x),
        sy = y + v
      const a = clamp(1 - (u / (130 * scale)) ** 2 - 0.01 * v * v) * 0.5
      layer.pixel(sx, sy, tint(layer.get(sx, sy), pool[5], a))
    }
  for (let v = 0; v < 180 * scale; v++)
    for (let u = 0; u < 256 * scale; u++) {
      const c = model.get(floor(u / scale), floor(v / scale))
      if (c) layer.pixel(x + u - scale * 128, y + v - scale * 163, tint(c, fog, 0.235))
    }
}

export function exhibitLights(c: CanvasRenderingContext2D, w: number, id: number, time: number, night: number) {
  const { x, y, scale: s } = mount(w, id)
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.translate(-128, -163)
  const gold = id === 4 ? '#c9fcfb' : id === 2 ? '#ffd2d5' : '#ffde86'
  for (let i = 0; i < 18; i++) {
    const v = (i * 0.78652 + time * 0.039) % 1
    const u = round(131 + sin(i * 5.01 + time * 0.4) * 84),
      h = round(147 - 148 * v)
    c.globalAlpha = clamp(sin(v * PI) * (0.44 + night * 0.44) * (0.72 + 0.27 * cos(i * 4 + time * 0.67)))
    c.fillStyle = gold
    c.fillRect(u, h, 1 + (i % 2), 1 + (i % 2))
    if (i % 7 === 0 && cos(time * 1.16 + i * 1.8) > 0.35) {
      c.fillRect(u - 2, h, 5, 1)
      c.fillRect(u, h - 3, 1, 7)
    }
  }
  if (id === 3 || id === 5) {
    const v = id === 3 ? 74 : 54
    for (const d of [-1, 1]) {
      const u = 128 + d * 82
      const h = v - (id === 3 && d > 0 ? 13 : 0)
      const a = 0.61 + night * 0.39
      c.fillStyle = gold
      for (let j = 0; j < 9; j++) {
        c.globalAlpha = a * 0.029
        const r = 11 + j * 2
        c.fillRect(u - r, h - r, r * 2, r * 2)
      }
      c.globalAlpha = a * 0.93
      c.fillStyle = '#fff3ab'
      c.fillRect(u - 2, h - 4, 4, 10)
    }
  }
  if (id === 5) {
    for (let i = 0; i < 55; i++) {
      const a = time * 0.313 - i * 0.024
      const u = round(128 + 57 * sin(a))
      const v = round(91 + 57 * cos(a))
      c.globalAlpha = 1 - i / 56
      c.fillStyle = gold
      c.fillRect(u, v, 2, 2)
      if (i === 0) {
        c.fillRect(u - 3, v, 8, 1)
        c.fillRect(u, v - 4, 1, 10)
        c.fillStyle = '#fff9dc'
        c.fillRect(u - 1, v - 1, 3, 3)
      }
    }
  }
  c.restore()
}
