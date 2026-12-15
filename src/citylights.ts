import { Tile, tint, ink, snow } from './pixels.ts'
import { clamp, random, TAU } from './math.ts'
import { lightOnWater, reflection, halo, type Vista } from './panorama.ts'

const { round, sin, cos, floor } = Math
const bulb = 0xffdd7a,
  pearl = 0xfff7c4,
  magenta = 0xff418c,
  aqua = 0x64fffc
const signColors = [0xff6787, 0xffb44e, 0xfff585, 0x36e6d5, 0x5ac4ff, 0xa184ff]
function skyline(b: Tile, v: Vista) {
  const { width: w, line, shade, slim, night, at } = v
  const r = random(973)
  const back = tint(0xdb9ec1, 0x51316c, shade)
  const roof = tint(0x936a98, 0x2c1a56, shade)
  const horizon = tint(0x998ac4, 0x3a3178, shade)
  const distant = tint(0x99b0e4, 0x583b94, shade)
  const sun = tint(0xffb59e, 0x6f4a95, shade)
  const facade = tint(0x587bb2, 0x222456, shade)
  const shadow = tint(0x465aa3, 0x100f39, shade)
  const vivid = clamp(night * 0.84 + shade * 0.62)
  for (let i = 0; i < 3; i++) {
    let x = -i * 7 - 6
    while (x < w) {
      const h = round(line * ((2 - i) * 0.136 + 0.13) + r() * line * 0.29)
      const y = line - h,
        brick = floor(r() * 14) + 9
      const bright = [sun, back, roof][i]
      const dim = [distant, horizon, facade][i]
      const c = r() > 0.75 ? tint(dim, bright, 0.68) : dim
      const alt = i === 2 ? shadow : tint(dim, shadow, 0.29)
      const x1 = x + brick
      const split = x + floor(brick * 0.71)
      b.rect(x, y, brick, h, c)
      b.rect(split, y, x1 - split, h, alt)
      b.span(x, x1 - 1, y, bright)
      b.rect(x + 1, y + 2, 2, h - 2, tint(c, bright, 0.6))
      if (r() > 0.62) {
        b.rect(x + 2, y - 3, brick - 6, 4, alt)
        b.span(x + 2, x1 - 4, y - 3, bright)
        if (r() > 0.31) {
          b.rect(split, y - 11, 1, 8, alt)
          b.pixel(split, y - 11, sin(x + at * 0.68) > 0.3 ? pearl : magenta)
        }
      }
      const color = signColors[round(r() * 5)]
      const length = i === 1 ? 3 : 2
      const step = i === 0 ? 3 : 4
      for (let xx = x + 2; xx < x1 - 2; xx += step) {
        const light = r() > 0.63 ? color : bulb
        for (let yy = y + 4; yy < line - 1; yy += step) {
          const c = r() > 0.62 ? light : alt
          const glass = tint(0xffe4ca, 0x64cadc, r())
          const color0 = tint(glass, c, vivid)
          b.span(xx, xx + length - 1, yy, color0)
          if (i === 2) b.span(xx, xx + length - 1, yy + 1, tint(color0, alt, 0.38))
        }
      }
      if (i === 2 && r() > 0.51 && vivid > 0.4) {
        b.rect(x + 1, y + 1, 1, h - 1, color)
        b.span(x + 1, x1 - 1, y + 1, color)
      }
      x = x1 + round(r() * 7) - 4
    }
  }
  const road = slim ? line - 3 : line - 5
  b.rect(0, road, w, line - road + 1, shadow)
  for (let i = 0; i < w; i += 4) {
    b.pixel(i, road, bulb)
    b.span(i, i + 1, line - 1, signColors[floor(r() * 6)])
  }
  for (let i = 0; i < w / 35; i++) {
    const dir = i % 2 === 0 ? 1 : -1
    const x = round((((w + 6) * r() + (r() * 3 + 10) * at * dir) % w) + w) % w
    b.span(x, x + 3, road + 2, i % 2 === 0 ? magenta : pearl)
  }
}

