import { Tile, ink, snow } from './pixels.ts'
import type { Weather } from './ecology.ts'
import type { Stock } from './catalog.ts'

export const visitors: [string, string, string, Stock, Weather, number][] = [
  ['Matcha', 'Sea turtle', 'I took the long way round the reef. The view was worth it.', 'bites', 'Clear', 1],
  ['Pudding', 'Pufferfish', 'I counted the bubbles here. Then I made a few more.', 'cocoa', 'Cloudy', 4],
  ['Ube', 'Dumbo octopus', 'I brought you a little starlight from the deep.', 'charm', 'Rain', 2],
  [
    'Cloud',
    'Manta ray',
    'I like to follow the rain. Your lagoon is a lovely place to rest.',
    'bites',
    'Rain',
    0
  ],
  ['Skipper', 'Whale shark', 'A big wave sent me this way. Hope I fit in your album!', 'cocoa', 'Storm', 3],
  ['Nectar', 'Seahorse', 'I tied a ribbon to a shooting star and it led me here.', 'charm', 'Clear', 5]
]
export type Memory = {
  id: number
  day: number
  sky: Weather
  place: number
  count: number
  claimed: boolean
  sent?: number
  posted?: boolean
}
export type Visit = { id: number; start: number }
export const visitLength = 64
export const firstVisit = 80
export const returnVisit = 245

// Guests travel in small groups of six. All six stop by before a new
// round begins. The visitor who likes today's weather gets priority.
export function guestIndex(memories: Memory[], sky: Weather, place: number, night: number) {
  const visits = visitors.map((_, id) => memories.find((m) => m.id === id)?.count ?? 0)
  const fewest = Math.min(...visits)
  if (!memories.length) return 0
  const ids = visitors.map((_, i) => i).filter((i) => visits[i] === fewest)
  const score = (i: number) =>
    Number(visitors[i][4] === sky) * 3 + Number(visitors[i][5] === place) * 2 + (i === 5 && night > 0.5 ? 6 : 0)
  return ids.sort((a, b) => score(b) - score(a))[0]
}
const pink = 0xff7792,
  light = 0xffc2db,
  red = 0xea3d6e
const mint = 0x68ed97,
  lime = 0xd1ff95,
  grass = 0x249e79,
  green = 0x156474
const cream = 0xffe38f,
  honey = 0xffad37,
  orange = 0xe95935
const navy = 0x274fa6,
  sea = 0x386ddc,
  foam = 0x71ebff,
  ice = 0xd0fffc
const violet = 0x7835bb,
  lilac = 0xbf78f2,
  rose = 0xff8fe6

