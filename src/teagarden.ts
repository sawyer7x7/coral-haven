import { Tile, tint, ink, snow } from './pixels.ts'
import { clamp, random, TAU } from './math.ts'
import { reflection, lightOnWater, halo, type Vista } from './panorama.ts'

const { sin, cos, round, floor } = Math
const blooms = [
  [0x753466, 0xc74780, 0xf8739f, 0xffa7b6, 0xffe1d4],
  [0x18476c, 0x177456, 0x50b857, 0x99d94f, 0xf4e585],
  [0x6a324d, 0xc13a42, 0xf55d30, 0xff9c27, 0xffdf59],
  [0x433065, 0x705daf, 0x879edc, 0xabddfa, 0xfff9e6]
]
const leaf = [0x1a675f, 0x37aa72, 0xbded63]
function trim(v: Vista) {
  const shade = v.shade
  return {
    red: tint(0xe33544, 0x84296a, shade),
    post: tint(0x91324d, 0x432464, shade),
    beam: tint(0xff8251, 0xee4577, shade),
    shine: tint(0xffce6d, 0xfe917d, shade),
    edge: tint(0x6a3852, ink, shade),
    paper: tint(0xfff3c5, 0xffb93d, v.night),
    accent: tint(0x38aba2, 0x304788, shade),
    trim: tint(v.season === 3 ? snow : 0x71e2bf, 0x7886db, shade),
    roof: tint(0x225481, 0x3e326f, shade),
    pond: tint(0x2aa9a1, 0x385582, shade),
    sand: tint(0xffbd74, 0x7066a7, shade)
  }
}
type Paint = ReturnType<typeof trim>

function branches(
  b: Tile,
  x: number,
  y: number,
  h: number,
  lean: number,
  n: number,
  pal: number[],
  shadow: number
) {
  const r = random(n)
  const u = x + round(lean * h * 0.5)
  b.line(x, y, u, y - h * 0.7, shadow, 1.2)
  b.line(x + 1, y, u + 1, y - h * 0.66, pal[0])
  for (let i = 0; i < 7; i++) {
    const d = round((r() - 0.5) * h * 1.36)
    const xx = u + d,
      yy = y - h * (1.1 - r() * 0.27) + Math.abs(d) * 0.64
    b.line(u, y - h * 0.5, xx, yy, shadow)
    const size = round(h * (0.14 + r() * 0.18))
    const f = round(yy)
    b.oval(xx, f, size + 1, size * 0.75 + 1, pal[0])
    b.oval(xx, f - 1, size, size * 0.78, pal[1])
    b.oval(xx - 1, f - 2, size * 0.92, size * 0.62, pal[2])
    for (let j = 0; j < 8; j++) {
      const off = (r() - 0.5) * size * 1.63
      const v = f - size * (r() * 0.45 + 0.64) + Math.abs(off) * 0.46
      b.oval(xx + off, v, 1 + r() * 2.5, 1.5, pal[r() > 0.2 ? 3 : 2])
      b.pixel(xx + off, v - 1, pal[4])
      b.pixel(xx + off, f + r() * size * 0.36, pal[r() > 0.6 ? 3 : 2])
    }
  }
}

