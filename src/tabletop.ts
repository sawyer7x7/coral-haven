import { Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
import { kitten } from './kitten.ts'
import { cupX } from './sunroom.ts'
import type { Life, Seat } from './sunroom.ts'

const { round, sin } = Math
const ink = 0x41204b,
  brown = 0x8a4355,
  walnut = 0xad5150,
  pink = 0xed8886,
  honey = 0xf9bc73,
  light = 0xffe1a2,
  white = 0xfff0cf
export function timber(b: Tile, x: number, y: number, w: number, h: number, side = false) {
  b.rect(x, y, w, h, ink)
  b.rect(x + 1, y + 1, w - 2, h - 2, brown)
  b.rect(x + 2, y + 1, w - 4, h - 3, walnut)
  b.rect(x + 2, y + 1, w - 4, h - 4, 0xda7b56)
  if (side) {
    b.rect(x + 2, y + 2, 1, h - 4, light)
    b.rect(x + w - 3, y + 2, 1, h - 4, walnut)
    b.rect(x + 3, y + 4, 1, h - 9, honey)
    return
  }
  b.rect(x + 2, y + 1, w - 4, 1, light)
  b.rect(x + 2, y + 2, w - 4, 1, honey)
  for (let i = 0; i < w * 0.067; i++) {
    const xx = x + 2 + ((i * 23.5) % (w - 12)),
      yy = y + 3 + (i % Math.max(h - 6, 1))
    b.rect(xx, yy, Math.min(((i * 21) % 13) + 3, w - 5 - (xx - x)), 1, i % 2 ? walnut : 0xf6a467)
  }
}
const plantDyes = [
  [0x215062, 0x218661, 0x58bb70, 0xa8e472, 0xdffe95],
  [0x35375f, 0x2d7161, 0x2ead83, 0x58d592, 0xc2eb75],
  [0x553559, 0x995176, 0xe2607c, 0xfb9886, 0xffdc91]
]
function blade(b: Tile, x: number, y: number, u: number, v: number, w: number, id = 0) {
  const d = plantDyes[id]
  const a = Math.max(1, Math.hypot(x - u, y - v))
  const dx = (-(v - y) * w) / a,
    dy = ((u - x) * w) / a
  const midX = 0.38 * x + 0.62 * u,
    midY = 0.38 * y + 0.62 * v
  const e = 0.76 * x + 0.24 * u,
    f = 0.76 * y + 0.24 * v
  const p = [
    x,
    y,
    e + 0.68 * dx,
    f + 0.68 * dy,
    midX + dx,
    midY + dy,
    u,
    v,
    midX - dx,
    midY - dy,
    e - 0.56 * dx,
    f - 0.56 * dy
  ]
  b.poly(p, d[0])
  b.poly(
    p.map((n, i) => n * 0.84 + (i % 2 ? midY : midX) * 0.16),
    d[1]
  )
  b.poly([x, y, midX + 0.81 * dx, midY + 0.81 * dy, u, v], d[2])
  b.line(x, y, u, v, d[3])
  b.line(midX, midY, 0.19 * x + 0.81 * u, 0.19 * y + 0.81 * v, d[4])
}
function blossom(b: Tile, x: number, y: number, mint = false) {
  const petal = mint ? 0xfffbcc : 0xff88a2,
    highlight = mint ? white : 0xffc0ae
  for (const [dx, dy] of [
    [0, -3],
    [3, -1],
    [2, 2],
    [-2, 2],
    [-3, -1]
  ]) {
    b.oval(x + dx, y + dy, 2, 2, mint ? 0xa9796c : 0xb74b6c)
    b.oval(x + dx, y + dy - 1, 1, 2, petal)
    b.pixel(x + dx - 1, y + dy - 1, highlight)
  }
  b.oval(x, y - 1, 2, 2, 0xfb9644)
  b.oval(x, y - 2, 1, 1, 0xffef88)
}
function planter(b: Tile, x: number, y: number, time: number, tall: boolean, rose = false) {
  const h = tall ? 1 : 0.61
  const r = rose ? 11 : 14
  const base = rose ? 0xcf5361 : 0x437387
  const accent = rose ? 0xf7987a : 0x64beb0
  const trim = rose ? 0xffcc88 : 0xbeebba
  const top = y - (rose ? 17 : 22)
  b.oval(x, y + 1, r + 4, 4, brown)
  b.oval(x, y, r + 1, 3, ink)
  b.oval(x, y, r, 2, walnut)
  b.poly([x - r, top + 1, x + r, top + 1, x + r - 4, y, x - r + 4, y], ink)
  b.poly([x - r + 1, top + 2, x + r - 1, top + 2, x + r - 5, y - 1, x - r + 5, y - 1], base)
  b.poly([x - r + 2, top + 2, x + r - 4, top + 2, x + r - 7, y - 3, x - r + 5, y - 3], accent)
  b.line(x - r + 4, top + 5, x - r + 6, y - 7, trim)
  b.line(x - r + 5, top + 6, x - r + 5, top + 9, white)
  for (let i = -1; i <= 1; i++) {
    const px = x + i * 5,
      py = y - 8
    b.path([px - 2, py - 1, px, py + 1, px + 2, py - 1], trim)
    b.pixel(px, py - 1, light)
  }
  b.oval(x, top, r + 2, 5, ink)
  b.rect(x - r - 2, top, 2 * r + 5, 5, ink)
  b.rect(x - r - 1, top, 2 * r + 3, 4, base)
  b.rect(x - r - 1, top, 2 * r + 3, 2, trim)
  b.oval(x, top - 1, r, 3, 0x502441)
  const rng = random(rose ? 984 : 28)
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 0.22
    const reach = (31 + 27 * rng()) * h
    const dy = Math.sqrt(1 - dx * dx)
    const ux = x + dx * reach * 0.58,
      uy = top - dy * reach
    const p = round(ux + sin(time * 0.81 + i * 0.67) * (tall ? 1.26 : 0.72))
    const q = round(uy)
    const a = round(0.7 * x + 0.3 * p),
      c = round(0.46 * top + 0.54 * q)
    b.line(x, top, a, c, 0x25565d, 1)
    b.line(a, c, p, q, 0x256961)
    blade(b, a, c, p, q, 5 + rng() * 2, i % 2)
    if (i % 2 === 0) blade(b, x, top, p + (i > 4 ? -1 : 1) * 5, q + 8, 4, 1)
    if (rose && [1, 3, 5, 7].includes(i)) blossom(b, p, q, i === 5)
  }
  for (let k = -2; k <= 2; k++) blade(b, x, top - 2, x + 11 * k, top - 10 + 4 * Math.abs(k), 4.6, +!(k % 2))
}
function books(b: Tile, x: number, y: number) {
  for (let i = 0; i < 3; i++) {
    const a = x - 25 + (i === 2 ? -3 : i === 0 ? 3 : 1),
      d = y - 8 * (i + 1),
      w = [48, 51, 46][i]
    const color = [0xffa15e, 0xe3556b, 0x629d9c][i]
    b.rect(a, d, w + 1, 9, ink)
    b.rect(a + 1, d + 1, w - 1, 7, color)
    b.rect(a + 2, d + 2, w - 10, 5, white)
    b.rect(a + 3, d + 4, w - 13, 1, honey)
    b.rect(a + w - 5, d + 1, 1, 7, 0xf7db88)
    b.rect(a + w - 9, d + 1, 1, 7, brown)
    b.rect(a + 3, d + 2, 9, 1, 0xffffff)
    if (i === 1) b.poly([a + 7, d + 4, a + 6, d + 11, a + 10, d + 9, a + 13, d + 11, a + 13, d + 4], 0xed5272)
  }
}
function cup(b: Tile, x: number, y: number, t: number) {
  b.oval(x, y + 2, 23, 5, 0xa44e57)
  b.oval(x, y, 22, 5, ink)
  b.oval(x, y - 1, 21, 4, pink)
  b.oval(x, y - 2, 20, 4, white)
  b.oval(x + 1, y - 2, 16, 3, 0xc27b79)
  b.oval(x + 13, y - 14, 8, 7, ink)
  b.oval(x + 13, y - 14, 7, 6, white)
  b.oval(x + 13, y - 14, 5, 4, brown)
  b.oval(x + 13, y - 14, 4, 3, 0xd4745c)
  b.oval(x, y - 8, 12, 7, ink)
  b.rect(x - 13, y - 22, 27, 15, ink)
  b.oval(x, y - 8, 11, 6, 0xcc6781)
  b.rect(x - 12, y - 21, 25, 14, 0xcc6781)
  b.oval(x - 1, y - 10, 11, 6, 0xffb9b3)
  b.rect(x - 12, y - 21, 22, 11, 0xffb9b3)
  b.rect(x - 10, y - 18, 2, 7, white)
  b.rect(x - 9, y - 10, 1, 2, white)
  b.oval(x, y - 22, 13, 4, ink)
  b.oval(x, y - 22, 12, 3, white)
  b.oval(x, y - 22, 10, 2, walnut)
  b.oval(x, y - 22, 7, 1, 0xf9c67f)
  b.line(x - 3, y - 22, x, y - 22, white)
  b.stamp(x - 4, y - 15, ['.rr..rr.', 'rprrrrpr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'], {
    r: 0xe83860,
    p: white
  })
  b.path([x + 7, y - 22, x + 9, y - 19, x + 9, y - 14], white)
  b.rect(x + 7, y - 15, 5, 6, brown)
  b.rect(x + 8, y - 14, 3, 4, light)
  for (let j = 0; j < 3; j++) {
    const phase = (t * 0.24 + j * 0.33) % 1
    let last = { x: x - 3 + j * 3, y: y - 25 }
    for (let n = 0; n < 8; n++) {
      const xx = x - 3 + j * 3 + round(2 * sin(phase * 5.2 + n * 0.67 + j))
      const yy = y - 25 - round(n * 1.5 + phase * 13)
      if (n > 0 && phase < 0.96) {
        const a = b.get(xx, yy)
        const shade = a ? tint(a, white, 0.58 * (1 - phase)) : white
        b.line(last.x, last.y, xx, yy, shade)
      }
      last = { x: xx, y: yy }
    }
  }
}
function mat(b: Tile, x: number, y: number, w: number) {
  const h = 22
  b.rect(x, y + 1, w, h, 0x904451)
  for (let i = 0; i < h; i++) {
    const dx = Math.floor((h - i) * 0.13)
    for (let j = 0; j < w; j++) {
      const a = (Math.floor((j + dx) / 5) & 1) + (Math.floor(i / 3) & 1)
      const c = [0xffdeb1, 0xfba586, 0xdc6e6e][a]
      b.pixel(x + j - dx, y + i, Math.min(j, i, h - 1 - i, w - j - 1) < 1 ? white : c)
    }
  }
  for (let j = 0; j < w; j += 3) b.rect(x + j, y + h, 1, 2, white)
}
function cookie(b: Tile, x: number, y: number, r: number) {
  b.oval(x, y + 1, r + 1, r - 1, walnut)
  b.oval(x, y, r, r - 1, honey)
  b.oval(x - 1, y - 1, r - 2, r - 2, 0xffdb8d)
  for (const [i, j] of [
    [0, 1],
    [-3, -1],
    [2, -2],
    [4, 1],
    [-2, 2]
  ])
    if (Math.abs(i) < r - 1) b.rect(x + i, y + j, 2, 1, brown)
}
function lamp(b: Tile, x: number, y: number, m: Life) {
  b.oval(x, y + 1, 17, 3, brown)
  b.oval(x, y, 14, 3, ink)
  b.oval(x, y - 1, 12, 2, walnut)
  b.oval(x, y - 2, 10, 2, honey)
  b.rect(x - 3, y - 58, 7, 56, ink)
  b.rect(x - 2, y - 58, 5, 55, walnut)
  b.rect(x - 2, y - 58, 2, 54, light)
  b.oval(x, y - 56, 4, 4, ink)
  b.oval(x, y - 57, 3, 3, honey)
  b.line(x + 9, y - 37, x + 9, y - 20, brown)
  b.oval(x + 9, y - 20, 2, 2, 0xffc85b)
  for (let j = 0; j < 2; j++) {
    const d = j ? 0 : 2
    b.poly(
      [x - 10 - d, y - 53 - d, x + 10 + d, y - 53 - d, x + 19 + d, y - 33 + d, x - 19 - d, y - 33 + d],
      j ? 0xffa44d : ink
    )
  }
  b.poly([x - 8, y - 53, x + 4, y - 53, x + 7, y - 33, x - 15, y - 33], 0xffdc76)
  b.poly([x - 7, y - 53, x - 4, y - 53, x - 6, y - 33, x - 12, y - 33], 0xfff0a7)
  b.oval(x, y - 33, 20, 3, ink)
  b.oval(x, y - 33, 19, 2, 0xffc476)
  b.oval(x, y - 33, 17, 1, m.sun > 0.57 ? light : 0xfffcca)
  b.rect(x - 10, y - 54, 20, 2, brown)
  b.rect(x - 8, y - 53, 16, 1, light)
}

