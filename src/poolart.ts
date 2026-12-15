import { Tile, tint } from './pixels.ts'
import { neighbor } from './neighbors.ts'
import { firstToy, toyTiles } from './toyart.ts'
const { sin, cos, round } = Math
const ink = 0x202c35,
  pearl = 0xffefcd
export const firstPool = firstToy + toyTiles.length
function small(id: number, f: number) {
  const n = neighbor(id, f)
  const t = new Tile(32, 32)
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 31; x++) {
      const u = x * 2 + 1,
        v = y * 2
      const c = n.get(u, v) || n.get(u + 1, v + 1) || n.get(u, v + 1) || n.get(u + 1, v)
      if (c) t.pixel(x, y + 4, c)
    }
  return t
}
function star(f: number) {
  const t = new Tile(32, 32)
  t.oval(16, 25, 13, 2, 0x283139)
  const core = 0xc36c42,
    sh = 0x863f37,
    hi = 0xf4b066
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 - 1.74
    for (let j = 11; j >= 0; j--) {
      const x = 16 + cos(a) * j,
        y = 17 + sin(a) * j * 0.79 - (f * 1.6 * sin(i) * j) / 11,
        w = 4 - j * 0.259
      t.oval(x, y + 2, w + 0.3, w, sh)
      t.oval(x, y, w, w, core)
      t.pixel(x - 1, y - 1, hi)
      if (!(j % 3)) t.pixel(x, y, pearl)
    }
  }
  t.oval(16, 17, 5, 3, core)
  t.oval(15, 16, 3, 2, hi)
  t.pixel(15, 17, sh)
  return t.outline(0x493236)
}
function clam(f: number) {
  const t = new Tile(32, 32),
    y = f === 0 ? 11 : f === 1 ? 8 : 17
  for (let i = -6; i <= 6; i++) {
    const x = 16 + 13 * sin(i * 0.221),
      h = y + 6 * (1 - cos(i * 0.23))
    t.line(16, 21, x, h, i % 2 === 0 ? 0xb68576 : 0x795257, 1.1)
    t.oval(x, h, 1.1, 1, pearl)
  }
  t.oval(16, 22, 12, 6, 0x6b4449)
  t.oval(16, 22, 11, 5, 0xb47364)
  t.oval(16, 20, 12, 4, 0x442e3b)
  t.path([4, 20, 8, 23, 15, 25, 23, 24, 28, 21], 0xfac890)
  if (f < 2) {
    t.oval(16, 17 - f, 5, 5, 0xd1b2aa)
    t.oval(15, 16 - f, 4, 4, 0xf3d9b7)
    t.oval(14, 15 - f, 2, 2, 0xffffde)
  } else t.oval(16, 18, 12, 3, 0xcf9370)
  for (let j = 0; j < 5; j++) t.pixel(11 + 2 * j, 26, 0xe19170)
  return t.outline(ink)
}
function guest(id: number, f: number) {
  if (id === 0) return small(7, f * 2)
  if (id === 3) return small(3, f * 2)
  const t = new Tile(32, 32)
  const s = round(2 * sin(f * 1.57))
  const eye = (x: number, y: number) => {
    t.oval(x, y, 2.4, 2.3, 0xe5af60)
    t.oval(x, y, 1.8, 1.8, ink)
    t.pixel(x - 1, y - 1, pearl)
  }
  if (id === 1) {
    t.poly([19, 16, 28, 12 + s, 30, 17 + s, 28, 21 + s], 0xbe7e37)
    for (let j = 0; j < 17; j++) {
      const a = j * 0.37
      t.line(13, 15, 13 + 11.5 * cos(a), 15 + 9 * sin(a), 0xd2af84)
    }
    t.oval(13, 15, 10, 8, 0xc99653)
    t.oval(12, 17, 9, 6, pearl)
    t.oval(13, 13, 10, 6, 0xb6884e)
    for (let j = 0; j < 14; j++)
      t.oval(10 + sin(j * 3.82) * 6 + j * 0.39, 11 + cos(j * 1.456) * 2, 1, 1, 0x72412b)
    eye(8, 14)
    t.oval(17, 17 + s * 0.6, 3.5, 2, 0xe4b555)
  } else if (id === 2) {
    for (let j = -3; j <= 3; j++) {
      t.path([16 + j, 17, 16 + j * 3, 25 + s, 15 + j * 4, 24 + s], 0xc16e74, 1)
      t.line(16 + j * 3, 26 + s, 15 + j * 4, 25 + s, pearl)
    }
    t.oval(16, 14, 9, 10, 0xa85a6d)
    t.oval(16, 12, 8, 8, 0xe89b80)
    t.oval(15, 8, 5, 3, 0xf0b484)
    for (const side of [-1, 1]) {
      const x = 16 + side * 10
      t.oval(x, 10 + s, 4, 4, 0xb5686e)
      t.oval(x, 9 + s, 4, 3, 0xde8e6e)
      eye(16 + side * 5, 17)
    }
  } else if (id === 4) {
    t.poly(
      [
        2,
        13,
        8,
        11,
        14,
        11,
        18,
        7,
        18,
        12,
        25,
        15,
        30,
        10 + s,
        28,
        17,
        30,
        20 + s,
        25,
        18,
        15,
        21,
        6,
        21,
        2,
        19
      ],
      0x4a7182
    )
    t.path([2, 19, 7, 21, 13, 20, 19, 19, 24, 18], 0xc0cfc2)
    t.poly([10, 18, 14, 24 + s, 16, 24 + s, 15, 17], 0x2c475e)
    for (let j = 0; j < 17; j++) t.pixel(6 + j, 12 + (j % 3) + round(j * 0.14), 0xe8ddbf)
    t.pixel(5, 17, ink)
    t.line(2, 18, 6, 18, 0x263248)
  } else {
    const c = 0xd58338
    t.path([16, 9, 22, 13, 15, 18, 20, 25, 17, 28, 14, 27, 14, 25], c, 1.4)
    t.path([16, 9, 21, 13, 15, 18, 20, 25, 17, 28], 0xf4b953)
    t.oval(15, 8, 6, 5, c)
    t.path([14, 8, 10, 11, 6, 10], 0xf2b951, 1)
    t.poly([17, 5, 21, 2, 21, 7, 25, 7, 20, 11], 0xbe753d)
    t.poly([20, 12, 25, 13 + s, 20, 17, 17, 16], tint(c, pearl, 0.55))
    eye(13, 7)
  }
  return t.outline(ink)
}
export const poolArt = [
  star(0),
  star(1),
  clam(0),
  clam(1),
  clam(2),
  small(13, 0),
  small(13, 2),
  small(13, 6),
  ...Array.from({ length: 24 }, (_, j) => guest(j >> 2, j % 4))
]