function pavilion(b: Tile, v: Vista, p: Paint, x: number, y: number) {
  const levels = v.slim ? 1 : 3
  const stride = 12
  b.rect(x - 17, y - 3, 35, 4, p.edge)
  b.span(x - 16, x + 16, y - 3, p.sand)
  b.oval(x, y, 21, 1, p.edge)
  for (let j = 0; j < levels; j++) {
    const yy = y - j * stride - 4,
      w = (v.slim ? 9 : 13) - j * 2,
      h = j === levels - 1 ? 9 : 6
    b.rect(x - w, yy - 10, w * 2 + 1, 11, p.edge)
    b.rect(x - w + 1, yy - 9, w * 2 - 1, 9, p.red)
    b.rect(x - w + 3, yy - 8, w * 2 - 5, 7, p.paper)
    for (let i = -1; i <= 1; i += 2) {
      b.rect(x + (w - 2) * i, yy - 9, 2, 9, p.beam)
      b.rect(x + round(w * 0.29) * i, yy - 8, 1, 8, p.post)
      b.rect(x + (w - 5) * i, yy - 8, 1, 8, p.post)
      b.span(x - w - 3, x + w + 3, yy - 9, p.post)
    }
    b.span(x - w + 3, x + w - 3, yy - 5, p.shine)
    if (!j) {
      b.rect(x - 3, yy - 7, 7, 8, p.edge)
      b.rect(x - 2, yy - 6, 5, 6, p.red)
      b.pixel(x + 1, yy - 3, p.paper)
    }
    const base = yy - 10
    b.rect(x - w - 2, base - 1, 2 * w + 5, 3, p.edge)
    b.span(x - w - 3, x + w + 3, base + 1, p.shine)
    for (let a = -w - 5; a <= w + 5; a++) {
      const unit = Math.abs(a) / (w + 5)
      const drop = round(h * (1 - unit) ** 1.7 + Math.max(0, unit - 0.79) * 13)
      const top = base - drop
      b.rect(x + a, top - 2, 1, drop + 2, p.roof)
      if (a % 3 === 0) b.rect(x + a, top, 1, drop, p.accent)
      b.pixel(x + a, top - 2, ink)
      b.pixel(x + a, top - 1, p.trim)
      if (unit > 0.89) b.rect(x + a, base - 1, 1, 2, p.edge)
      b.pixel(x + a, base, ink)
    }
    if (j === levels - 1) {
      b.rect(x - 1, base - h - 7, 3, 7, p.edge)
      b.line(x, base - h - 9, x, base - h - 1, p.shine)
      b.span(x - 2, x + 2, base - h - 5, p.shine)
    }
    for (const dir of [1, -1]) {
      const xx = x + dir * (w + 3)
      b.rect(xx, base + 1, 1, 5, ink)
      b.oval(xx, base + 5, 2, 3, p.red)
      b.oval(xx, base + 4, 1.4, 2, p.shine)
      b.pixel(xx, base + 4, snow)
      halo(b, xx, base + 4, 7, 0xff7039, v.night * 0.63)
    }
  }
  b.rect(x - 5, y - 3, 11, 4, p.post)
  b.span(x - 5, x + 5, y - 3, p.sand)
  b.span(x - 6, x + 6, y - 1, p.sand)
}

function footbridge(b: Tile, v: Vista, p: Paint, x: number, y: number, w: number) {
  for (let i = -w; i <= w; i++) {
    const xx = x + i,
      yy = y - round(13 * (1 - (i / w) ** 2))
    b.rect(xx, yy - 1, 1, 7, p.edge)
    b.rect(xx, yy, 1, 4, p.red)
    b.pixel(xx, yy, p.beam)
    if (i % 6 === 0) {
      b.rect(xx - 1, yy - 9, 3, 10, p.post)
      b.rect(xx, yy - 9, 1, 10, p.beam)
      b.rect(xx - 1, yy - 10, 3, 2, p.shine)
    }
    b.rect(xx, yy - 8, 1, 3, p.red)
    b.pixel(xx, yy - 8, p.beam)
    b.pixel(xx, yy - 7, p.shine)
    b.pixel(xx, yy - 4, p.red)
  }
  for (const dir of [-1, 1]) {
    const xx = x + dir * (w - 8)
    b.rect(xx - 2, y - 7, 5, 15, p.edge)
    b.rect(xx - 1, y - 7, 3, 14, p.red)
    b.span(xx - 5, xx + 5, y + 8, p.pond)
    b.rect(xx - 1, y - 23, 3, 17, p.post)
    b.rect(xx - 4, y - 24, 9, 9, p.edge)
    b.rect(xx - 3, y - 23, 7, 7, p.paper)
    b.rect(xx, y - 23, 1, 7, p.red)
    b.poly([xx - 6, y - 24, xx, y - 29, xx + 6, y - 24], p.roof)
    b.span(xx - 5, xx + 5, y - 25, p.trim)
    halo(b, xx, y - 19, 12, 0xffbe50, v.night * 0.57)
  }
}