function face(t: Tile, x: number, y: number, d: number, smile: boolean) {
  for (const dx of [-d, d]) {
    if (smile) t.stamp(x + dx - 1, y, ['.i.', 'i.i'], { i: ink })
    else t.stamp(x + dx - 1, y - 1, ['.x.', 'xwx', 'xxx', 'xxx', '.x.'], { x: ink, w: 0xffffff })
    t.span(x + dx + (dx > 0 ? 0 : -2), x + dx + (dx > 0 ? 2 : 0), y + 3, pink)
  }
  t.stamp(x - 1, y + 2, ['i.i', '.i.'], { i: ink })
}
function eye(t: Tile, x: number, y: number, happy: boolean) {
  t.stamp(x - 1, y - 1, happy ? ['.x.', 'x.x'] : ['.x.', 'xwx', 'xxx', '.x.'], { x: ink, w: 0xffffff })
  t.span(x - 2, x, y + 3, pink)
}
function turtle(frame: number) {
  const t = new Tile(32, 32)
  const fin = frame === 0 ? 0 : frame === 2 ? -1 : 1
  t.poly([5, 16, 1, 18, 6, 19, 10, 17], grass)
  t.oval(9, 20, 4, 2, green)
  t.oval(19, 22, 4, 2, green)
  t.oval(14, 17, 10.5, 5.2, grass)
  t.oval(14, 18, 9.5, 3.1, cream)
  t.span(9, 18, 19, lime)
  t.line(7, 18, 9, 20, honey)
  t.line(13, 18, 14, 21, honey)
  t.oval(13, 15, 9.6, 7.1, green)
  t.oval(13, 15, 8.7, 6.5, grass)
  t.oval(12, 13, 7.5, 4.5, mint)
  t.path([6, 13, 10, 13, 12, 16, 17, 16, 19, 13, 21, 13], green)
  t.path([10, 13, 12, 10, 17, 10, 19, 13], grass)
  t.path([11, 10, 14, 9, 16, 10], lime)
  t.stamp(12, 11, ['.uu..', 'ummmm', 'mmmmm', '.ggg.'], { u: lime, m: mint, g: grass })
  t.path([9, 10, 6, 12, 5, 14], lime)
  t.oval(13, 18, 10, 1.3, green)
  t.span(4, 21, 17, lime)
  t.poly([4, 19, 4, 21, 2, 23 + fin, 4, 24 + fin, 9, 22, 9, 20], green)
  t.poly([5, 20, 3, 23 + fin, 5, 23 + fin, 8, 21], mint)
  t.oval(24, 15, 6.3, 5.9, grass)
  t.oval(24, 14, 6.2, 5.3, mint)
  t.oval(25, 12, 4, 2, lime)
  t.oval(26, 18, 4.6, 2.1, lime)
  eye(t, 24, 14, frame === 3)
  t.stamp(27, 16, ['x..x', '.xx.'], { x: ink })
  t.pixel(21, 12, grass)
  t.pixel(23, 11, grass)
  t.poly([18, 17, 23, 20, 23, 24 + fin, 21, 25 + fin, 15, 21, 15, 19], green)
  t.poly([18, 18, 22, 20, 22, 24 + fin, 20, 23 + fin, 16, 20], grass)
  t.line(17, 19, 21, 21 + fin, mint, 1)
  t.span(17, 19, 19, lime)
  return t.outline()
}
function puff(frame: number) {
  const t = new Tile(32, 32)
  const f = frame === 1 ? 2 : frame === 2 ? -1 : 0
  t.poly([9, 14, 3, 10 + f, 2, 14 + f, 2, 17 + f, 3, 21 + f, 9, 17], orange)
  t.line(3, 12 + f, 7, 15, honey, 1)
  t.line(3, 19 + f, 8, 16, cream)
  for (let j = 0; j < 13; j++) {
    const a = (j * Math.PI * 2) / 13
    const x = Math.cos(a),
      y = Math.sin(a)
    t.poly(
      [
        17 + x * 9 - 3 * y,
        16 + y * 10 + 3 * x,
        17 + x * 13.3,
        16 + y * 13,
        17 + x * 9 + 3 * y,
        16 + y * 10 - 3 * x
      ],
      y > 0.4 ? cream : honey
    )
    t.pixel(17 + x * 13.3, 16 + y * 13, snow)
  }
  t.oval(17, 16, 11.2, 10.9, orange)
  t.oval(17, 15, 11, 10.6, honey)
  t.oval(18, 13, 9.7, 7.7, 0xffdc44)
  t.oval(18, 20, 9.7, 5.56, cream)
  t.oval(19, 20, 8.7, 5.15, snow)
  t.stamp(10, 6, ['...wwww', '..ww...'], { w: 0xfffcb3 })
  for (const [x, y] of [
    [11, 10],
    [16, 8],
    [20, 9],
    [24, 11],
    [8, 14],
    [13, 12],
    [9, 11]
  ]) {
    t.oval(x, y, 1.1, 1, orange)
    t.pixel(x, y, 0xbd4451)
  }
  face(t, 19, 16, 5, frame === 3)
  t.oval(9, 18 + f, 3.5, 2, orange)
  t.span(6, 10, 17 + f, 0xffec7d)
  t.span(7, 11, 18 + f, honey)
  t.pixel(10, 22, 0xffedac)
  return t.outline()
}

function dumbo(frame: number) {
  const t = new Tile(32, 32)
  const dy = frame === 1 ? -2 : frame === 2 ? 2 : 0
  for (let j = -2; j <= 2; j++) {
    const x = 16 + j * 4
    const y = 24 + (j % 2 ? dy : 0) - Math.abs(j)
    t.oval(x, y, 3.4, 3.1, violet)
    t.oval(x, y - 1, 3.3, 2.6, lilac)
    t.span(x - 1, x + 1, y, 0xffbdff)
  }
  for (const sign of [-1, 1]) {
    const x = 16 + sign * 10
    t.oval(x, 10 + dy, 4.5, 5.1, violet)
    t.oval(x, 9 + dy, 3.8, 4.5, lilac)
    t.oval(x, 9 + dy, 2.5, 2.8, rose)
    t.pixel(x, 8 + dy, snow)
  }
  t.oval(16, 14, 10.9, 10.4, violet)
  t.oval(16, 13, 10.36, 10, lilac)
  t.oval(16, 12, 9.26, 8.9, rose)
  t.oval(14, 7, 5.1, 2.86, light)
  t.span(10, 13, 7, snow)
  t.pixel(15, 5, snow)
  t.stamp(18, 6, ['..y..', '.ywy.', 'yywyy', '.ywy.', '..y..'], { y: cream, w: snow })
  face(t, 16, 15, 5, frame === 3)
  return t.outline()
}

