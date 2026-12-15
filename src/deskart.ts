import { Tile, tint } from './pixels.ts'
import { personalSprite } from './anatomy.ts'
import type { Fish } from './tank.ts'

const { round, sin, cos } = Math
const edge = 0x392047,
  rose = 0xec5068,
  berry = 0xb03a65,
  pink = 0xff91a0,
  petal = 0xffccca
const brick = 0xa55053,
  copper = 0xd76c49,
  toast = 0xfeaa5e,
  gold = 0xffd350,
  cream = 0xfff59e,
  white = 0xfffeed
const sky = 0x6edbf6,
  aqua = 0xb1fff7,
  blue = 0x389bde,
  indigo = 0x37479c,
  sea = 0x117e98
const mint = 0x5df0bf,
  teal = 0x11bf99,
  lime = 0xc8fa87
const plum = 0x673f92,
  grape = 0x9763d5,
  lilac = 0xd38af3,
  frost = 0xf9daff
function box(b: Tile, x: number, y: number, w: number, h: number, c: number, r = 1) {
  b.rect(x + r, y, w - 2 * r, h, c)
  b.rect(x, y + r, w, h - 2 * r, c)
}
function glint(b: Tile, x: number, y: number, c = cream, n = 1) {
  b.span(x - n, x + n, y, c)
  b.rect(x, y - n, 1, 2 * n + 1, c)
  b.pixel(x, y, white)
}
function cheeks(b: Tile, x: number, y: number, smile = true, d = 4) {
  for (const a of [x - d, x + d]) {
    b.rect(a - 1, y - 1, 2, 3, edge)
    b.pixel(a - 1, y - 1, white)
    b.span(a - 2, a + 1, y + 3, pink)
  }
  if (smile) b.path([x - 2, y + 1, x - 1, y + 2, x, y + 2, x + 1, y + 1], edge)
}
function base(b: Tile, rand: number, palette = [brick, copper, toast, gold]) {
  const [d, c, l, h] = palette
  box(b, 20 - rand, 29, rand * 2 + 1, 6, edge)
  box(b, 21 - rand, 30, rand * 2 - 1, 4, d)
  b.rect(22 - rand, 30, rand * 2 - 3, 2, c)
  b.span(23 - rand, 18 + rand, 30, l)
  b.rect(18, 31, 5, 2, h)
  b.span(18, 19, 31, white)
}
function frame(b: Tile, f: Fish) {
  // Keep the original fish art at 1:1 for inherited spots and tiny fins.
  const p = personalSprite(f.kind, f.profile.genes).normal
  box(b, 1, 1, 40, 34, brick)
  box(b, 1, 1, 39, 33, toast)
  b.rect(2, 2, 37, 2, gold)
  b.rect(2, 2, 2, 30, 0xffda88)
  b.rect(3, 3, 36, 29, brick)
  b.rect(4, 4, 34, 27, 0xfffacc)
  for (let j = 0; j < 25; j++) b.span(5, 36, j + 5, tint(0x7fefe3, 0x458ad8, j / 25))
  for (let i = 0; i < 7; i++) {
    const x = 6 + ((i * 11) % 30)
    b.oval(x, 6 + (i % 3) * 10, 1, 1, aqua)
    b.pixel(x + 1, 7 + (i % 3) * 10, white)
  }
  b.paste(p, round((42 - p.w) / 2), round((34 - p.h) / 2))
  b.rect(3, 32, 32, 1, copper)
  b.rect(6, 32, 6, 1, cream)
  b.rect(16, 30, 10, 4, brick)
  b.rect(17, 31, 8, 2, gold)
  b.span(17, 20, 31, white)
  for (const [x, y] of [
    [2, 2],
    [38, 31]
  ])
    glint(b, x, y)
}
function lantern(b: Tile, time: number) {
  base(b, 12, [plum, grape, lilac, cream])
  b.rect(19, 21, 4, 9, plum)
  b.rect(20, 21, 2, 8, aqua)
  const n = round(sin(time * 1.5))
  for (const i of [-2, -1, 1, 2]) {
    const x = 21 + i * 5
    const y = 26 - Math.abs(i) + n
    for (const [r, c] of [
      [2, plum],
      [1, lilac],
      [0, petal]
    ]) {
      b.path([x, 16, x - 1, 20 + n, x + 1, 22 + n, x - n, y, x - n, y + 1], c, r)
    }
    b.oval(x - n, y + 1, 1, 1, cream)
  }
  box(b, 7, 10 + n, 29, 8, plum, 3)
  b.oval(21, 12 + n, 13, 11, grape)
  b.oval(21, 12 + n, 12, 10, lilac)
  b.oval(21, 11 + n, 11, 8, 0xff9fe5)
  b.oval(20, 10 + n, 9, 7, 0xffc9ef)
  for (const x of [11, 16, 21, 26, 31]) {
    b.oval(x, 16 + n, 3, 3, grape)
    b.oval(x, 15 + n, 3, 2, petal)
    b.span(x - 1, x + 1, 17 + n, frost)
  }
  cheeks(b, 21, 11 + n)
  b.line(13, 8 + n, 17, 5 + n, white, 1)
  glint(b, 27, 7 + n, white)
}
function jar(b: Tile) {
  for (const [r, c] of [
    [13, indigo],
    [12, sky],
    [11, blue],
    [10, indigo]
  ])
    b.oval(21, 20, r, r, c)
  b.rect(15, 6, 13, 9, sky)
  b.rect(16, 6, 11, 9, indigo)
  box(b, 13, 5, 17, 4, sea)
  b.span(14, 28, 6, aqua)
  b.rect(17, 1, 9, 4, copper)
  b.rect(17, 1, 6, 3, toast)
  b.span(18, 24, 1, cream)
  b.span(15, 22, 8, white)
  b.path([28, 11, 30, 13, 31, 15], aqua)
  b.path([11, 20, 11, 17, 13, 14], aqua, 1)
  b.line(12, 24, 13, 25, white)
  b.line(24, 30, 28, 28, sky)
  b.rect(15, 32, 13, 2, blue)
  b.span(16, 26, 32, aqua)
}
function stars(b: Tile, time: number) {
  jar(b)
  b.stamp(
    15,
    12,
    [
      '.....OOO.....',
      '.....OYO.....',
      '....OYYYD....',
      'OOOOOYYYDDDDD',
      'OHHYYYYYYYYYD',
      '.OHYYYYYYYOD.',
      '..OYYYYYYOD..',
      '...OYYYYYYD..',
      '..OYYYYYYOOD.',
      '..OYYO.OYOOD.',
      '.OYOD...DOOD.',
      '.OOD.....DD..'
    ],
    { O: toast, Y: gold, H: white, D: copper }
  )
  b.rect(19, 17, 1, 2, edge)
  b.rect(23, 17, 1, 2, edge)
  for (let i = 0; i < 5; i++) {
    const a = time * 0.38 + 1.28 * i
    glint(b, 21 + round(8.5 * sin(a)), 20 + round(9 * cos(a)), i % 2 ? pink : mint, i % 3 === 0 ? 2 : 1)
  }
  b.path([14, 9, 21, 10, 27, 9], rose, 1)
  b.poly([25, 10, 30, 6, 31, 11, 25, 10, 28, 15, 31, 12], rose)
  b.oval(26, 10, 2, 2, pink)
}
function coral(b: Tile, time: number) {
  jar(b)
  b.oval(21, 27, 7, 3, toast)
  b.oval(20, 26, 7, 2, cream)
  for (const [x, y] of [
    [16, 25],
    [20, 28],
    [26, 26]
  ])
    b.oval(x, y, 1, 1, x === 26 ? grape : lilac)
  for (const p of [
    [20, 26, 20, 21, 22, 19, 22, 13],
    [21, 22, 17, 19, 17, 16],
    [21, 24, 26, 21, 26, 17],
    [23, 18, 25, 15]
  ]) {
    b.path(p, berry, 2)
    b.path(p, rose, 1)
    b.path(p, pink)
    b.oval(p.at(-2)!, p.at(-1)!, 1, 1, petal)
  }
  b.path([15, 25, 14, 21, 13, 21, 13, 23], teal, 1)
  b.path([15, 25, 15, 23, 14, 22], mint)
  for (let i = 0; i < 3; i++) b.pixel(16 + i * 6, 22 - round((time * 2 + 4 * i) % 11), white)
}
function pudding(b: Tile) {
  b.oval(20, 29, 18, 5, plum)
  b.oval(20, 28, 18, 5, sky)
  b.oval(20, 27, 17, 5, white)
  b.oval(20, 27, 15, 4, aqua)
  b.oval(20, 27, 13, 3, copper)
  for (let y = 10; y < 28; y++) {
    const w = 8 + Math.floor((y - 10) / 4)
    b.span(20 - w, 20 + w, y, toast)
    b.span(21 - w, 17 + w, y, gold)
    b.span(22 - w, 24 - w, y, cream)
  }
  b.oval(20, 26, 12, 3, toast)
  b.oval(20, 25, 10, 3, gold)
  b.oval(20, 11, 9, 4, brick)
  b.oval(20, 10, 9, 3, copper)
  b.oval(18, 9, 7, 2, toast)
  b.rect(13, 12, 3, 4, copper)
  b.span(13, 14, 16, brick)
  cheeks(b, 20, 20)
  for (const [x, y] of [
    [19, 7],
    [15, 7],
    [17, 6],
    [16, 4]
  ])
    b.oval(x, y, 3, 2, white)
  b.path([23, 5, 24, 2, 28, 1], sea)
  b.oval(23, 6, 4, 4, berry)
  b.oval(23, 5, 3, 3, rose)
  b.span(21, 22, 4, white)
  glint(b, 12, 18)
}

