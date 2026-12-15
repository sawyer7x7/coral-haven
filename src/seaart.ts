// Layered pixel cuttings. The guide flattens the same crown, stems and
// leaves that the reef assembles around each swaying stalk.
import { Tile, tint } from './pixels.ts'
import { plants } from './meadow.ts'
import { random, TAU } from './math.ts'

export const plantW = 41,
  plantH = 49
const { round, cos, sin } = Math
const dark = 0x221e55,
  base = 0x165b6e,
  green = 0x229a80,
  leaf = 0x5adc88,
  light = 0xe7ff92
const rainbow = [0xff6893, 0xff8e55, 0xffdc5b, 0x76ed88, 0x30def0, 0x8290ff, 0xea8af5]
function cutting(id: number) {
  const { form, colors } = plants[id]
  const [ink, mid, lit, shine] = colors
  const rng = random(id * 17 + 7)
  const tile = () => new Tile(plantW, plantH)
  const back = tile(),
    stems = tile(),
    flowers = tile(),
    front = tile()
  function blade(t: Tile, x: number, y: number, a: number, b: number, w: number, p: number[]) {
    const [lo, k, hi, top] = p
    const dx = a - x,
      dy = b - y
    const r = Math.hypot(dx, dy)
    const bend = (rng() - 0.5) * w
    for (let i = 0; i <= r; i += 0.5) {
      const q = i / r,
        f = sin(q * Math.PI),
        u = round(x + q * dx + bend * f),
        v = round(y + q * dy)
      const h = w * f ** 0.64
      t.line(u + (h * dy) / r, v - (h * dx) / r, u - (h * dy) / r, v + (h * dx) / r, lo)
      if (h > 0.6)
        t.line(
          u + (0.72 * h * dy) / r,
          v - (0.72 * h * dx) / r,
          u - (0.71 * h * dy) / r,
          v + (0.71 * h * dx) / r,
          k
        )
      if (i / r > 0.28) t.line(u, v, u + (h * 0.62 * dy) / r, v - (h * 0.62 * dx) / r, hi)
      if (i / r > 0.6 && h > 1) t.pixel(u, v, top)
    }
  }
  function head(x: number, y: number, r: number) {
    const t = flowers
    if (form === 'bell') {
      t.oval(x, y, r - 1, r, ink)
      t.oval(x - 1, y - 1, r - 2, r - 1, mid)
      t.oval(x - 2, y - 2, 1, r - 3, shine)
      t.oval(x, y + r - 2, r, 2, lit)
      t.oval(x, y + r - 1, r - 2, 1, mid)
      t.oval(x, y + r, 1, 1, shine)
    } else if (form === 'star') {
      const points = []
      for (let j = 0; j < 10; j++) {
        const a = (j * TAU) / 10 - 0.5 * Math.PI
        const d = j % 2 ? r * 0.51 : r
        points.push(x + d * cos(a), y + d * sin(a))
      }
      t.poly(points, mid)
      t.poly(
        points.map((n, i) => n * 0.72 + (i % 2 ? y : x) * 0.28),
        lit
      )
      t.rect(x - 1, y - 1, 2, 2, shine)
    } else if (form === 'lotus') {
      for (const j of [-1, 1]) {
        t.oval(x + j * 3, y, 3, 3, ink)
        t.oval(x + j * 4, y - 1, 2, 3, mid)
        t.oval(x + j * 2, y - 2, 2, 3, lit)
        t.path([x, y + 2, x + 3 * j, y, x + 4 * j, y - 3], shine)
      }
      t.oval(x, y - 2, 2, 4, shine)
      t.oval(x, y + 2, 3, 2, 0xffc046)
      t.oval(x - 1, y + 1, 2, 1, 0xffffb7)
    } else if (form === 'heart') {
      t.stamp(
        x - 5,
        y - 4,
        [
          '.ppp...ppp.',
          'plllp.plllp',
          'plwwllllllp',
          'plwlllllmlp',
          '.plllllmmp.',
          '..plllmmp..',
          '...plmmp...',
          '....pmp....',
          '.....p.....'
        ],
        { p: ink, l: lit, m: mid, w: shine }
      )
    } else if (form === 'fan') {
      t.oval(x, y, r, r - 1, mid)
      t.poly([x - r, y, x, y + r, x + r, y], ink)
      for (let j = -2; j <= 2; j++) {
        const a = x + j * 2,
          b = y - 5 + Math.abs(j)
        t.oval(a, b, 2, 2, lit)
        t.line(a, b, x, y + r - 1, j % 2 ? lit : shine)
      }
      t.oval(x, y + r, 2, 1, mid)
    } else {
      t.oval(x, y, r, r, ink)
      t.oval(x, y - 1, r - 1, r - 1, lit)
      t.oval(x, y, r - 2, r - 2, mid)
      t.oval(x - 1, y - 1, 1, 1, shine)
      t.pixel(x + 2, y + 1, shine)
    }
  }
  const greenLeaf = [base, green, leaf, light]
  // A loose fringe near the rhizome surrounds the main stems.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = 20 + sign * (5 + round(rng() * 12)),
        y = round(30 + rng() * 11)
      blade(back, 20, 46, x, y, 1.7 + rng(), greenLeaf)
    }
  }
  const leafPlant = ['leaf', 'lace', 'plume', 'prism'].includes(form)
  if (leafPlant) {
    for (let j = -2; j <= 2; j++) {
      const x = 20 + j * 7,
        y = 4 + Math.abs(j) * 9 + round(rng() * 2)
      const target = j % 2 ? back : stems
      if (form === 'prism') {
        for (let i = 0; i < 47 - y; i++) {
          const a = round(20 + ((x - 20) * i) / (47 - y) + sin(i * 0.24 + j) * 2)
          const w = i > 43 - y ? 1 : 2
          const c = rainbow[(7 + j + floor(i / 6)) % 7]
          target.rect(a - w, 45 - i, w * 2 + 1, 1, tint(c, ink, 0.58))
          target.rect(a - w, 45 - i, w + 1, 1, c)
          target.pixel(a - 1, 45 - i, tint(c, 0xffffff, 0.49))
        }
      } else {
        target.path([20, 46, x, y + 2], ink, 1)
        const len = 46 - y
        for (let i = 0; i < 9; i++) {
          const w = (i + 1) / 10
          const u = round(x * w + 20 * (1 - w)),
            v = round(46 - w * len)
          const l = (i % 2 ? 1 : -1) * round(5 - 1.2 * w)
          if (form === 'leaf') blade(target, u, v, u + l, v - 5, 2.7, colors)
          else if (form === 'plume') blade(target, u, v, u + l, v - 8, 1.8, colors)
          else {
            target.path([u, v, u + l, v - 2, u + l, v - 5], mid)
            target.oval(u + l, v - 5, 1, 1, lit)
            target.pixel(u + l, v - 6, shine)
          }
        }
        target.line(20, 45, x, y + 2, lit)
        target.oval(x, y + 1, 1, 2, shine)
      }
    }
  } else {
    for (const [j, x, y] of [
      [0, 19, 8],
      [1, 8, 19],
      [2, 32, 17],
      [3, 23, 25]
    ]) {
      const ax = round((x + 20) * 0.5 + sin(j * 3) * 2)
      const path = [20, 46, ax, y + 12, x, y + 5, x, y]
      stems.path(path, base, 1)
      stems.path(path, form === 'star' ? 0x71bffe : leaf)
      for (const sign of [-1, 1]) blade(stems, ax, y + 13, ax + sign * 6, y + 6, 2.6, greenLeaf)
      head(x, y, j === 0 ? 6 : 5)
      if (form === 'pearl') head(x - 4, y + 5, 3)
    }
  }
  for (const [a, b] of [
    [8, 40],
    [15, 33],
    [26, 37],
    [32, 40]
  ])
    blade(front, 20, 46, a, b, 2.5, form === 'prism' ? colors : greenLeaf)
  front.oval(20, 46, 11, 2, 0x383474)
  front.oval(20, 45, 10, 2, 0x7259a8)
  front.oval(18, 44, 7, 2, 0x8271bf)
  front.oval(14, 44, 4, 1, 0xc499ce)
  front.oval(12, 45, 3, 1, 0x59478d)
  front.oval(26, 44, 4, 2, base)
  front.oval(26, 43, 2, 1, green)
  front.oval(19, 43, 3, 2, green)
  front.oval(18, 42, 2, 1, leaf)
  front.rect(22, 45, 3, 1, lit)
  front.pixel(24, 44, shine)
  return [back, stems, flowers, front].map((t) => t.outline(dark))
}
const floor = Math.floor
export const plantLayers = plants.map((_, id) => cutting(id))
export const cuttings = plantLayers.map((layers) => {
  const sprig = new Tile(plantW, plantH)
  for (const layer of layers) sprig.paste(layer, 0, 0)
  return sprig
})