// A single amber egg on two curled leaves. The translucent rim catches
// surface light. The developing fry only appears late in incubation.
function roe(stage: number) {
  const t = new Tile(32, 32)
  const deep = 0x213c3a,
    fern = 0x527554,
    tip = 0x90ad67
  t.oval(16, 23, 12, 3, deep)
  t.oval(16, 22, 11, 3, fern)
  for (const d of [-1, 1]) {
    const leaf = (n: number, y: number, size: number, light: number) => {
      const x = 16 + n * d
      t.poly([x, y, x + size * d, y - size, x + (size - 1) * d, y - 3, x + 3 * d, y + 1], deep)
      t.line(x, y - 1, x + (size - 2) * d, y - size + 2, light)
      t.line(x + d, y - 1, x + (size - 2) * d, y - size + 4, fern)
    }
    leaf(3, 21, 9, tip)
    leaf(7, 23, 7, 0xc2b466)
  }
  t.oval(15.5, 15, 7.7, 8, 0x634f35)
  t.oval(15.5, 14.6, 7.4, 7.5, 0xf8d87a)
  t.oval(15.5, 15, 6.2, 6.5, 0xce7d38)
  t.oval(16, 14, 6, 6, 0xfba952)
  t.oval(15, 12, 5, 4, 0xffdc7c)
  t.oval(15, 16, 4, 3, 0xf9be58)
  if (stage > 0) {
    t.path([18, 12, 16, 12, 14, 13, 12, 15, 12, 18, 15, 19, 17, 18], 0x8b4b32)
    t.oval(17, 13, 2, 2, 0xbe7142)
    t.oval(18, 13, 1, 1, 0x3e3440)
    t.pixel(18, 12, 0xffffff)
  }
  if (stage === 2) t.path([20, 8, 19, 10, 21, 12, 21, 14, 23, 15], deep)
  t.path([10, 13, 11, 11, 13, 9, 16, 9], 0xfffada)
  t.span(11, 13, 11, 0xffffff)
  t.pixel(20, 17, 0xffefae)
  t.path([6, 22, 12, 22, 16, 24, 21, 22, 25, 21], tip)
  t.span(14, 18, 23, 0xccbd65)
  return t.outline(0x21353a)
}
export const firstEgg = firstPool + poolArt.length
export const nestArt = [roe(0), roe(1), roe(2)]
export const eggStage = (seconds: number, duration = 32) =>
  seconds < 12 ? 2 : seconds < duration * 0.42 ? 1 : 0
