import { Tile, ink, tint, snow } from './pixels.ts'
import { island } from './isles.ts'
import { TAU, random } from './math.ts'
const { sin, cos, round, floor } = Math
const indigo = 0x135391,
  blue = 0x1c89be,
  swirl = 0x5ce0ec,
  cream = 0xfff8cb,
  yellow = 0xffe964,
  honey = 0xffac40
const white = 0xffffff,
  melon = 0xff687c,
  cherry = 0xbb2c5b,
  wood = 0x8b4260,
  mint = 0x64f7aa
export const chartW = 416,
  chartH = 216
export const coordinates = [
  [46, 169],
  [94, 97],
  [155, 37],
  [264, 38],
  [201, 105],
  [365, 41],
  [53, 39],
  [262, 169],
  [317, 104],
  [154, 173]
] as const
const routes = [
  [0, 1, -16],
  [1, 2, 7],
  [2, 6, 25],
  [6, 1, 11],
  [2, 4, 7],
  [4, 3, 13],
  [3, 5, 20],
  [8, 5, -8],
  [3, 8, -7],
  [4, 8, -16],
  [7, 8, -7],
  [9, 7, 27],
  [0, 9, 23],
  [4, 9, 1],
  [1, 9, -3]
]
const rng = random(794328)
const waves = Array.from({ length: 525 }, () => [rng() * chartW, rng() * chartH, 1 + 3 * rng(), rng() * TAU])

function ocean() {
  const t = new Tile(chartW, chartH)
  const colors = [0x2d8adb, 0x33a6dc, 0x39bce1, 0x43cce4, 0x52dbdf]
  for (let y = 0; y < chartH; y++)
    for (let x = 0; x < chartW; x++) {
      const flow = sin(y * 0.23 + x * 0.019) * 0.13 + cos(x * 0.067 + y * 0.086) * 0.16
      const swell =
        sin(x * 0.044 + y * 0.09) * 0.65 + cos(x * 0.036 - y * 0.052) * 0.67 + cos(x * 0.02 + y * 0.019) * 0.28
      const n = floor(2.45 + flow + swell)
      t.pixel(x, y, colors[Math.max(0, Math.min(4, n))])
    }
  // Quiet, light shallows stop short of the wavy outer edge.
  for (const [u, v] of coordinates) {
    const offset = (u + v) * 0.17
    for (let y = -32; y <= 32; y++) {
      const r = Math.cos(y * 0.049)
      const w = (48 + 4 * sin(y * 0.18 + offset)) * r ** 0.5
      for (let x = -w; x < w; x++) {
        const xx = round(u + x),
          yy = v + y + 10
        const d = x / w
        const factor = Math.min(1, r * (1 - d * d))
        const c = t.get(xx, yy)
        t.pixel(xx, yy, tint(c, 0x64efd6, factor > 0.53 ? 0.62 : 0.3))
      }
    }
  }
  for (const [a, b, d] of routes) {
    const [x, y] = coordinates[a],
      [u, v] = coordinates[b]
    const len = Math.hypot(u - x, v - y)
    const n = round(len / 6)
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const s = (sin(f * Math.PI) * d) / len
      const px = round(x + (u - x) * f + (v - y) * s)
      const py = round(y + (v - y) * f + 5 + (x - u) * s)
      t.rect(px - 1, py, 4, 3, blue)
      t.rect(px - 1, py, 3, 2, cream)
    }
  }
  return t
}
function compass(t: Tile, x: number, y: number) {
  const a = 0x336295
  t.oval(x, y, 25, 25, blue)
  t.oval(x, y, 24, 24, indigo)
  t.oval(x, y, 22.8, 22.8, swirl)
  t.oval(x, y, 21.7, 21.7, cream)
  t.oval(x, y, 19.5, 19.5, 0x53c8da)
  t.oval(x, y, 18, 18, 0x289ebd)
  t.oval(x, y, 13, 13, 0x36b5c9)
  for (let q = 0; q < 32; q++) {
    const c = cos((q * TAU) / 32),
      s = sin((q * TAU) / 32)
    t.line(x + 20 * c, y + 20 * s, x + 18 * c, y + 18 * s, cream)
    if (q % 4) continue
    const r = q % 8 === 0 ? 20 : 14
    t.poly([x - s * 5, y + c * 5, x + c * r, y + s * r, x + s * 5, y - c * 5], a)
    t.poly(
      [x - s * 4, y + c * 4, x + c * (r - 2), y + s * (r - 2), x, y],
      q === 24 ? cherry : q % 8 ? 0x70dfea : 0x95ecf0
    )
    t.poly(
      [x + s * 4, y - c * 4, x + c * (r - 2), y + s * (r - 2), x, y],
      q === 24 ? melon : q % 8 ? cream : snow
    )
  }
  t.oval(x, y, 4, 4, ink)
  t.oval(x, y, 3.2, 3.2, honey)
  t.oval(x - 1, y - 1, 2, 2, yellow)
  t.pixel(x - 1, y - 1, snow)
  t.stamp(x - 3, y - 33, ['xxxxxxx', 'xwxxxwx', 'xwwxxwx', 'xwxwxwx', 'xwxxwwx', 'xwxxxwx', 'xxxxxxx'], {
    x: indigo,
    w: snow
  })
  for (const [d, j] of [
    [-1, 0],
    [1, 0],
    [0, 1]
  ]) {
    const pos = j
      ? ['.wwww', 'w....', '.www.', '....w', 'wwww.']
      : d === 1
        ? ['wwww', 'w...', 'www.', 'w...', 'wwww']
        : ['w...w', 'w...w', 'w.w.w', 'w.w.w', '.w.w.']
    t.stamp(x - 2 + d * 30, y - 1 + j * 29, pos, { w: blue })
    t.stamp(x - 2 + d * 30, y - 2 + j * 29, pos, { w: cream })
  }
}
const seaMap = ocean()
function boat(t: Tile, x: number, y: number, time: number) {
  const u = round(x + 13 * sin(time * 0.25)),
    v = round(y + 1.2 * cos(time * 2.4))
  t.oval(u, v + 2, 10, 2, blue)
  t.span(u - 9, u + 8, v + 2, swirl)
  t.poly([u - 7, v - 3, u + 8, v - 3, u + 4, v + 1, u - 4, v + 1], wood)
  t.span(u - 4, u + 4, v, honey)
  t.line(u, v - 17, u, v - 3, indigo)
  t.poly([u - 7, v - 5, u - 1, v - 15, u - 1, v - 5], cream)
  t.poly([u + 1, v - 5, u + 1, v - 13, u + 6, v - 5], white)
  t.path([u - 5, v - 8, u - 2, v - 11, u - 2, v - 8], melon)
  t.span(u + 1, u + 6, v - 17, melon)
  t.span(u + 1, u + 4, v - 16, cherry)
}
function gull(t: Tile, x: number, y: number, time: number) {
  const d = sin(time * 3 + x * 0.23) > 0.2 ? 2 : 0
  t.path([x - 4, y - d, x - 2, y - 1, x, y + 1, x + 2, y - 1, x + 4, y - d], blue)
  t.path([x - 4, y - d - 1, x - 2, y - 2, x, y, x + 2, y - 2, x + 4, y - d - 1], white)
}
function arch(t: Tile, x: number, y: number, time: number) {
  const seed = random(x * 72 + y)
  for (let j = 0; j < 4; j++) {
    const u = x + j * 4 - 8,
      h = y + round(4 * sin(j + time * 0.6))
    const r = 1 + round(seed() * 2)
    t.oval(u, h + 1, r + 2, 1, swirl)
    t.oval(u, h, r, r * 0.7, indigo)
    t.span(u - r + 1, u + r - 1, h - 1, blue)
    t.span(u - 2, u, h - 1, cream)
  }
}
function flag(t: Tile, x: number, y: number, done: boolean, time: number) {
  const h = round(y + (done ? 0 : 2 * sin(time * 3)))
  t.oval(x, h + 1, 8, 8, indigo)
  t.oval(x, h, 8, 8, ink)
  t.oval(x, h, 7, 7, done ? 0x0b9d79 : cherry)
  t.oval(x, h - 1, 6, 6, done ? mint : melon)
  t.span(x - 3, x + 3, h - 6, done ? snow : 0xffcaf1)
  if (done) {
    t.path([x - 3, h, x - 1, h + 2, x + 3, h - 2], ink, 1)
  } else {
    t.rect(x - 1, h - 4, 3, 5, ink)
    t.rect(x - 1, h + 2, 3, 2, ink)
    t.rect(x - 1, h - 5, 2, 5, snow)
    t.rect(x - 1, h + 2, 2, 1, snow)
  }
}