export function furniture(b: Tile, s: Seat) {
  const { width: w, height: h, desk } = s
  const y = desk - 11
  const rng = random(430)
  b.rect(0, y, w, h - y, 0xd57959)
  for (let j = 0; j < h - y; j++) {
    const p = j % 13
    if (p < 2) b.span(0, w - 1, y + j, p === 0 ? 0x994856 : 0xf4a264)
    if (p > 2)
      for (let i = 0; i < w / 28; i++) {
        const x = rng() * w,
          len = round(3 + rng() * 21)
        b.span(x, x + len, y + j, rng() > 0.43 ? 0xc56c56 : 0xe48755)
      }
    const side = round(w * 0.23 - j * 0.67)
    if (j > 23 && p > 1) b.span(side, side + w * 0.31, y + j, 0xf19c60)
  }
  const dx = s.water.x - 9,
    dw = s.water.w + 17
  b.oval(w / 2, desk + 14, Math.max(dw * 0.55, w * 0.43), 6, 0xaa5353)
  b.rect(dx, desk - 10, dw, 24, 0x753e53)
  b.rect(dx + 2, desk + 13, dw - 1, 3, 0x934457)
  b.rect(dx + 7, desk + 16, dw - 2, 2, 0xc7695a)
  b.rect(0, h - 5, w, 5, walnut)
  b.rect(0, h - 5, w, 1, light)
  b.rect(0, h - 3, w, 1, brown)
}
export function tabletop(b: Tile, s: Seat, m: Life, look: number) {
  const { width: w, height: h, water: q, cat } = s
  const wide = q.x > 48
  const px = round(clamp(q.x * 0.51, 28, 76)),
    py = s.desk + 11
  if (wide) {
    books(b, px, py)
    planter(b, px - 3, py - 24, m.time, true)
    lamp(b, w - px + 1, py - 2, m)
    if (q.x > 112) planter(b, w - 31, py + 6, m.time, false, true)
    if (q.x > 144) planter(b, px + 38, py + 7, m.time, false, true)
  } else if (q.x > 26) {
    planter(b, 18, py + 6, m.time, false, true)
  }
  const x = cupX(s)
  const cy = h - 16
  mat(b, x - 24, cy - 13, 64)
  cup(b, x, cy, m.time)
  cookie(b, x + 29, cy - 3, 6)
  cookie(b, x + 23, cy + 3, 5)
  if (q.x > 65) cookie(b, x + 41, cy + 1, 4)
  if (wide) {
    const pot = round(clamp(q.x * 0.42, 18, 37))
    planter(b, pot, cy + 5, m.time, false, true)
  }
  kitten(b, cat.x, cat.y, m, look)
}
