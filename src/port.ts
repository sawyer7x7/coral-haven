// Pinwheel port. Clockwise canvas sails, a whale balloon and tiny skiffs
// share the horizon behind a fishing village built into the cliffs.
import { Tile, tint } from './pixels.ts'
import { random, TAU } from './math.ts'

const { floor, round, cos, sin } = Math
const white = 0xfffee3,
  cream = 0xffe8b3,
  sun = 0xffde80,
  lamp = 0xffefb0
const wash = 0x95d7cb,
  sea = 0x4297a9,
  shadow = 0x35587f,
  red = 0xec6652,
  hull = 0xa44353
const turf = 0x7fcb5f,
  rock = 0x5c8888,
  leaf = 0x399573,
  stone = 0x83af91
const pennants = [red, 0xffc543, 0x4088be, 0xff8988]
const mills = [
  [136, 91, 31, 1],
  [187, 117, 19, 0.75],
  [394, 104, 23, 1.2]
]
function house(t: Tile, x: number, y: number, w: number, h: number, id: number) {
  const [top, edge] = [
    [red, hull],
    [0x0fb0b5, 0x346e96],
    [0xf49e45, 0xbe5f49],
    [0x6190cd, 0x475e9e]
  ][id]
  t.rect(x, y - h, w, h, white)
  t.rect(x + w * 0.63, y - h, w * 0.37, h, cream)
  t.rect(x + 1, y - h + 1, w - 2, 1, 0xedba92)
  t.poly([x - 2, y - h, x + w * 0.21, y - h - w * 0.31, x + w * 0.79, y - h - w * 0.31, x + w + 2, y - h], edge)
  t.poly(
    [x - 1, y - h - 1, x + w * 0.22, y - h - w * 0.31, x + w * 0.71, y - h - w * 0.31, x + w * 0.83, y - h - 1],
    top
  )
  for (let i = 0; i < 2; i++) {
    t.rect(x + 2 + i * 5, y - h + 3, 3, 4, shadow)
    t.rect(x + 3 + i * 5, y - h + 4, 2, 3, i ? wash : lamp)
  }
  t.rect(x + w - 5, y - h + 3, 3, 4, edge)
  if (h > 12) {
    t.rect(x + 4, y - 7, 5, 7, shadow)
    t.oval(x + 6, y - 7, 2, 2, shadow)
    t.rect(x + 5, y - 6, 3, 6, top)
    t.rect(x + w - 6, y - 6, 3, 4, shadow)
    t.oval(x + w - 8, y - 8, 1, 1, edge)
  }
}
function lighthouse(t: Tile, x: number, y: number) {
  const top = y - 49
  for (let h = 0; h < 50; h++) {
    const r = round(6 + 0.113 * h)
    const stripe = floor(h / 10) % 2
    t.span(x - r, x + r, top + h, stripe ? red : white)
    t.span(x + r * 0.33, x + r, top + h, stripe ? 0xc84951 : cream)
    t.span(x + r * 0.79, x + r, top + h, stripe ? hull : 0xd99983)
  }
  for (let j = 0; j < 3; j++) t.rect(x - 3, top + 7 + j * 12, 3, 5, shadow)
  t.rect(x - 4, y - 9, 6, 9, shadow)
  t.oval(x - 1, y - 9, 3, 2, shadow)
  t.rect(x - 8, top - 14, 17, 13, shadow)
  for (let n = 0; n < 3; n++) t.rect(x - 6 + n * 5, top - 12, 4, 10, n === 2 ? sun : lamp)
  t.rect(x - 12, top - 6, 25, 1, shadow)
  for (let n = 0; n < 7; n++) t.rect(x - 12 + n * 4, top - 6, 1, 5, shadow)
  t.rect(x - 13, top - 2, 27, 3, shadow)
  t.rect(x - 12, top - 1, 25, 1, sea)
  t.rect(x - 9, top + 1, 19, 1, hull)
  t.poly(
    [x - 10, top - 14, x - 8, top - 18, x - 4, top - 21, x, top - 23, x + 6, top - 20, x + 10, top - 14],
    hull
  )
  t.oval(x - 1, top - 17, 7, 4, red)
  t.rect(x - 11, top - 15, 23, 2, shadow)
  t.rect(x - 5, top - 19, 4, 1, 0xffb872)
  t.rect(x, top - 32, 1, 11, shadow)
  t.poly([x + 1, top - 32, x + 13, top - 29, x + 1, top - 26], red)
}
function windmill(t: Tile, x: number, y: number, r: number) {
  const v = round(y + r * 1.4)
  t.poly([x - r * 0.56, v, x - r * 0.3, y, x + r * 0.3, y, x + r * 0.56, v], cream)
  t.poly([x - r * 0.56, v, x - r * 0.3, y, x + 1, y, x + 4, v], white)
  t.poly([x - r * 0.4, y, x, y - r * 0.52, x + r * 0.4, y], hull)
  t.poly([x - r * 0.36, y - 1, x, y - r * 0.5, x + r * 0.16, y - 1], red)
  t.rect(x - floor(r * 0.38), y, round(0.76 * r) + 1, 2, shadow)
  t.rect(x - 4, v - 10, 8, 10, sea)
  t.oval(x, v - 10, 4, 3, sea)
  t.rect(x - 2, v - 10, 4, 10, 0x4bc3c5)
  if (r > 21) t.rect(x - 3, y + 9, 5, 7, shadow)
  t.rect(x - r * 0.58, v - 2, r * 1.15, 2, rock)
}
function sail(t: Tile, x: number, y: number, r: number, angle: number) {
  for (let m = 0; m < 4; m++) {
    const a = angle + (m * TAU) / 4
    const p = (u: number, v: number) => [
      round(x + r * (cos(a) * u - sin(a) * v)),
      round(y + r * (sin(a) * u + cos(a) * v))
    ]
    t.poly([...p(0.28, 0), ...p(0.94, -0.02), ...p(0.95, 0.23), ...p(0.23, 0.12)], 0xc07a63)
    t.poly([...p(0.29, 0.02), ...p(0.92, 0.01), ...p(0.91, 0.2), ...p(0.25, 0.105)], white)
    t.poly([...p(0.71, 0.01), ...p(0.8, 0), ...p(0.8, 0.19), ...p(0.71, 0.18)], 0xff8b56)
    const [u, v] = p(1, 0)
    t.line(x, y, u, v, 0xae6359)
  }
  t.oval(x, y, 3, 3, shadow)
  t.oval(x, y, 2, 2, red)
  t.pixel(x - 1, y - 1, sun)
}
function rope(t: Tile, x: number, y: number, a: number, b: number) {
  for (let i = x; i <= a; i++) {
    const f = (i - x) / (a - x),
      v = round(y * (1 - f) + b * f + 9 * sin(f * Math.PI))
    t.pixel(i, v, shadow)
    if ((i - x) % 9 === 4) t.poly([i - 3, v, i + 3, v + 1, i + 1, v + 6], pennants[floor((i - x) / 9) % 4])
  }
}
export function port(t: Tile) {
  const rng = random(4045)
  // Cream clouds and a pale peninsula under the surface.
  for (const [x, y, w] of [
    [205, 69, 46],
    [84, 77, 32],
    [389, 83, 81],
    [288, 104, 31],
    [24, 51, 55],
    [468, 48, 48]
  ]) {
    for (let j = 0; j < 7; j++) {
      const u = x - w * 0.74 + j * w * 0.23,
        r = w * (0.1 + 0.12 * rng())
      t.oval(u, y - r * 0.24, r, r * 0.65, 0xd7f8cb)
      t.oval(u, y - r * 0.45, r * 0.93, r * 0.56, 0xf7ffda)
    }
    t.rect(x - w, y, 2 * w, 2, 0xfbffcf)
    t.rect(x - w * 0.32, y + 4, w * 0.57, 1, white)
  }
  for (let x = 0; x < 480; x++) {
    const y = round(111 - 8 * sin(x * 0.048) - 3 * sin(x * 0.089) - 4 * cos(x * 0.12) + rng() * 1.3)
    t.rect(x, y, 1, 133 - y, 0x72d8c1)
    t.rect(x, y + 9, 1, 133 - y - 9, 0x56c6b4)
    t.rect(x, 129, 1, 7, 0x92efd7)
    t.rect(x, 135, 1, 8, 0x52d9cb)
    if (rng() > 0.91) t.rect(x, 144, 4 + rng() * 16, 1, 0xfff6b5)
  }
  for (let i = 0; i < 245; i++) {
    const x = round(rng() * 479),
      y = round(131 + rng() * 60)
    t.rect(x, y, 2 + 13 * rng(), 1, tint(t.get(x, y), i % 5 ? 0xadfff4 : 0xfffddd, 0.22 + 0.43 * rng()))
  }
  for (const side of [0, 1]) {
    const at = (x: number) => (side ? 479 - x : x)
    const end = side ? 164 : 207
    for (let u = -7; u < end; u += 8) {
      const x = at(u),
        y = round(97 + u * 0.29 + 6 * sin(u * 0.047)),
        h = round(183 + 8 * sin(u * 0.051) - y)
      t.oval(x, y + 2, 16, 6, leaf)
      t.rect(x - 5, y, 12, h, rock)
      t.rect(x - 5, y + 6, 8, h - 9, stone)
      t.rect(x - 4, y + 9, 2, 6 + rng() * 15, 0xb7c99a)
      for (let i = 0; i < 6; i++) {
        const v = y + 9 + floor(rng() * (h - 10))
        t.rect(x - 3 + floor(rng() * 5), v, 1 + rng() * 4, 1, rng() > 0.48 ? rock : 0xa4c796)
      }
      for (let j = 0; j < 4; j++)
        t.oval(x + rng() * 8 - 4, y + rng() * 6 - 4, 4 + rng() * 6, 5, j % 2 ? turf : leaf)
      t.oval(x - 2, y - 5, 7, 3, 0xc3e879)
      t.oval(x, y + h - 2, 9, 4, sea)
      t.oval(x - 3, y + h - 3, 5, 3, rock)
      t.rect(x - 8, y + h + 2, 16, 1, 0x7eebd5)
    }
    const a = at(side ? 125 : 99)
    t.oval(a, 165, 16, 23, rock)
    t.oval(a, 165, 12, 20, shadow)
    t.rect(a - 12, 165, 25, 13, shadow)
    t.rect(a - 14, 177, 29, 2, sea)
    t.rect(a - 11, 180, 23, 1, 0x88e2ca)
    for (let j = 0; j < 14; j++) {
      const u = 50 + rng() * (end - 51),
        x = at(u),
        y = round(97 + u * 0.29 + 6 * sin(u * 0.047))
      for (let b = 0; b < 4; b++) {
        const s = x + b * 3,
          h = 5 + rng() * 18
        t.rect(s, y - 1, 2, h, leaf)
        for (let g = 0; g < h; g += 4) t.oval(s, y + g, 2, 2, g < 6 ? turf : leaf)
        if (b === 1) t.oval(s, y + h * 0.42, 1, 1, 0xffd884)
      }
    }
    for (const [x, y, w, h] of [
      [36, 103, 20, 21],
      [57, 111, 17, 13],
      [78, 111, 21, 23],
      [101, 119, 24, 17],
      [90, 127, 17, 14],
      [140, 135, 16, 15],
      [117, 133, 16, 16],
      [160, 140, 17, 16]
    ]) {
      if (x >= end - 13 || (side && x > 122)) continue
      const px = at(x) - (side ? w : 0)
      t.rect(px, y, w, 9, leaf)
      t.rect(px - 1, y, w + 2, 2, 0xb5db64)
      for (let j = 0; j < 4; j++) t.oval(px + (w * j) / 4 + 1, y + 6, 4, 4, turf)
      house(t, at(x) - (side ? w : 0), y, w, h, floor(rng() * 4))
    }
  }
  lighthouse(t, 322, 141)
  for (const [x, y, r] of mills) windmill(t, x, y, r)
  for (const [x, y] of [
    [94, 122],
    [217, 168],
    [331, 144],
    [294, 174],
    [401, 134]
  ])
    t.rect(x - 1, y - 26, 2, 36, shadow)
  rope(t, 94, 96, 217, 142)
  rope(t, 294, 148, 331, 118)
  rope(t, 331, 118, 401, 108)
  for (const [x, y, w] of [
    [155, 174, 74],
    [284, 179, 66]
  ]) {
    for (let i = 0; i < w; i += 12) t.rect(x + i, y - 4, 4, 16, shadow)
    t.rect(x, y, w, 4, 0x9a6d64)
    t.rect(x, y, w, 2, 0xfbb172)
    t.rect(x - 3, y + 12, w + 3, 1, 0x80ddc8)
  }
}