export type MapStatus = 'open' | 'ready' | 'done'
export function paintMap(t: Tile, selected: number, marks: MapStatus[], time: number) {
  t.color.set(seaMap.color)
  for (const [x, y, w, phase] of waves) {
    const v = sin(phase + time)
    if (v < -0.36) continue
    const u = round(x + 3 * cos(time * 0.53 + phase))
    if (t.get(u, round(y)) === cream) continue
    t.span(u, u + round(w), y, v > 0.77 ? 0x98fbe7 : swirl)
    if (v > 0.83) t.pixel(u + round(w * 0.5), y - 1, 0x98fbe7)
    if (v > 0.988) {
      t.line(u + 2, y - 2, u + 2, y + 3, snow)
      t.span(u, u + 4, y, snow)
    }
  }
  for (const [x, y] of [
    [18, 112],
    [123, 138],
    [376, 99],
    [232, 79],
    [294, 146]
  ])
    arch(t, x, y, time)
  boat(t, 139, 93, time)
  boat(t, 386, 128, time + 13)
  boat(t, 207, 23, time + 9)
  for (const [x, y] of [
    [115, 15],
    [106, 23],
    [274, 96],
    [285, 91],
    [18, 127],
    [33, 124],
    [113, 193],
    [356, 84]
  ]) {
    gull(t, round(x + 10 * sin(time * 0.33 + y)), round(y + 2 * cos(time * 1.3 + x)), time)
  }
  compass(t, 367, 172)
  for (let i = 0; i < coordinates.length; i++) {
    const [x, y] = coordinates[i]
    if (i === selected) {
      t.oval(x, y + 15, 41, 20, indigo)
      t.oval(x, y + 14, 40, 20, honey)
      t.oval(x, y + 14, 39, 19, yellow)
      t.oval(x, y + 14, 37, 17, snow)
    }
    island(t, i, x, y + 15, time)
    if (marks[i] && marks[i] !== 'open') flag(t, x + 27, y - 19, marks[i] === 'done', time)
    if (i === selected) {
      const u = x - 27,
        v = y - 21 + round(1.5 * sin(time * 3))
      t.poly([u - 8, v - 5, u + 8, v - 5, u, v + 5], ink)
      t.poly([u - 6, v - 4, u + 6, v - 4, u, v + 3], honey)
      t.poly([u - 5, v - 4, u + 5, v - 4, u, v + 1], yellow)
      t.span(u - 4, u + 3, v - 4, cream)
    }
  }
}
