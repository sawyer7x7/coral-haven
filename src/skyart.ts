import { Tile, tint } from './pixels.ts'
import { random, clamp } from './math.ts'

// The points are the fishing village's star charts, in the order of the
// glow collection. Each stroke follows a recognizable part of its symbol.
export const figures = [
  [
    [
      0, 2, -11, -7, -37, -21, -33, 1, -19, 8, -29, 19, -13, 27, 0, 10, 13, 27, 29, 19, 19, 8, 33, 1, 37, -21,
      11, -7, 0, 2, 0, 10
    ],
    [-10, -23, 0, -11, 10, -23],
    [0, -11, 0, 2]
  ],
  [
    [-15, -14, -10, -24, 10, -24, 15, -14, -15, -14, -20, 17, -9, 24, 9, 24, 20, 17, 15, -14],
    [-20, 17, 20, 17],
    [-9, 24, -9, 31],
    [9, 24, 9, 31],
    [-8, 6, 0, -6, 8, 6, 0, 12, -8, 6]
  ],
  [
    [
      -29, 21, -19, 8, -26, -10, -22, -23, -13, -24, -6, -15, 6, -15, 13, -24, 22, -23, 26, -10, 19, 8, 29, 21,
      10, 15, 0, 21, -10, 15, -29, 21
    ],
    [-14, -3, 0, 3, 14, -3]
  ],
  [
    [0, -11, -14, -21, -36, -18, -36, 16, -13, 14, 0, 23, 13, 14, 36, 16, 36, -18, 14, -21, 0, -11, 0, 23],
    [-24, -5, -12, -5],
    [12, -5, 24, -5]
  ],
  [
    [-30, 13, -22, -15, 2, -30, 13, -5, -30, 13, 2, -30],
    [-22, -15, 13, -5],
    [-30, 13, -14, 24, 6, 15, 23, 25, 35, 15]
  ],
  [
    [-12, -15, -26, -6, -22, 11, 0, 30, 22, 11, 26, -6, 12, -15, -12, -15],
    [-12, -15, -21, -23, -7, -22, 0, -30, 7, -22, 21, -23, 12, -15],
    [-11, -3, 0, 12, 11, -3]
  ],
  [
    [
      0, 22, -25, 15, -37, -6, -14, -1, -22, -17, -4, -10, 0, -28, 10, -10, 24, -17, 16, -1, 37, -6, 25, 15, 0,
      22, -14, -1
    ],
    [-4, -10, 0, 22, 10, -10],
    [0, 22, 16, -1]
  ],
  [
    [
      -15, -4, -22, -24, -15, -31, -8, -26, -3, -7, 3, -7, 8, -26, 15, -31, 22, -24, 15, -4, 23, 10, 15, 23, 0,
      27, -15, 23, -23, 10, -15, -4
    ],
    [-10, 8, 0, 14, 10, 8]
  ],
  [
    [-36, 1, -26, -15, 0, -24, 26, -15, 36, 1, 23, -3, 12, 2, 0, -3, -12, 2, -23, -3, -36, 1],
    [-12, 2, 0, -24, 12, 2],
    [0, -3, 0, 23, 9, 29, 16, 18]
  ],
  [
    [-40, -4, -26, -13, -17, -2, -8, -18, 12, -22, 31, -14, 38, 3, 29, 14, 6, 22, -15, 14, -22, 1, -40, -4],
    [-26, -13, -16, -23, -10, -9],
    [12, 22, -3, 29, -5, 12]
  ],
  [
    [-32, 9, 32, 9, 20, 25, -17, 25, -32, 9],
    [-8, 9, -8, -29, 20, -22, -8, -18],
    [-10, -14, -28, 4, -10, 4],
    [-2, -14, 23, 3, -2, 3, -2, -14]
  ],
  [
    [-4, 12, -14, -1, 5, -22, 29, -29, 24, -8, 2, 15, -4, 12],
    [-13, -1, -27, 1, -35, 13, -9, 8],
    [2, 15, 1, 26, -12, 32, -5, 12],
    [5, -22, 24, -8],
    [-14, 16, -24, 26]
  ],
  [
    [-30, -23, -10, -14, 10, -14, 30, -23, 26, 0, 30, 12, 16, 23, 0, 26, -16, 23, -30, 12, -26, 0, -30, -23],
    [-14, 3, 0, 10, 14, 3],
    [-22, 8, -40, 4],
    [-23, 13, -38, 18],
    [22, 8, 40, 4],
    [23, 13, 38, 18]
  ],
  [
    [
      -22, -15, -10, -16, -3, -29, 12, -32, 20, -22, 15, -11, 5, -3, 14, 5, 10, 21, -3, 30, -15, 27, -19, 17,
      -9, 12, -5, 19
    ],
    [15, -11, 29, -3, 14, 5],
    [-22, -15, -25, -8, -6, -8]
  ],
  [
    [-28, -2, -22, -18, -9, -27, 9, -27, 22, -18, 28, -2, 13, 3, 0, -2, -13, 3, -28, -2],
    [-19, 1, -23, 15, -16, 24],
    [-6, 1, -1, 16, -6, 29],
    [7, 1, 14, 17, 11, 26],
    [21, 1, 25, 12, 21, 20]
  ]
]