function pondLife(t: Tile, v: Vista, p: Paint) {
  const { at, width: w, edge, shade } = v
  // The two fish linger in opposite corners of the lily pond.
  for (let i = 0; i < 2; i++) {
    const angle = at * 0.36 + i * 2
    const sign = cos(angle) > 0 ? 1 : -1
    const x = round(w - edge * (v.slim ? 0.32 : 0.53) + sin(angle) * edge * (v.slim ? 0.18 : 0.27))
    const y = v.line + 32 + round(3 * sin(angle * 1.65) + 12 * i)
    const tail = x - sign * 7
    const lift = round(2 * cos(at * 4))
    const c = tint(i ? p.shine : snow, 0x757cde, shade * 0.45)
    t.oval(x, y + 2, 7, 2, p.pond)
    t.poly([tail, y, tail - sign * 3, y - 2 + lift, tail - sign * 3, y + 2 + lift, x, y], p.beam)
    t.oval(x, y, 6, 2, c)
    t.span(x - 3, x + 3, y - 2, p.paper)
    t.oval(x + 3 * sign, y - 1, 1.7, 1.75, p.red)
    t.span(x - sign * 2, x - sign, y, p.red)
    t.pixel(x + 4 * sign, y, ink)
    const ring = (at * 0.51 + i * 0.6) % 1
    t.span(x + 4, x + 4 + ring * 7, y + 5, p.trim)
  }
  const r = random(203)
  for (let j = 0; j < 54; j++) {
    const x = round(r() * w)
    if (j < 44 && x > edge && x < w - edge) continue
    const y = v.line + 17 + round(r() * (v.bottom - v.line - 22) + sin(j + at))
    if (x > w - edge && y < v.line + 49 && y > v.line + 26) continue
    const a = round(4 + r() * 6)
    const color = tint(leaf[j % 2], 0x3a3889, shade)
    t.oval(x, y + 1, a, a * 0.32, p.pond)
    t.oval(x, y, a, a * 0.32, color)
    t.span(x - a * 0.5, x + a * 0.5, y - a * 0.26, tint(leaf[2], 0x495ab5, shade))
    t.span(x - a + 1, x, y, p.pond)
    if (j % 3 === 2) {
      for (let i = 0; i < 5; i++) {
        const q = (i * TAU) / 5
        t.oval(x + sin(q) * 2, y - 3 + cos(q), 1.6, 1.7, tint(i % 2 ? snow : 0xff9fc6, 0x9856ba, shade * 0.64))
      }
      t.rect(x - 1, y - 4, 3, 2, p.shine)
    }
  }
}
export function gardenView(b: Tile, v: Vista) {
  const { width: w, edge, line, at, shade, season: k, slim } = v
  const p = trim(v)
  const r = random(3802)
  const pal = blooms[k].map((c, i) => tint(c, 0x2d2c70, shade * (1 - 0.065 * i)))
  const top = slim ? Math.min(8, line * 0.22) : 17
  for (let x = 0; x < w; x++) {
    const ridge =
      top * (0.22 + 0.13 * sin(x * 0.13) + 0.51 * Math.abs(sin(x * 0.032 + 2.4)) + 0.187 * cos(x * 0.24))
    const y = round(line - ridge - top * 0.13)
    b.rect(x, y, 1, line - y, tint(0x78a3ac, 0x523876, shade))
    b.rect(x, y + round(ridge * 0.39), 1, round(ridge * 0.61 + 1), tint(0x479989, 0x483773, shade))
  }
  for (let i = 0; i < w / 13; i++) {
    const x = round(i * 13 + r() * 7),
      h = 4 + floor(r() * (slim ? 4 : 8))
    branches(b, x, line - 2, h, 0.26, 299 + i, pal, p.edge)
  }
  b.rect(0, line - 2, w, 3, tint(0x396778, 0x33285c, shade))
  const x = slim ? round(w * 0.32) : round(clamp(edge * 0.58, 25, 139))
  if (slim) {
    pavilion(b, v, p, x, line)
    footbridge(b, v, p, w - x, line + 9, 24)
    pondLife(b, v, p)
    return
  }
  const bridge = w - round(clamp(edge * 0.57, 29, 120)),
    bank = round(clamp(edge * 0.38, 18, 56))
  branches(b, bridge - 12, line, 29 + round(sin(at * 0.63)), 0.68, 160, pal, p.edge)
  branches(b, bridge + 22, line, 36, -0.48, 548, pal, p.edge)
  for (const h of [-1, 1]) branches(b, x + h * 23, line, 32 + 7 * h, h * -0.31, 601 + h, pal, p.edge)
  b.oval(x, line, bank, 8, p.pond)
  b.oval(x, line - 2, bank, 7, p.sand)
  b.oval(x, line - 4, bank, 6, tint(leaf[1], 0x224586, shade))
  pavilion(b, v, p, x, line + 2)
  footbridge(b, v, p, bridge, line - 1, round(clamp(edge * 0.43, 29, 58)))
  reflection(b, v, 0x34e2c7)
  b.span(x - bank, x + bank, line + 6, p.pond)
  for (let j = 1; j < 5; j++) {
    b.span(x - 8 - j, x + 8 + j, line + 2 * j, p.edge)
    b.span(x - 8 - j, x + 8 + j, line + 2 * j - 1, p.sand)
  }
  for (const d of [-1, 1]) {
    lightOnWater(b, v, bridge + round(edge * 0.31) * d, line + 5, p.shine)
    lightOnWater(b, v, x + 17 * d, line + 6, p.shine)
  }
  pondLife(b, v, p)
}