function wheel(b: Tile, v: Vista, x: number, y: number, r: number) {
  const night = v.night,
    at = v.at
  const c = tint(0x064a90, 0x200b52, night)
  const d = tint(0x814daa, 0x7536b8, night)
  const a = at * 0.097
  const ring = tint(0xf85c8e, 0xff81e9, night)
  for (const k of [0, 0.68, 0.98, 1]) {
    if (!k) continue
    for (let i = 0; i < r * 9; i++) {
      const q = (i * TAU) / (r * 9)
      const px = round(x + r * k * cos(q)),
        py = round(y + r * k * sin(q))
      b.pixel(px, py, k === 1 ? c : k === 0.98 ? ring : d)
    }
  }
  const count = v.slim ? 9 : 12
  for (let i = 0; i < count; i++) {
    const angle = (i * TAU) / count + a
    const sinA = sin(angle),
      cosA = cos(angle)
    const px = round(x + cosA * r),
      py = round(y + sinA * r)
    const u = round(x + cos(angle + TAU / count) * r * 0.68)
    const z = round(y + sin(angle + TAU / count) * r * 0.68)
    const color = signColors[i % 6]
    b.line(x, y, px, py, i % 2 === 0 ? pearl : d)
    b.line(px, py, u, z, v.night > 0.51 ? color : c)
    if (r > 17) {
      b.rect(px - 3, py, 7, 6, ink)
      b.rect(px - 2, py + 1, 5, 4, color)
      b.rect(px - 1, py + 1, 3, 2, pearl)
      b.span(px - 1, px + 1, py + 5, color)
    } else b.oval(px, py, 2, 2, color)
    b.pixel(px, py, pearl)
    halo(b, px, py + 1, 5, color, 0.35 * night)
  }
  for (const dir of [-1, 1]) {
    const foot = x + dir * r * 0.47
    b.line(x, y, foot, v.line, c, 1)
    b.line(x, y, foot, v.line, ring)
  }
  b.oval(x, y, 4.5, 4.5, c)
  b.oval(x, y, 3, 3, magenta)
  b.oval(x, y, 2, 2, pearl)
  halo(b, x, y, 9, bulb, night * 0.63)
}

function tower(b: Tile, v: Vista, x: number, y: number, h: number) {
  const c = tint(0x54286c, 0x2d145b, v.shade)
  const steel = tint(0x814590, 0x7e3096, v.shade)
  const k = clamp(v.night + 0.39)
  const pole = y - h
  b.rect(x - 1, pole - 17, 3, 24, c)
  b.rect(x, pole - 16, 1, 16, 0xa5e3ff)
  b.oval(x, pole - 15, 1.5, 1.5, magenta)
  b.pixel(x, pole - 16, snow)
  b.poly([x - 9, y, x - 5, pole, x + 5, pole, x + 9, y], c)
  for (let j = 1; j <= h; j += 5) {
    b.span(x - 3, x + 3, pole + j, steel)
    b.span(x - 2, x + 2, pole + j, 0x7ce6ff)
  }
  for (const d of [-1, 1]) {
    b.line(x + 7 * d, y, x + 4 * d, pole, magenta)
    b.line(x + 9 * d, y, x + 5 * d, pole, steel)
  }
  b.oval(x, pole, 15, 6, c)
  b.oval(x, pole - 2, 13, 4, 0xf36b7c)
  b.span(x - 13, x + 13, pole - 1, bulb)
  b.rect(x - 11, pole, 23, 4, c)
  for (let i = -10; i <= 10; i += 4) b.rect(x + i, pole, 2, 3, sin(i + v.at) > 0 ? aqua : 0xe693ff)
  b.span(x - 10, x + 10, pole + 4, magenta)
  halo(b, x, pole, 21, 0xff4799, 0.28 * k)
  // A little swimming fish in the neon sign.
  if (h < 34) return
  const sy = y - 18
  b.rect(x - 13, sy - 9, 27, 19, c)
  b.rect(x - 12, sy - 8, 25, 17, 0xfe64bd)
  b.rect(x - 11, sy - 7, 23, 15, 0x25215f)
  const gy = sy + round(sin(v.at * 2))
  const half = sin(v.at * 5) >= 0
  b.oval(x + 2, gy, 7, 4, aqua)
  b.oval(x + 2, gy, 6, 3, c)
  b.poly([x - 9, gy - 3, x - 4, gy, x - 9, gy + 3], half ? bulb : magenta)
  b.line(x, gy - 3, x, gy + 3, magenta)
  b.pixel(x + 5, gy - 1, snow)
  b.pixel(x + 8, gy + 2, bulb)
  halo(b, x, sy, 15, aqua, 0.16 * k)
}