function balloon() {
  const t = new Tile(62, 50)
  t.line(16, 21, 20, 38, hull)
  t.line(36, 21, 31, 38, hull)
  t.rect(19, 37, 13, 8, hull)
  t.rect(20, 38, 11, 6, 0xe69251)
  t.rect(19, 38, 13, 2, 0xffcf61)
  for (let i = 0; i < 3; i++) t.rect(21 + i * 4, 40, 1, 4, 0xb96950)
  t.stamp(21, 32, ['..b....bb', '..bbbbbb.', '.bwwwwwwb', 'bpwbwwbwp', '.pwwwrwwp'], {
    p: 0xff998c,
    b: shadow,
    w: white,
    r: red
  })
  const mid = 0x458ada,
    high = 0x73d3f6,
    navy = 0x4355a6
  t.poly([40, 16, 51, 12, 55, 6, 59, 5, 58, 11, 54, 15, 59, 17, 59, 20, 52, 20, 46, 19, 40, 24], navy)
  t.path([45, 16, 52, 13, 57, 8], high, 1)
  t.path([47, 16, 53, 17, 58, 18], mid, 1)
  t.oval(24, 16, 21, 14, navy)
  t.oval(24, 15, 20, 13, mid)
  t.oval(21, 13, 17, 10, high)
  t.oval(16, 23, 9, 4, white)
  t.oval(25, 24, 13, 4, white)
  t.oval(23, 27, 9, 2, cream)
  t.oval(18, 7, 7, 2, 0xbdf9f8)
  t.oval(13, 14, 2, 3, shadow)
  t.pixel(12, 13, white)
  t.rect(14, 18, 4, 2, 0xffab9a)
  t.path([5, 19, 7, 21, 10, 20], navy)
  t.oval(31, 22, 6, 3, navy)
  t.oval(30, 21, 5, 3, mid)
  t.line(26, 21, 30, 19, high)
  return t
}
const whale = balloon()
function boat(t: Tile, x: number, y: number, f: number) {
  t.rect(x, y - 18, 1, 18, shadow)
  t.poly([x - 1, y - 16, x - 11, y - 2, x - 1, y - 2], white)
  t.poly([x + 2, y - 12, x + 9, y - 2, x + 2, y - 2], cream)
  t.poly([x - 12, y, x + 12, y, x + 8, y + 4, x - 8, y + 4], hull)
  t.rect(x - 10, y, 20, 1, red)
  t.rect(x - 9, y + 5, 17, 1, 0x8df3df)
  t.rect(x - 8 + f * 2, y + 6, 9, 1, wash)
  t.rect(x + 3 - f, y + 8, 7, 1, 0x65d2cd)
  t.poly([x, y - 18, x + 7, y - 16, x, y - 14], red)
}
export function portFrame(t: Tile, time: number) {
  for (const [x, y, r, s] of mills) sail(t, x, y, r, 0.53 + time * 0.37 * s)
  const x = round(238 + sin(0.081 * time + 0.37) * 56),
    y = round(45 + sin(0.32 * time) * 6)
  t.paste(whale, x - 25, y - 14)
  boat(t, round(252 + 36 * sin(0.106 * time)), round(155 + sin(time * 1.7)), round(2 * sin(time)))
  for (let i = 0; i < 5; i++) {
    const a = round(((65 + time * 4.5 + i * 17) % 531) - 22)
    const b = round(60 + sin(i * 0.88) * 12 + 2 * sin(time * 0.64 + i * 0.63))
    const flap = round(3 * sin(time * 2.7 + i * 1.26))
    t.path([a - 5, b - flap, a - 2, b - 1, a, b + 1, a + 2, b - 1, a + 5, b - flap], sea)
    t.rect(a - 2, b, 5, 1, white)
  }
}