const pearl = 0xfff2bc,
  pale = 0xfffef5,
  pink = 0xffa3c5,
  ice = 0x76f7ff,
  night = 0x151748,
  shadow = 0x22245e
function shine(t: Tile, u: number, v: number, r: number, c: number, opacity: number) {
  const x = Math.round(u),
    y = Math.round(v)
  for (let j = Math.max(0, y - r); j <= Math.min(t.h - 1, y + r); j++) {
    for (let i = Math.max(0, x - r); i <= Math.min(t.w - 1, x + r); i++) {
      const d = (i - x) ** 2 + (j - y) ** 2
      if (d >= r * r) continue
      const strength = opacity * (1 - Math.sqrt(d) / r) ** 2
      const n = i + j * t.w
      t.color[n] = tint(t.color[n], c, strength)
    }
  }
}
function sparkle(t: Tile, x: number, y: number, n: number, c: number) {
  t.rect(x - n, y, 2 * n + 1, 1, c)
  t.rect(x, y - n, 1, 2 * n + 1, c)
  if (n >= 3) t.oval(x, y, 1.6, 1.6, pale)
  t.pixel(x, y, pale)
}
export function connect(t: Tile, id: number, x: number, y: number, size: number, time: number, dim = false) {
  const stars = new Set<number>()
  for (const stroke of figures[id]) {
    const points = stroke.map((n, i) => Math.round((i % 2 ? y : x) + n * size))
    t.path(points, dim ? 0x594f9b : 0x92dbff)
    for (let i = 0; i < points.length; i += 2) stars.add(points[i + 1] * t.w + points[i])
  }
  let i = 0
  for (const key of stars) {
    const u = key % t.w,
      v = Math.floor(key / t.w)
    if (dim) {
      t.oval(u, v, 1, 1, 0x8687d9)
      continue
    }
    const lit = 0.54 + 0.46 * Math.cos(time * 1.72 + i * 7.81)
    const c = i % 3 === 0 ? pink : i % 3 === 1 ? ice : pearl
    shine(t, u, v, 7, c, 0.74)
    sparkle(t, u, v, lit > 0.95 ? 3 : lit > 0.56 ? 2 : 1, lit > 0.56 ? c : pale)
    i++
  }
}

