// Pixel-scale party props. The gingham cloth and the four different
// cakes all share a small set of outlines with the aquarium sprites.
import { ink, Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
const { sin, cos, floor, round } = Math
const cream = 0xfff2ce,
  milk = 0xfffff6,
  rose = 0xff6783,
  berry = 0xc53367,
  caramel = 0xe49463
const gold = 0xffcf4c,
  cocoa = 0x883958,
  mint = 0x64e5b1,
  blue = 0x6ebefa
const cakeColors = [
  [0xbd5a2c, 0xea8537, 0xffc442, 0xfff78f],
  [0x7650be, 0x9e87ea, 0xc2caff, 0xffffff],
  [0x167a8d, 0x2fb49c, 0x62e4b1, 0xd1ffdc],
  [0xc62e6b, 0xea5176, 0xff96aa, 0xffdfd6]
]
export const partyWidth = 360,
  partyHeight = 174
export const frosting = (i: number) => cakeColors[i][2]

function berryTop(b: Tile, x: number, y: number) {
  b.stamp(
    x - 4,
    y - 7,
    [
      '...g.g...',
      '..ggggg..',
      '.xgGgGgx.',
      'xrrwrwrrx',
      'xrwrRrwrx',
      '.xrwrwrx.',
      '.xrRrrRx.',
      '..xRRRx..',
      '...xxx...'
    ],
    {
      x: ink,
      r: rose,
      R: berry,
      g: 0x22826d,
      G: mint,
      w: milk
    }
  )
}
function creamDrop(b: Tile, x: number, y: number, c: number) {
  b.stamp(
    x - 4,
    y - 6,
    ['....b....', '...blb...', '..bwwlb..', '.bwwwllb.', 'bwwllcccb', 'bwlcccccb', '.bbbbbbb.'],
    { b: cocoa, w: milk, l: cream, c }
  )
}
function dish(b: Tile, x: number, y: number, width: number) {
  b.oval(x, y + 2, width + 1, 5, ink)
  b.oval(x, y + 1, width, 5, 0x6c75b2)
  b.oval(x, y, width, 4, 0xc2e4fc)
  b.oval(x, y - 1, width - 1, 4, milk)
  b.oval(x, y - 2, width - 4, 2, 0x9c9ddd)
}
function tier(b: Tile, x: number, y: number, r: number, h: number, col: number[]) {
  const [edge, a, c, light] = col
  b.rect(x - r - 1, y - h, r * 2 + 3, h + 1, ink)
  for (let j = 0; j <= r * 2; j++) {
    const u = x + j - r
    const high = y - h + round(3 * Math.sin((j / r) * 1.57))
    const side = j < 3 || j >= r * 2 - 5
    const base = side ? caramel : cream
    b.rect(u, high, 1, h - 2, base)
    b.pixel(u, high + h - 2, ink)
    b.rect(u, high + round(h * 0.57), 1, 3, side ? edge : a)
    b.pixel(u, high + round(h * 0.57), light)
    b.rect(u, high, 1, 5 + round(1.4 * cos(0.65 * j)), edge)
    b.rect(u, high, 1, 4 + round(1.4 * cos(0.65 * j)), side ? a : c)
    b.pixel(u, high + 3 + round(1.4 * cos(0.65 * j)), side ? c : light)
  }
  b.oval(x, y - h, r + 1, 5, ink)
  b.oval(x, y - h, r, 4, light)
  b.oval(x, y - h, r - 2, 3, c)
  const count = r >= 25 ? 5 : 3
  for (let j = 0; j < count; j++) {
    const u = x + round(((j - (count - 1) / 2) * (r * 1.55)) / (count - 1))
    if (j % 2) creamDrop(b, u, y - 2, light)
    else berryTop(b, u, y - 3)
  }
}
function cake(b: Tile, i: number, t: number, lit: boolean) {
  const colors = cakeColors[i]
  dish(b, 180, 159, 40)
  tier(b, 180, 156, 33, 18, colors)
  tier(b, 180, 138, 21, 15, colors)
  for (let j = 0; j < 5; j++) {
    const x = 180 + (j - 2) * 8
    if (j % 2 === 0) creamDrop(b, x, 122, colors[3])
    else berryTop(b, x, 121)
  }
  b.rect(177, 109, 7, 12, ink)
  b.rect(178, 110, 5, 10, gold)
  for (let y = 0; y < 3; y++) b.line(178, 112 + 4 * y, 182, 110 + 4 * y, rose)
  b.line(180, 107, 180, 109, ink)
  if (lit) {
    const u = 180 + round(sin(t * 5)),
      y = 104 + round(sin(t * 7))
    b.oval(u, 104, 3, 5, 0xe65631)
    b.line(u, y - 2, 181, y - 6, 0xff9938, 1)
    b.oval(u, 104, 2, 4, gold)
    b.oval(180, 105, 1, 2, milk)
  } else {
    for (let j = 0; j < 4; j++) {
      const q = t * 0.6 + j * 0.23
      if (q < 1) b.oval(180 + 4 * sin(q * 6), 108 - 16 * q, 1, 1, milk)
    }
  }
}
function slice(b: Tile, x: number, y: number, i: number, serve: number) {
  dish(b, x, y, 23)
  if (serve <= 0) return
  const c = cakeColors[i]
  const dx = x + round((180 - x) * (1 - serve)),
    dy = y - round(2 + 28 * sin(Math.PI * serve))
  b.rect(dx - 12, dy - 12, 24, 13, ink)
  b.rect(dx - 11, dy - 11, 22, 11, cream)
  b.rect(dx - 11, dy - 7, 22, 3, c[1])
  b.poly([dx - 12, dy - 12, dx + 4, dy - 18, dx + 11, dy - 12], ink)
  b.poly([dx - 9, dy - 12, dx + 4, dy - 16, dx + 9, dy - 12], c[2])
  b.rect(dx - 11, dy - 12, 22, 3, c[3])
  berryTop(b, dx + 5, dy - 16)
}

function balloon(b: Tile, x: number, y: number, c: number, s: number) {
  b.path([x, y + 14, x + round(s * 3), y + 27, x - 2, y + 41, x, y + 50], cream)
  b.oval(x, y, 13, 16, ink)
  b.oval(x, y, 12, 15, tint(c, ink, 0.4))
  b.oval(x - 1, y - 2, 11, 13, c)
  b.oval(x - 4, y - 6, 6, 7, tint(c, milk, 0.28))
  b.oval(x - 7, y - 7, 2, 4, milk)
  b.pixel(x - 8, y - 3, milk)
  b.rect(x - 2, y + 15, 5, 3, ink)
  b.rect(x - 1, y + 16, 3, 1, c)
  b.poly(
    [
      x,
      y - 6,
      x + 2,
      y - 1,
      x + 7,
      y,
      x + 3,
      y + 2,
      x + 4,
      y + 6,
      x,
      y + 4,
      x - 4,
      y + 6,
      x - 3,
      y + 2,
      x - 7,
      y,
      x - 2,
      y - 1
    ],
    cream
  )
}
const flags = [mint, rose, gold, blue, 0xaf8cff]
export function backdropParty(b: Tile, t: number) {
  b.color.fill(0)
  // A soft catenary across each side of the room.
  for (let j = 0; j < 2; j++) {
    const u = j * 180
    for (let i = 0; i <= 180; i++) {
      const y = -3 + round(22 * sin((Math.PI * i) / 180))
      b.pixel(u + i, y, ink)
      b.pixel(u + i, y + 1, cream)
      if (i % 21 === 16) {
        const d = u + i,
          h = i < 90 ? 2 : -2
        const c = flags[(floor(i / 21) + 3 * j) % flags.length]
        const shift = round(1.3 * sin(0.77 * t + i))
        b.poly([d - 8, y - h, d + 8, y + h, d + shift, y + 17], ink)
        b.poly([d - 6, y + 1 - h, d + 6, y + 1 + h, d + shift, y + 14], c)
        b.line(d - 3, y + 3 - h, d - 1, y + 8 - h, cream)
      }
    }
    const x = j ? 341 : 18,
      y = 58 + sin(t * 1.4 + j) * 2
    balloon(b, x - 8, y, flags[j + 1], cos(t + j))
    balloon(b, x + 6, y - 15, flags[j + 3], sin(t + 0.8))
  }
}
const seed = random(761735)
const rain = Array.from({ length: 76 }, () => ({
  x: seed() * 360,
  y: seed() * 180,
  angle: seed() * 6.28,
  speed: seed() * 0.89 + 0.68
}))
export function board(b: Tile, t: number, flavor: number, seconds: number) {
  b.color.fill(0)
  const cut = seconds >= 0
  const base = partyHeight - 35
  const c = cakeColors[flavor]
  for (let n = 0; n < 35; n++) {
    const size = 13 + floor(n * 0.12),
      j = floor(n / 7)
    for (let i = -17; i <= 17; i++) {
      const x = round(180 + i * (size + n * 0.19))
      const strength = (i % 2 === 0 ? 0.29 : 0) + (j % 2 === 0 ? 0.29 : 0)
      const v = tint(cream, rose, strength)
      b.span(x, x + size + 8, base + n, n < 2 ? ink : n === 2 ? milk : v)
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = i ? 328 : 32
    b.rect(x - 7, 124, 15, 23, ink)
    b.rect(x - 6, 125, 13, 20, blue)
    b.rect(x - 5, 127, 11, 17, rose)
    b.rect(x - 3, 126, 2, 14, cream)
    b.line(x, 128, x + 5, 115, ink, 2)
    b.line(x, 128, x + 5, 115, milk, 1)
    b.rect(x - 8, 123, 17, 3, ink)
    b.span(x - 7, x + 7, 124, cream)
    berryTop(b, x - 6, 125)
    const serve = cut ? clamp((seconds - 0.31 - i * 0.07) / 0.69) : 0
    slice(b, i ? 275 : 85, 156, flavor, serve)
  }
  cake(b, flavor, cut ? seconds : t, !cut)
  if (!cut) return
  for (let i = 0; i < rain.length; i++) {
    const flake = rain[i]
    const a = seconds * flake.speed
    const y = flake.y + a * 58 - 192
    if (y < -4 || y > 175) continue
    const turn = t * flake.speed * 4 + flake.angle
    const x = flake.x + 7 * cos(turn * 0.53)
    const fill = i % 2 ? flags[i % 5] : i % 3 === 0 ? milk : c[2]
    b.line(x, y, x + round(cos(turn) * 2), y + round(1 + sin(turn) * 2), fill, i % 7 === 0 ? 1 : 0)
  }
}
// Paper cones only appear in the party picture. The guests keep their
// own hats when they head back into the water.
export const partyHats = flags.map((c) => {
  const b = new Tile(23, 24)
  b.poly([1, 20, 12, 2, 21, 20], ink)
  b.poly([3, 20, 12, 5, 19, 20], c)
  for (const [x, y] of [
    [12, 10],
    [9, 14],
    [15, 14],
    [6, 18],
    [12, 18],
    [18, 18]
  ])
    b.oval(x, y, 1, 1, cream)
  b.rect(0, 19, 23, 5, ink)
  b.rect(1, 20, 21, 3, milk)
  b.oval(12, 3, 3, 3, ink)
  b.oval(12, 3, 2, 2, gold)
  b.pixel(11, 2, milk)
  return b
})