function bunny(b: Tile) {
  for (const i of [-1, 1]) {
    const x = 21 + i * 6
    b.oval(x, 9, 4, 8, 0xb07789)
    b.oval(x, 8, 4, 7, 0xffdfa9)
    b.oval(x, 9, 2, 6, pink)
    b.oval(x, 25, 5, 5, brick)
    b.oval(x, 24, 5, 4, 0xffd598)
  }
  b.oval(21, 25, 8, 9, copper)
  b.oval(21, 25, 7, 8, 0xffe8ae)
  b.stamp(17, 24, ['.pppbbpp.', 'ppppbbbpp', 'ppppbbbpp', '.pppbbbp.', '..bbppp..', '...bpp...', '....p....'], {
    p: pink,
    b: sky
  })
  for (const i of [-1, 1]) {
    const x = 21 + i * 7
    b.oval(x, 30, 5, 4, brick)
    b.oval(x, 29, 5, 4, 0xffdca2)
    b.oval(x, 29, 3, 2, 0xffac92)
  }
  b.oval(21, 16, 11, 8, copper)
  b.oval(21, 15, 11, 8, 0xffd797)
  b.oval(21, 14, 10, 7, 0xffeab9)
  b.oval(21, 18, 4, 3, white)
  cheeks(b, 21, 15, false)
  b.stamp(18, 16, ['..xxx..', '...x...', '..x.x..', '.x...x.'], { x: edge })
  b.stamp(24, 7, ['ppp...ppp', 'ppppypppp', 'pppyyyppp', 'rrpgygprr', 'ppp...ppp'], {
    r: berry,
    p: rose,
    y: gold,
    g: toast
  })
  for (let y = 11; y < 16; y += 2) b.span(12, 13, y, brick)
}
function trophy(b: Tile, time: number) {
  base(b, 12)
  b.rect(18, 19, 6, 10, copper)
  b.rect(19, 20, 4, 9, gold)
  b.rect(19, 24, 1, 5, cream)
  b.oval(21, 28, 6, 2, toast)
  b.oval(21, 27, 5, 1, cream)
  for (const i of [-1, 1]) {
    const x = 21 + i * 11
    b.oval(x, 12, 7, 7, toast)
    b.oval(x, 11, 7, 6, cream)
    b.oval(x, 11, 5, 4, 0)
    b.oval(x + 5 * i, 9, 2, 2, white)
    b.oval(x + 5 * i, 11, 2, 1, aqua)
  }
  b.oval(21, 13, 11, 10, copper)
  b.oval(21, 12, 10, 10, toast)
  b.rect(10, 6, 23, 9, toast)
  b.oval(19, 12, 8, 9, gold)
  b.rect(11, 7, 4, 10, gold)
  b.line(13, 8, 13, 15, cream)
  b.line(14, 16, 15, 17, white)
  box(b, 8, 4, 27, 4, copper)
  b.rect(9, 4, 25, 2, gold)
  b.span(10, 25, 4, white)
  b.stamp(
    17,
    10,
    ['..x...x..', '.xrr.rrx.', 'xrppprrrx', 'xrprrrrrx', '.xrrrrrx.', '..xrrrx..', '...xrx...', '....x....'],
    { x: brick, p: pink, r: rose }
  )
  glint(b, 11, 6, cream, 2)
  glint(b, 28, 10, cream, 1 + round(sin(time * 2)))
}
function globe(b: Tile, time: number, winter: boolean) {
  base(b, 14, winter ? [plum, grape, lilac, aqua] : undefined)
  if (winter) {
    for (const [r, c] of [
      [15, indigo],
      [14, blue],
      [13, sky],
      [12, indigo]
    ])
      b.oval(21, 16, r, r, c)
    for (let y = 20; y <= 27; y++) b.span(11 + (y - 20) * 0.65, 31 - (y - 20) * 0.65, y, y < 25 ? white : sky)
    b.path([10, 11, 13, 7, 17, 5], white, 1)
    b.line(31, 19, 32, 15, aqua)
    b.rect(16, 16, 11, 7, copper)
    b.rect(18, 18, 3, 5, brick)
    b.rect(23, 18, 2, 3, cream)
    b.rect(24, 10, 2, 4, rose)
    b.poly([13, 16, 21, 9, 29, 16], berry)
    b.path([14, 15, 21, 9, 28, 15], white, 1)
    b.pixel(19, 20, gold)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + time * 0.38
      glint(b, 21 + round(sin(a) * 11), 16 + round(cos(a) * 11), [pink, mint, gold, lilac, sky, cream][i])
    }
  } else {
    b.rect(9, 14, 25, 16, indigo)
    b.oval(21, 14, 12, 12, blue)
    b.oval(21, 14, 11, 11, sky)
    b.rect(10, 14, 23, 15, sky)
    b.oval(21, 16, 10, 12, sea)
    b.rect(11, 15, 21, 13, sea)
    b.oval(21, 26, 10, 2, teal)
    b.oval(21, 26, 8, 1, mint)
    for (const i of [-1, 0, 1]) {
      const h = i === 0 ? 19 : 12
      for (let y = 0; y < h; y++) {
        const x = 21 + i * (3 + y * 0.35) + round(1.3 * sin(time * 0.8 + i * 2 + y * 0.45))
        const c = [teal, mint, lime, gold, pink, lilac][Math.floor(y / 3.4)]
        b.oval(x, 26 - y, 1.5 + 0.7 * sin(y * 1.2), 1, c)
        b.pixel(x, 26 - y, y % 4 > 1 ? c : cream)
      }
    }
    b.oval(21, 2, 2, 1, white)
    b.line(12, 10, 16, 6, aqua, 1)
    b.line(11, 12, 11, 16, white)
    glint(b, 27, 10)
    b.pixel(31, 24, white)
  }
  b.rect(12, 28, 19, 2, winter ? plum : brick)
  b.span(14, 25, 29, winter ? lilac : toast)
}
function boat(b: Tile) {
  base(b, 10)
  b.rect(19, 2, 2, 27, brick)
  b.line(19, 3, 19, 23, gold)
  b.poly([20, 2, 30, 4, 20, 6], rose)
  b.span(21, 23, 3, pink)
  b.poly([17, 6, 17, 21, 4, 21], white)
  b.poly([16, 8, 16, 20, 5, 20], sky)
  b.poly([16, 11, 16, 14, 10, 20, 7, 20], aqua)
  b.poly([22, 7, 22, 21, 36, 21], white)
  b.poly([22, 9, 26, 12, 22, 12], rose)
  b.poly([22, 15, 30, 15, 33, 18, 22, 18], rose)
  b.poly([3, 23, 38, 23, 30, 28, 10, 28], indigo)
  b.poly([4, 23, 36, 23, 31, 26, 8, 26], blue)
  b.span(4, 36, 23, white)
  for (let x = 13; x <= 28; x += 5) b.oval(x, 25, 1, 1, cream)
}