function skyship(t: Tile, v: Vista) {
  const x = round(((v.at * 4 + v.width * 0.49) % (v.width + 72)) - 36)
  const y = round(v.line * 0.27 + sin(v.at * 0.63) * 2)
  const night = v.shade,
    edge = tint(0x7e3364, ink, night)
  const pink = tint(0xf16689, 0x823fa2, night)
  const cream = tint(0xfff4c8, 0xad98d7, night)
  t.poly([x - 12, y - 3, x - 23, y - 8, x - 23, y + 7, x - 12, y + 3], edge)
  t.poly([x - 13, y - 3, x - 22, y - 6, x - 22, y + 5, x - 13, y + 2], pink)
  t.rect(x - 6, y + 6, 13, 6, edge)
  t.rect(x - 5, y + 7, 11, 4, pink)
  for (let j = -4; j < 6; j += 4) t.rect(x + j, y + 7, 2, 3, pearl)
  t.oval(x, y, 19, 8, edge)
  t.oval(x, y, 18, 7, pink)
  t.oval(x, y - 2, 17, 5, cream)
  t.oval(x - 4, y - 5, 9, 1, pearl)
  for (let j = -14; j <= -4; j += 4) {
    t.oval(x + j, y, 1, 1, magenta)
  }
  for (const j of [4, 11]) {
    t.pixel(x + j, y - 1, ink)
    t.span(x + j - 1, x + j + 1, y + 1, magenta)
  }
  t.pixel(x + 7, y, ink)
  t.span(x + 6, x + 8, y + 1, edge)
  t.pixel(x + 8, y + 2, ink)
  t.oval(x - 20, y, 1, 2, bulb)
}

function taxi(t: Tile, v: Vista, y: number) {
  const u = (v.at * 7 + v.width * 0.84) % (2 * v.width + 128)
  const dir = u > v.width + 64 ? -1 : 1
  const x = round(dir === 1 ? u - 32 : 2 * v.width + 96 - u)
  const x1 = x + dir * 15
  const edge = tint(0x454184, 0x2a195d, v.shade)
  t.line(x - 18 * dir, y - 1, x - 27 * dir, y + 1, 0x9ddfe8)
  t.line(x - 16 * dir, y + 2, x - 24 * dir, y + 3, 0x9ddfe8)
  t.poly([x - 17, y - 6, x + 17, y - 6, x + 11, y, x - 11, y], edge)
  t.span(x - 13, x + 13, y - 3, magenta)
  t.rect(x - 13, y - 12, 27, 7, edge)
  t.rect(x - 12, y - 14, 25, 3, 0xd74362)
  t.span(x - 13, x + 13, y - 14, bulb)
  for (let i = 0; i < 6; i++) t.rect(x - 11 + i * 4, y - 11, 3, 4, v.night > 0.33 ? bulb : snow)
  t.rect(x - 2, y - 17, 4, 3, edge)
  t.oval(x1, y - 6, 1, 1, pearl)
  t.span(x - 13, x + 12, y, v.night > 0.5 ? aqua : pearl)
  lightOnWater(t, v, x1, y + 1, pearl)
}
export function cityView(b: Tile, v: Vista) {
  const { width: w, line, slim, edge, at } = v
  skyline(b, v)
  const xr = round(clamp(edge * 0.54, 26, 142))
  const dx = slim ? round(w * 0.295) : xr
  const r = slim ? round(clamp(line * 0.28, 8, 19)) : round(clamp(edge * 0.294, 16, 34))
  wheel(b, v, dx, line - r - 6, r)
  tower(b, v, w - dx, line, round(line * (slim ? 0.51 : 0.61)))
  if (!slim) skyship(b, v)
  const road = slim ? 2 : 4
  for (let i = 0; i < road; i++) {
    const height = i * 3 + 3
    b.rect(0, line + height, w, 2, i % 2 ? 0x27215c : 0x733f84)
  }
  b.span(0, w, line + 1, bulb)
  reflection(b, v, 0x9441b5)
  for (const x of [dx, w - dx]) {
    for (let j = -2; j <= 2; j++) lightOnWater(b, v, x + j * 7, line + 2, signColors[j + 2])
  }
  if (!slim) taxi(b, v, line + 33 + round(sin(at * 1.74)))
}