function manta(frame: number) {
  const t = new Tile(32, 32)
  const dy = frame === 1 ? 3 : frame === 2 ? -2 : 0
  t.path([16, 18, 14, 23, 11, 25, 8, 25 + dy, 6, 24 + dy], navy)
  t.oval(16, 15, 8.5, 6.6, navy)
  t.oval(16, 15, 8, 5.74, ice)
  for (const side of [1, -1]) {
    const x = (v: number) => 16 + side * v
    t.poly([x(4), 10, x(10), 8, x(14), 6 + dy, x(13), 13 + dy, x(10), 17, x(6), 19, x(4), 16], navy)
    t.poly([x(4), 11, x(12), 9 + dy, x(10), 15, x(7), 18, x(4), 15], sea)
    t.path([x(5), 10, x(9), 13, x(12), 10 + dy], foam)
    t.line(x(7), 16, x(10), 14, ice)
    t.oval(x(5), 11, 2, 3.3, sea)
    t.line(x(5), 9, x(6), 7, foam, 1)
  }
  t.oval(16, 14, 8, 5, foam)
  t.oval(16, 17, 6.78, 3.55, snow)
  t.span(12, 20, 10, ice)
  face(t, 16, 14, 4, frame === 3)
  return t.outline()
}

function shark(frame: number) {
  const t = new Tile(32, 32)
  const dy = frame === 1 ? 2 : frame === 2 ? -2 : 0
  t.poly([11, 16, 5, 12, 2, 8 + dy, 1, 11 + dy, 3, 17, 1, 21 + dy, 3, 23 + dy, 8, 19], navy)
  t.path([3, 11 + dy, 7, 16, 3, 21 + dy], foam, 1)
  t.poly([12, 12, 11, 6, 16, 8, 19, 12], sea)
  t.line(11, 6, 15, 9, foam)
  t.oval(18, 16, 12, 7.43, navy)
  t.oval(19, 15, 11, 6.3, sea)
  t.oval(20, 13, 9.75, 4.18, 0x719dff)
  t.oval(21, 19, 8.9, 3.31, ice)
  t.span(16, 28, 19, snow)
  for (const [x, y] of [
    [9, 14],
    [13, 12],
    [15, 15],
    [18, 13],
    [21, 10],
    [23, 12],
    [26, 12],
    [12, 16]
  ])
    t.span(x, x + 1, y, foam)
  t.span(17, 19, 10, ice)
  t.pixel(16, 11, snow)
  t.poly([14, 17, 19, 19, 17, 22, 10, 25 + dy, 11, 21], navy)
  t.line(12, 23 + dy, 16, 19, sea, 1)
  t.line(11, 22 + dy, 14, 19, foam)
  eye(t, 23, 15, frame === 3)
  t.stamp(26, 17, ['x..x', '.xx.'], { x: ink })
  return t.outline()
}
function seahorse(frame: number) {
  const t = new Tile(32, 32)
  const f = frame === 2 ? -2 : frame === 1 ? 1 : 0
  t.poly([14, 17, 7 + f, 14, 6 + f, 16, 9 + f, 19, 7 + f, 22, 13, 22], red)
  t.line(9 + f, 16, 13, 19, pink)
  t.path([15, 14, 17, 19, 17, 24, 15, 27, 10 + f, 28, 6 + f, 26, 6 + f, 23, 8 + f, 22, 10 + f, 23], orange, 1.5)
  t.path([17, 19, 16, 24, 14, 26, 10 + f, 27, 7 + f, 25, 8 + f, 23, 10 + f, 23], cream)
  t.oval(17, 18, 4.4, 6, honey)
  t.oval(19, 19, 3, 4.4, cream)
  for (let i = 0; i < 3; i++) t.span(17, 20, 17 + i * 2, 0xfff3ab)
  t.oval(17, 10, 6.42, 6.5, orange)
  t.oval(18, 9, 6.3, 6, honey)
  t.oval(19, 8, 4.8, 4.7, cream)
  t.path([14, 6, 12, 4, 10, 7, 12, 10, 9, 12, 12, 15], red, 1)
  t.path([25, 12, 22, 12, 21, 13, 24, 14, 26, 13], honey, 1)
  t.span(24, 26, 12, cream)
  t.oval(27, 13, 1, 2, red)
  t.stamp(14, 1, ['y..y..y', 'yy.y.yy', 'yyyyyyy', '.yrrry.'], { y: honey, r: pink })
  eye(t, 19, 10, frame === 3)
  return t.outline()
}
const poses = [turtle, puff, dumbo, manta, shark, seahorse].flatMap((draw) => [0, 1, 2, 3].map(draw))
export const guestTiles = [
  ...poses,
  ...poses.map((tile) => {
    const reflected = new Tile(tile.w, tile.h)
    reflected.paste(tile, 0, 0, true)
    return reflected
  })
]
export function guestSprite(id: number, pose: number, mirror = false) {
  return id * 4 + pose + (mirror ? poses.length : 0)
}