function moon(t: Tile, x: number, y: number, r: number) {
  shine(t, x, y, r * 4, 0x74c0fc, 0.52)
  const old = t.clone()
  t.oval(x, y, r, r, 0xffb5a8)
  t.oval(x, y - 1, r - 1, r - 1, 0xffedbd)
  t.oval(x, y - 2, r - 2, r - 3, 0xfff7cd)
  for (let j = y - r; j <= y + r; j++)
    for (let i = x - r; i <= x + r; i++) {
      if ((i - x - r * 0.38) ** 2 + (j - y + r * 0.31) ** 2 < (r * 0.87) ** 2) t.pixel(i, j, old.get(i, j))
    }
  sparkle(t, x + 5, y - 1, 2, pearl)
  sparkle(t, x + 13, y - 9, 1, pearl)
}
function lighthouse(t: Tile, x: number, y: number) {
  t.poly([x - 5, y - 37, x + 5, y - 37, x + 9, y, x - 10, y], night)
  t.poly([x - 4, y - 36, x + 4, y - 36, x + 7, y, x - 8, y], 0x7663b4)
  for (let i = 0; i < 3; i++) {
    const h = y - 12 - i * 11
    t.rect(x - 6 + i, h, 12 - i * 2, 5, 0xca518c)
    t.rect(x + 4 - i, h, 2, 5, pink)
    t.rect(x + 4 - i, h + 5, 2, 6, 0xffede0)
    t.rect(x - 1, h - 4, 2, 3, night)
    t.pixel(x, h - 3, pearl)
  }
  t.rect(x - 8, y - 38, 17, 3, night)
  t.rect(x - 6, y - 47, 13, 10, night)
  t.poly([x - 8, y - 46, x, y - 53, x + 7, y - 46], night)
  t.path([x - 5, y - 47, x, y - 51, x + 6, y - 46], 0xff7b94)
  t.rect(x - 4, y - 45, 9, 6, 0xfb8c65)
  t.rect(x - 3, y - 44, 7, 5, pearl)
  t.rect(x, y - 56, 1, 5, night)
  t.pixel(x, y - 56, pink)
  shine(t, x, y - 42, 22, 0xff9954, 0.46)
  shine(t, x, y - 42, 9, pearl, 0.9)
  t.rect(x - 1, y - 43, 4, 4, pale)
  t.rect(x - 3, y - 7, 5, 8, night)
  t.rect(x - 2, y - 6, 3, 5, 0xffab69)
}
function town(t: Tile, x: number, y: number, size: number) {
  t.rect(x - size, y - size, size * 2, size, tint(shadow, night, 0.6))
  t.poly([x - size - 2, y - size, x - 1, y - size * 2, x + size + 1, y - size], 0x282568)
  t.line(x - size - 2, y - size, x - 1, y - size * 2, 0xff7599)
  t.line(x - 1, y - size * 2, x + size + 1, y - size, 0xae5589)
  t.rect(x + 2, y - size * 2, 2, size - 1, 0x282568)
  for (let i = x - size + 2; i < x + size - 1; i += 4) {
    t.rect(i, y - size + 2, 2, 3, 0xff9d63)
    t.pixel(i, y - size + 3, pearl)
  }
}
function shore(t: Tile, h: number, compact: boolean) {
  const rand = random(8373)
  const w = t.w
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w; x++) {
      const y =
        h -
        Math.max(
          0,
          Math.round(
            (9 +
              Math.sin(x * 0.073 + layer * 5) * 3 +
              Math.sin(x * 0.018 - layer * 8) * 5 +
              Math.sin(x * 0.16)) *
              Math.abs(Math.cos((x / w) * Math.PI)) ** 0.46 +
              rand() * 1.2 -
              4 * layer +
              1
          )
        )
      t.rect(x, y, 1, h - y, [0x91569d, 0x584389, 0x3a307c][layer])
      if (layer === 2 && rand() < 0.18) t.pixel(x, y - 1, rand() < 0.3 ? pink : pearl)
    }
  }
  const island = (fromRight: boolean) => {
    for (let i = 0; i < 94; i++) {
      const x = fromRight ? w - 1 - i : i
      const y = h - Math.floor((1 - i / 94) * (14 + 3 * Math.sin(i * 0.16) + rand() * 3))
      t.rect(x, y, 1, h - y, fromRight ? shadow : night)
      if (rand() < 0.23) t.pixel(x, y - 1, 0x7384cb)
    }
  }
  island(true)
  for (let i = 6; i < 78; i += 12) town(t, w - i, h - 10 + Math.floor(i * 0.1), 5 + Math.floor(rand() * 4))
  island(false)
  const light = compact ? 18 : 35
  lighthouse(t, light, h - (compact ? 13 : 7))
  town(t, light + 15, h - (compact ? 10 : 6), 7)
  town(t, light + 28, h - (compact ? 7 : 2), 5)
  for (let i = 0; i < 12; i++) {
    for (let side = 0; side < 2; side++) {
      const x = side ? w - 1 - i * 3 : compact ? i : i * 2
      const top = h - 13 - Math.floor(rand() * 12 + 18 - i)
      const color = i % 3 === 0 ? 0x323375 : i % 3 === 1 ? 0x252256 : 0x151744
      for (let j = 0; j < 4; j++)
        t.poly([x, top + j * 5, x - j - 3, top + 10 + j * 5, x + j + 3, top + 10 + j * 5], color)
      t.rect(x - 1, top + 16, 3, h - top - 16, color)
    }
  }
}

