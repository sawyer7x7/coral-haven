import { Tile, tint } from './pixels.ts'
import { animals } from './shallows.ts'
const hues = [
  [0x325a4e, 0x5ca589, 0x9bc37e, 0xf6cf78],
  [0x722e39, 0xbb5050, 0xf18b53, 0xfbd481],
  [0xa45063, 0xd77e87, 0xf2c9af, 0xffedcf],
  [0x2d4059, 0x557797, 0x94b0c1, 0xe6bd79],
  [0x36523e, 0x699750, 0xadc761, 0xe4d886],
  [0x744235, 0xc06a3b, 0xf1b45f, 0xffeaab],
  [0x485775, 0x789db4, 0xb1cfca, 0xfcf5d8],
  [0x53345a, 0x945391, 0xcb8fa6, 0xffcd73]
]
const { sin, cos, PI, abs, round } = Math
const ink = 0x1a2630,
  white = 0xfff5db
const atlas = new Map<number, Tile>()
const stamps = new Map<number, HTMLCanvasElement>()
export function liveStamp(id: number, phase = 0) {
  const i = id * 8 + (phase & 7)
  let img = stamps.get(i)
  if (!img) stamps.set(i, (img = neighbor(id, phase).canvas()))
  return img
}
export function neighbor(id: number, phase = 0) {
  const i = id * 8 + (phase & 7)
  let n = atlas.get(i)
  if (!n) atlas.set(i, (n = draw(id, phase & 7)))
  return n
}
function draw(id: number, phase: number) {
  const { form, palette } = animals[id >> 2][id % 4]
  const t = new Tile(64, 48)
  const [dark, mid, lit, gold] = hues[palette]
  const a = (phase * PI) / 4,
    s = sin(a),
    d = round(2 * s)
  const line = (p: number[], c = dark, r = 0) => t.path(p, c, r)
  const fill = (p: number[], c = mid) => t.poly(p, c)
  const eye = (x: number, y: number) => {
    t.oval(x, y, 1.75, 1.9, ink)
    t.pixel(x, y - 1, white)
  }
  const curve = (x: number, y: number, rx: number, ry: number, c = mid, b = lit, l = dark) => {
    t.oval(x, y, rx, ry, l)
    t.oval(x, y - ry * 0.15, rx * 0.94, ry * 0.84, c)
    t.oval(x - rx * 0.12, y - ry * 0.43, rx * 0.71, ry * 0.48, b)
  }
  const shell = (x: number, y: number, R: number) => {
    curve(x, y, R, R * 0.94)
    for (let i = 0; i < 10 * R; i++) {
      const v = i / (10 * R),
        p = v * 13 - 0.9,
        z = R * (1 - v)
      const u = x + cos(p) * z,
        b = y + sin(p) * z
      t.pixel(u, b, dark)
      t.pixel(u, b - 1, i % 13 < 6 ? gold : white)
      if (i % 8 === 1) t.line(u, b, x + cos(p - 0.31) * z * 0.66, y + sin(p - 0.31) * z * 0.66, mid)
    }
  }
  if (form === 'prawn') {
    line([22, 22, 15, 17, 9, 16, 4, 18, 2, 21], gold)
    line([20, 23, 16, 18, 8, 10, 5, 10], lit)
    line([35, 24, 23, 31, 15, 32, 10, 30], lit)
    for (let j = 0; j < 6; j++) {
      const x = 22 + 3 * j,
        z = round(2 * sin(a + j))
      line([x, 23, x - 5 + z, 30, x - 2 + z, 34], gold)
    }
    for (let i = 5; i >= 0; i--) {
      const x = 27 + 4 * i,
        y = 21 + (i - 2) ** 2 * 0.47
      curve(x, y, 7 - i * 0.48, 6 - i * 0.68)
      t.oval(x + 2, y - 1, 1, 5 - i * 0.8, gold)
    }
    fill([46, 22, 53, 20 + d, 58, 18 + d, 56, 23, 50, 25, 58, 27, 56, 29 + d, 49, 27, 45, 25])
    line([48, 24, 57, 20 + d], gold)
    fill([12, 19, 23, 17, 26, 23, 18, 26, 15, 24], lit)
    eye(18, 21)
    line([14, 28, 9, 32, 4, 31], gold)
  } else if (form === 'crab' || form === 'hermit') {
    for (const side of [-1, 1]) {
      const X = (x: number) => 32 + x * side
      for (let i = 0; i < 4; i++) {
        const k = i % 2 ? d : -d
        line([X(7), 27, X(14 + i * 2), 22 + i * 2, X(21 - i + k), 34 + i, X(20 - i + k), 36 + i], dark, 1)
        line([X(7), 26, X(14 + i * 2), 21 + i * 2, X(21 - i + k), 33 + i], lit)
      }
      const y = 16 + side * d
      if (form === 'crab' || side === -1) {
        line([X(11), 26, X(22), 23, X(24), y], mid, 2)
        fill(
          [
            X(19),
            y + 4,
            X(18),
            y,
            X(22),
            y - 6,
            X(26),
            y - 9,
            X(23),
            y - 2,
            X(29),
            y - 5,
            X(29),
            y,
            X(24),
            y + 5
          ],
          mid
        )
        line([X(19), y + 2, X(21), y - 3, X(26), y - 9], gold)
      }
    }
    if (form === 'hermit') shell(39, 18, 14)
    const x = form === 'hermit' ? 24 : 32,
      y = form === 'hermit' ? 28 : 25
    curve(x, y, form === 'hermit' ? 9 : 15, 7)
    for (const j of [-1, 1]) {
      t.oval(x + 5 * j, y - 6, 2, 4, mid)
      eye(x + 5 * j, y - 8)
      t.oval(x + 7 * j, y + 1, 3, 1, gold)
    }
    line([x - 2, y + 2, x, y + 3, x + 2, y + 2])
  } else if (form === 'bunny' || form === 'slug' || form === 'snail') {
    fill([11, 31, 22, 26, 43, 27, 56, 33, 50, 36, 26, 37, 11, 36, 8, 34], lit)
    line([10, 34, 19, 35, 42, 35, 52, 33], gold)
    if (form === 'snail') shell(37, 21, 14)
    else {
      curve(31, 28, 17, 8)
      for (let i = 1; i < 7; i++) {
        const x = 22 + 4 * i
        if (form === 'bunny') {
          if (i >= 5) line([x, 27, x - 1, 20, x + 2 + d, 16], mid, 1)
          t.oval(x, 27 - (i % 2) * 3, 1, 1, ink)
        } else {
          fill(
            [x - 6, 28, x - 7, 19 + (i % 3), x + d, 16 + (i % 2) * 5, x + 2 + d, 18 + (i % 2) * 3, x + 3, 28],
            mid
          )
          line([x - 5, 27, x - 6, 21 + (i % 3), x + d, 16 + (i % 2) * 5, x + 1 + d, 18 + (i % 2) * 3], gold, 1)
        }
      }
    }
    curve(18, 28, 9, 7, lit, form === 'bunny' ? white : gold, mid)
    for (let j = 0; j < 2; j++) {
      const x = 15 + 6 * j
      const z = x + (j === 0 ? -6 : 3) + d
      line([x, 24, z, 14], mid, 1.5)
      line([x, 24, z, 14], gold)
      t.oval(z, 14, 2, form === 'bunny' ? 3 : 2, form === 'bunny' ? dark : lit)
      if (form === 'snail') eye(z, 14)
    }
    if (form !== 'snail') eye(13, 27)
  } else if (form === 'newt' || form === 'dragon' || form === 'phoenix') {
    const wing = form === 'phoenix',
      dragon = form === 'dragon'
    const loc = (x: number) => round(24 + sin(x * 0.135 + a) * ((x - 8) / 10))
    if (wing) {
      for (const dir of [-1, 1]) {
        for (let i = 6; i >= 0; i--) {
          const y = loc(27) + dir * (19 - i * 1.4 + 1.2 * d)
          const x = 32 + i * 4
          fill([18, 24, x - 10, y + 3 * dir, x, y, x - 7, y - 3 * dir, 30, 24], i % 2 ? mid : lit)
          line([21, 24, x - 8, y + 2 * dir, x, y], gold)
        }
      }
    }
    for (let x = 60; x >= 12; x--) {
      const y = loc(x),
        r = x > 36 ? (61 - x) * 0.16 : 4
      t.oval(x, y, r, r, dark)
      t.oval(x, y - 1, r * 0.9, r * 0.84, mid)
      if (x % 5 === 1 && x < 56) {
        if (dragon || wing) t.line(x, y - 3, x + 4, y - 7, gold, 1)
        t.oval(x, y - 1, 1, 1, x % 3 > 0 ? gold : white)
      }
      if (!wing && (x === 22 || x === 35)) {
        const j = x === 22 ? -1 : 1
        line([x, y + 1, x + 4 * j + d, y + 6, x + 1 * j + d, y + 10, x + 4 * j + d, y + 11], lit, 1)
      }
    }
    curve(13, 23, 9, 5)
    if (wing) fill([6, 23, 2, 24, 8, 26], gold)
    if (dragon) {
      line([6, 24, 3, 28, 8, 30, 11, 29], gold)
      line([12, 21, 15, 15, 20, 10], gold, 1)
      line([16, 15, 15, 11], gold)
      fill([15, 22, 24 + d, 16, 19, 22, 25, 24, 18, 26], lit)
    }
    eye(10, 21)
  } else if (form === 'turtle') {
    fill([19, 27, 31, 20, 56, 27, 44, 29, 24, 30], gold)
    curve(33, 22, 18, 11, dark, mid)
    for (let i = 0; i < 4; i++) {
      const y = 17 + abs(i - 1.5) * 3
      t.oval(21 + i * 8, y, i === 0 ? 3 : 4, 4, lit)
      t.oval(20 + i * 8, y - 1, 2, 1, gold)
    }
    line([15, 26, 38, 27, 51, 25], gold, 1)
    fill([24, 26, 27, 31, 15 + d * 2, 38 - d, 13 + d * 2, 35 - d, 19, 27], mid)
    line([21, 28, 15 + d * 2, 37 - d], lit, 1)
    fill([38, 28, 48, 28, 54, 34 + d, 45, 34 + d], mid)
    curve(12, 23, 8, 6)
    eye(9, 21)
  } else if (form === 'jelly' || form === 'squid') {
    const jelly = form === 'jelly'
    for (let j = -3; j <= 3; j++) {
      const y = 42 - abs(j) * 3
      for (let b = 18; b < y; b++) {
        const x = 32 + j * 3 + sin(b * 0.43 + j + a) * (b - 14) * 0.21
        t.oval(x, b, j % 2 === 0 ? 1.35 : 1, 1, j % 2 === 0 ? lit : mid)
        if (b % 5 === 0) t.pixel(x, b, gold)
      }
    }
    if (jelly) {
      const w = 14 - d
      curve(32, 17 + d, w, 12 + d)
      t.oval(32, 21 + d, w + 1, 4, dark)
      t.oval(32, 20 + d, w, 3, mid)
      for (let j = -3; j <= 3; j++) t.oval(32 + (j * w) / 3, 21 + d - abs(j) * 0.5, 2, 2, gold)
      line([23, 14, 26, 11, 32, 10], white)
      t.oval(37, 14, 1, 1, white)
    } else {
      fill([32, 3, 42 + d, 10, 37, 17, 27, 17, 22 - d, 10], tint(lit, gold, 0.31))
      curve(32, 13, 7 + d, 10)
      for (const x of [28, 36]) {
        t.oval(x, 22, 3, 4, gold)
        eye(x, 21)
      }
    }
  } else if (form === 'nautilus') {
    for (let j = 0; j < 7; j++) {
      line([24, 27, 11 - j, 23 + j * 2 + d, 5 - j * 0.5, 21 + j * 2 + d], mid, 1)
      line([24, 27, 11 - j, 22 + j * 2 + d, 5 - j * 0.5, 20 + j * 2 + d], gold)
    }
    curve(25, 25, 12, 7, lit, gold)
    shell(38, 21, 17)
    eye(17, 24)
  } else if (form === 'angel') {
    for (const j of [-1, 1]) {
      const x = 32 + j * (17 + d)
      fill([32, 16, x, 8 + d, x, 14, x - 7 * j, 22, 32, 24], mid)
      line([32, 17, x, 8 + d, x, 13], white)
      line([32, 19, x, 14], lit)
    }
    curve(32, 21, 5, 12)
    fill([28, 12, 27, 5, 32, 9, 36, 5, 36, 13], lit)
    line([32, 23, 31, 35, 34 + d, 43], lit, 1)
    t.oval(32, 20, 2, 3, gold)
  } else if (form === 'whale') {
    fill(
      [
        22,
        15,
        35,
        19,
        51,
        21 + d,
        58,
        15 + d,
        60,
        15 + d,
        57,
        23 + d,
        61,
        30 + d,
        57,
        29 + d,
        51,
        25 + d,
        31,
        31,
        19,
        33
      ],
      mid
    )
    line([23, 14, 38, 19, 51, 21 + d, 58, 15 + d], lit)
    curve(20, 24, 16, 10)
    t.oval(19, 29, 13, 5, gold)
    line([6, 27, 15, 28, 26, 27], dark)
    fill([24, 26, 32, 29, 36, 38 + d, 28, 34 + d], mid)
    eye(15, 24)
    for (let j = 0; j < 4; j++) t.pixel(35 + j * 4, 24 + (j % 2), white)
  } else if (form === 'ray') {
    line([27, 24, 44, 22, 58, 25 + d, 62, 23 + d], gold)
    const y = 6 + 4 * s
    fill([8, 22, 16, 17, 29, y, 38, y - 1, 31, 17, 43, 24, 29, 31, 13, 27], mid)
    line([10, 21, 27, y, 38, y - 1], lit, 1)
    fill([7, 21, 18, 18, 39, 22, 43, 24, 35, 29, 32, 45 - y * 0.43, 22, 39 - y * 0.4, 14, 29, 8, 28], lit)
    line([9, 26, 18, 29, 23, 37 - y * 0.4, 31, 44 - y * 0.43], gold, 1)
    for (let i = 0; i < 6; i++) t.oval(19 + i * 2, 22 + (i % 3) * 3, 1, 1, i % 2 ? dark : white)
    eye(13, 22)
  }
  return t.outline(tint(ink, dark, 0.3))
}