function tune(b: Tile, time: number) {
  base(b, 15, [plum, grape, lilac, cream])
  box(b, 7, 23, 28, 7, plum)
  b.rect(8, 24, 26, 5, grape)
  b.rect(9, 25, 24, 3, lilac)
  b.rect(34, 26, 5, 2, gold)
  b.rect(37, 24, 2, 4, gold)
  b.oval(38, 23, 2, 2, rose)
  for (const x of [11, 17, 23, 29]) glint(b, x, 26, x === 17 ? pink : frost)
  b.oval(20, 22, 13, 3, plum)
  b.oval(20, 22, 12, 2, frost)
  const x = 20 + round(sin(time * 2) * 2)
  const y = 10 + round(cos(time * 4))
  b.path([20, 21, 20, 18, x, 12], brick, 5)
  for (const i of [-1, 1]) {
    b.oval(x + 6 * i, y - 5, 3, 3, brick)
    b.oval(x + 6 * i, y - 5, 2, 2, pink)
    b.path([x + 4 * i, 16, x + 8 * i, 16 - i * round(sin(time * 2) * 3)], brick, 2)
  }
  b.oval(x, y, 8, 7, brick)
  b.oval(x, y - 1, 7, 6, 0xe28a55)
  b.oval(x, y + 1, 6, 4, cream)
  b.oval(x, 18, 3, 3, 0xffdd90)
  cheeks(b, x, y, false, 3)
  b.oval(x, y + 2, 1, 1, edge)
  b.path([x - 1, y + 3, x, y + 4, x + 1, y + 3], brick)
  b.rect(x - 5, y + 5, 11, 2, rose)
  b.oval(x + 3, y + 6, 1, 1, gold)
  for (const i of [-1, 1]) {
    const u = 20 + 14 * i,
      v = 9 + round(sin(time * 1.9) * 3 * i)
    b.oval(u, v, 2, 1, gold)
    b.path([u + 1, v, u + 1, v - 5, u + 3, v - 4], gold)
  }
}
function train(b: Tile, time: number) {
  b.rect(4, 21, 32, 8, edge)
  b.rect(4, 24, 33, 3, rose)
  b.span(5, 35, 24, cream)
  b.rect(5, 15, 16, 8, sea)
  b.rect(5, 16, 16, 5, teal)
  b.span(6, 18, 16, mint)
  b.rect(10, 11, 5, 11, copper)
  b.rect(11, 12, 3, 10, gold)
  b.rect(7, 9, 11, 4, plum)
  b.span(8, 16, 10, rose)
  b.oval(5, 19, 3, 5, plum)
  b.oval(4, 19, 2, 4, gold)
  b.span(3, 4, 18, white)
  b.rect(20, 8, 15, 16, berry)
  b.rect(21, 9, 13, 14, rose)
  b.rect(23, 11, 9, 10, brick)
  b.rect(24, 12, 7, 8, sky)
  b.line(24, 16, 28, 12, white)
  b.line(27, 17, 30, 14, aqua)
  b.rect(18, 6, 19, 4, brick)
  b.rect(18, 6, 19, 2, gold)
  b.rect(21, 4, 13, 2, white)
  b.span(22, 32, 4, white)
  b.oval(34, 6, 2, 2, white)
  b.span(18, 37, 7, white)
  for (const [x, r] of [
    [9, 4],
    [18, 4],
    [29, 6]
  ]) {
    b.oval(x, 34 - r, r, r, edge)
    b.oval(x, 34 - r, r - 1, r - 1, plum)
    b.oval(x, 34 - r, r - 2, r - 2, grape)
    b.oval(x, 34 - r, 1, 1, cream)
  }
  b.path([9, 30, 18, 30, 29, 28], toast)
  for (let i = 0; i < 3; i++) {
    const q = (i * 2.4 + time * 3) % 7
    b.oval(round(12 + q * 0.89), round(8 - q), Math.ceil(q * 0.37), 1, q < 3 ? frost : white)
  }
}
export function deskArt(id: number, fish: Fish, time = 0) {
  const b = new Tile(42, 36)
  switch (id) {
    case 0:
      frame(b, fish)
      break
    case 1:
      coral(b, time)
      break
    case 2:
      stars(b, time)
      break
    case 3:
      pudding(b)
      break
    case 4:
      lantern(b, time)
      break
    case 5:
      bunny(b)
      break
    case 6:
      trophy(b, time)
      break
    case 7:
      globe(b, time, false)
      break
    case 8:
      globe(b, time, true)
      break
    case 9:
      boat(b)
      break
    case 10:
      tune(b, time)
      break
    case 11:
      train(b, time)
      break
  }
  return b.outline(edge)
}