const stops = [0x0f123c, 0x222663, 0x353c91, 0x694ea8, 0xb55ba7, 0xff94ad]
export function harbor(w: number, h: number, base: number, poster = false) {
  const t = new Tile(w, h)
  const rand = random(410413)
  for (let y = 0; y < base; y++) {
    const u = 5 * (y / base) ** (poster ? 2.9 : 1.9)
    t.span(0, w - 1, y, tint(stops[Math.floor(u)], stops[Math.floor(u) + 1], u % 1))
  }
  // Folds of blue and green aurora above the horizon.
  for (let x = 0; x < w; x++) {
    const X = x / w
    const y0 =
      base * (0.44 + 0.23 * Math.sin(X * 5.3 + 0.3) + 0.04 * Math.cos(X * 19) + 0.09 * Math.sin(X * 10 - 1))
    const d = 0.32 + rand() * 0.34 + 0.22 * Math.cos(X * 38)
    const strength = poster ? 0.17 : 0.25 + 0.53 * Math.abs(X * 2 - 1)
    for (let i = 0; i < base * 0.57; i++) {
      const y = Math.round(y0 - i)
      if (y < 0) break
      const n = x + w * y
      const wave = rand() * 0.04 + (0.9 + 0.1 * Math.sin(X * 9)) * Math.max(0, 1 - i / (base * 0.57)) ** 2
      t.color[n] = tint(
        t.color[n],
        i < 2 ? 0x8ffdfd : i < base * 0.21 ? 0x50e5f6 : 0x567ddd,
        clamp(d * strength * wave)
      )
    }
  }
  for (let i = 0; i < (w * base) / 87; i++) {
    const x = Math.floor(rand() * w),
      y = Math.floor(rand() * (base - 5))
    t.pixel(x, y, tint(t.get(x, y), i % 2 ? 0xffb8fa : 0xd1faff, rand() * (poster ? 0.46 : 0.64) + 0.1))
  }
  if (!poster) moon(t, w - 48, 26, 13)
  for (let y = base; y < h; y++) {
    const s = (y - base) / (h - base)
    t.span(0, w - 1, y, tint(0x6b67bd, 0x121344, s))
    for (let i = 0; i < w / 3; i++) {
      const x = Math.floor(rand() * w)
      const d = Math.abs(x - w / 2) / (w / 2)
      const c = d > 0.62 && rand() > 0.24 ? night : rand() < 0.38 ? 0xbe79ce : 0x6eb5ed
      t.span(x, x + rand() * 6, y, tint(t.get(x, y), c, (0.2 + 0.4 * rand()) * (1 - 0.6 * s)))
    }
  }
  shore(t, base, w === 480 && base > 235)
  return t
}
export function tide(t: Tile, base: number, time: number, poster = false) {
  const rand = random(2714)
  for (let i = 0; i < t.w / 8; i++) {
    const x = Math.round(rand() * t.w),
      y = Math.round(rand() * base * 0.78)
    const q = Math.sin(i * 4.3 + time * 1.3)
    if (!poster && x > 84 && x < t.w - 84 && y > 15) continue
    const star = tint(0x807bd0, i % 2 ? 0xffedaa : 0xc3edff, (1 + q) / 2)
    if (q > 0.35) sparkle(t, x, y, q > 0.91 ? 2 : 1, star)
    else t.pixel(x, y, star)
  }
  const flight = (time + 1.3) % 8
  if (!poster && flight < 2) {
    const x = 10 + flight * 47,
      y = 28 * flight - 13
    for (let i = 1; i < 30; i++) {
      const u = Math.round(x - i),
        v = Math.round(y - i * 0.6)
      t.pixel(u, v, tint(t.get(u, v), 0xffcafa, (1 - i / 30) ** 2))
    }
    sparkle(t, x, y, 1, pink)
  }
  for (let i = 0; i < 128; i++) {
    const column = i % 3 === 0 ? (t.w === 480 && base > 235 ? 18 : 35) : i % 3 === 1 ? t.w - 55 : t.w / 2
    const x = column + (rand() - 0.5) * (i % 3 === 2 ? 126 : 46)
    const y = base + 1 + Math.floor(rand() * (t.h - base))
    const light = 0.5 + 0.5 * Math.sin(time * 2.2 + rand() * 34)
    const shade = i % 3 === 2 ? 0x9585ec : i % 2 ? 0xff96a3 : 0xffe18a
    const start = Math.round(x + light * 3)
    t.span(start, start + light * 5, y, tint(t.get(start, y), shade, light * 0.8))
  }
}
