import { Tile, ink, snow, tint } from './pixels.ts'
import { coralColors } from './garden.ts'

const cream = 0xffecb8,
  amber = 0xde7437,
  wood = 0x995150,
  brown = 0x703556
const berry = 0xd53464,
  pink = 0xff677a,
  peach = 0xffb693,
  light = 0xffceec,
  gold = 0xffbf38
const lilac = 0xa47cf9,
  purple = 0x573fa4,
  midnight = 0x364277
const pale = 0xa4f6ff,
  sea = 0x48b8ed,
  wave = 0x4362cf,
  green = 0x55edaf,
  teal = 0x147787
const palette = {
  x: ink,
  w: snow,
  c: cream,
  l: light,
  p: pink,
  g: gold,
  t: teal,
  f: green,
  d: sea,
  s: pale,
  a: amber,
  b: wood,
  n: midnight
}
function sand() {
  const t = new Tile(32, 32)
  t.oval(15, 26, 13.8, 3.72, wood)
  t.oval(15, 25, 14, 3.4, peach)
  t.oval(15, 24, 13.6, 2.5, cream)
  t.span(2, 5, 25, snow)
  t.span(24, 27, 25, snow)
  for (const x of [4, 26]) {
    for (let i = 0; i < 3; i++) {
      t.line(x, 24, x - 2 + 2 * i, 20 - (i % 2) * 2, teal, 1)
      t.line(x, 24, x - 2 + 2 * i, 20 - (i % 2) * 2, green)
    }
  }
  return t
}
function star(t: Tile, x: number, y: number) {
  t.stamp(
    x - 4,
    y - 4,
    ['....g....', '...gcg...', '...gcg...', 'gggcgcggg', '.gcgwgcg.', '..ggggg..', '..ggggg..', '..g...g..'],
    palette
  )
}
function lamp(lit: boolean) {
  const t = sand()
  t.oval(14, 25, 7, 2.29, teal)
  t.oval(14, 24, 6, 1.94, green)
  t.path([11, 24, 9, 14, 9, 8, 12, 5, 16, 5, 19, 8, 19, 10], midnight, 2)
  t.path([11, 22, 9, 13, 10, 8, 13, 5, 16, 5, 19, 9], green, 1)
  t.path([10, 17, 9, 11, 10, 8, 13, 5], 0xe9ffa5)
  t.oval(20, 16, 6.31, 7.12, midnight)
  t.oval(20, 16, 5.44, 6.25, lit ? amber : wave)
  t.oval(20, 15, 4.63, 5.46, lit ? gold : sea)
  t.oval(19, 15, 3.6, 4.96, lit ? cream : pale)
  t.oval(20, 21, 4, 1.4, midnight)
  t.span(18, 21, 21, teal)
  t.oval(20, 10, 6.6, 2.43, teal)
  t.oval(20, 9, 5.8, 2.1, green)
  t.pixel(20, 6, gold)
  t.rect(19, 7, 3, 3, gold)
  t.span(17, 19, 8, snow)
  t.stamp(17, 14, ['.x...x.', '.x...x.', '...x...'], palette)
  t.span(16, 17, 17, peach)
  t.span(22, 23, 17, peach)
  return t.outline()
}
function postbox(lit: boolean) {
  const t = sand()
  t.rect(12, 16, 6, 11, brown)
  t.rect(13, 18, 3, 8, wood)
  t.rect(13, 18, 1, 6, peach)
  t.oval(11, 10, 6.5, 6.35, ink)
  t.rect(4, 10, 23, 10, ink)
  t.rect(10, 4, 11, 14, ink)
  t.oval(20, 10, 6.5, 6.35, ink)
  t.rect(10, 5, 11, 13, berry)
  t.oval(20, 10, 5.4, 5.5, pink)
  t.rect(5, 10, 21, 9, berry)
  t.rect(11, 5, 10, 9, pink)
  t.rect(10, 6, 11, 2, peach)
  t.oval(11, 10, 5.5, 5.43, ink)
  t.rect(5, 10, 12, 8, ink)
  t.oval(11, 10, 4.45, 4.48, lit ? gold : midnight)
  t.rect(7, 10, 9, 7, lit ? amber : purple)
  t.stamp(
    6,
    11,
    [
      'xxxxxxxxxxx',
      'xwcccccccwx',
      'xcwwcccwwcx',
      'xccwwwwwccx',
      'xcwppgppwcx',
      'xwc.ppp.cwx',
      'xccccpccccx',
      'xxxxxxxxxxx'
    ],
    palette
  )
  t.rect(19, 5, 2, 10, midnight)
  t.rect(19, 2, 8, 5, ink)
  t.rect(20, 3, 6, 3, gold)
  t.rect(20, 3, 4, 1, cream)
  t.oval(20, 13, 1.6, 1.6, gold)
  t.stamp(
    16,
    22,
    [
      '.....x...x',
      '......x.x.',
      '..xxx.x.x.',
      '.xpgpxccc.',
      'xplgpxcxcx',
      'xppppxcxcx',
      'xccccccccx',
      '.xxxxxxxx.'
    ],
    palette
  )
  return t.outline()
}
function bell(lit: boolean) {
  const t = new Tile(32, 32)
  t.oval(15.5, 5, 2.76, 3.49, gold)
  t.oval(15.5, 5, 1.55, 2.04, ink)
  t.oval(15.5, 13, 8.48, 7.45, wave)
  t.rect(7, 13, 18, 6, wave)
  t.oval(15.5, 18, 10.25, 2.6, midnight)
  t.oval(15, 12.5, 7.6, 6.7, lit ? light : pale)
  t.rect(8, 12, 15, 5, lit ? lilac : sea)
  t.oval(10, 12, 1.36, 3.4, snow)
  t.span(12, 14, 8, snow)
  t.oval(15.5, 18, 9.74, 1.99, lit ? light : pale)
  t.oval(15.5, 19, 8.4, 1.05, purple)
  t.span(7, 24, 16, gold)
  t.span(7, 24, 17, cream)
  t.rect(15, 19, 2, 6, gold)
  star(t, 16, 26)
  t.stamp(13, 10, ['.x...x.', '.x.x.x.', 'p.....p'], palette)
  t.oval(16, 6, 4, 1.26, berry)
  t.span(13, 18, 5, pink)
  return t.outline()
}
function inn(lit: boolean) {
  const t = sand()
  t.rect(6, 9, 20, 16, brown)
  t.rect(7, 9, 18, 15, amber)
  t.rect(8, 10, 15, 14, cream)
  t.oval(15.5, 19, 4.7, 5.3, ink)
  t.rect(11, 19, 10, 6, ink)
  t.oval(15.5, 20, 3.6, 4.8, midnight)
  t.rect(12, 19, 8, 5, teal)
  t.rect(13, 17, 5, 6, green)
  t.pixel(18, 21, snow)
  t.span(11, 20, 25, amber)
  for (const x of [7, 21]) {
    t.rect(x, 15, 4, 7, brown)
    t.rect(x + 1, 16, 2, 5, lit ? gold : wave)
    t.rect(x + 1, 16, 1, 4, lit ? cream : pale)
    t.span(x, x + 3, 18, wood)
  }
  t.oval(15, 11, 13.7, 4.3, brown)
  t.oval(15, 10, 13.87, 4.14, berry)
  t.oval(15, 9, 12, 6.74, berry)
  t.oval(14, 8, 11, 5.84, pink)
  t.oval(14, 5, 7, 2.69, peach)
  t.span(12, 15, 3, snow)
  for (const [x, y] of [
    [6, 10],
    [10, 6],
    [15, 10],
    [20, 6],
    [24, 10]
  ]) {
    t.oval(x, y, 2.5, 2.13, cream)
    t.span(x - 1, x, y - 1, snow)
  }
  t.path([7, 13, 15, 14, 23, 13], light)
  return t.outline()
}
function bookcase(lit: boolean) {
  const t = sand()
  t.rect(4, 8, 23, 18, brown)
  t.rect(5, 9, 21, 15, wood)
  t.rect(7, 10, 17, 14, midnight)
  for (let j = 0; j < 2; j++) {
    const y = j ? 23 : 16
    for (let i = 0; i < 5; i++) {
      if (j && i >= 2) break
      const x = 8 + i * 3,
        h = 4 + ((i * 3 + 2 * j) % 4)
      t.rect(x, y - h, 2, h, [pink, gold, green, lilac, peach][(i + 2 * j) % 5])
      t.span(x, x + 1, y - 2, cream)
    }
    t.span(5, 25, y, peach)
    t.span(7, 25, y + 1, wood)
  }
  t.rect(3, 7, 25, 3, brown)
  t.span(4, 26, 7, peach)
  t.span(4, 22, 8, amber)
  t.oval(17, 5, 2.99, 3.22, lit ? gold : purple)
  t.oval(17, 5, 2.3, 2.46, lit ? snow : light)
  t.span(14, 20, 7, brown)
  t.stamp(6, 1, ['..xxx..', 'xxfgfx.', 'xfffffx', '..tft..', 'xpppppx', '.xpppx.', '..xxx..'], palette)
  t.stamp(14, 17, ['..xx..xx..', '.xppxxppx.', 'xppppppppx', 'xppxxxxxpx', 'xppxscscxx', '.xxcccccxx'], palette)
  return t.outline()
}
function swing(lit: boolean) {
  const t = new Tile(32, 32)
  for (const x of [7, 24]) {
    t.line(x, 7, x, 25, amber, 1)
    t.line(x, 7, x, 25, cream)
  }
  const body = lit ? lilac : sea,
    top = lit ? light : pale
  t.oval(15, 9, 13.6, 3.48, body)
  for (const [x, y, r] of [
    [8, 7, 4.3],
    [15, 6, 6.4],
    [21, 7, 4.9],
    [26, 8, 2.7]
  ]) {
    t.oval(x, y, r, r * 0.8, top)
    t.oval(x, y - 1, r - 1, r * 0.5, snow)
  }
  t.span(3, 26, 9, top)
  t.oval(15.5, 26, 12.25, 2.7, brown)
  t.oval(15.5, 25, 12.4, 2.2, peach)
  t.span(7, 24, 24, cream)
  t.poly([15, 12, 18, 16, 23, 17, 20, 21, 21, 25, 15, 23, 10, 25, 11, 20, 8, 17, 13, 16], amber)
  t.poly([15, 12, 18, 16, 22, 17, 19, 20, 19, 23, 15, 21, 11, 23, 12, 19, 8, 17, 13, 16], gold)
  t.path([11, 17, 13, 17, 15, 14], cream)
  t.stamp(
    12,
    18,
    lit ? ['.......', 'xx...xx', '...x...', 'p.....p'] : ['.x...x.', '.x...x.', '...x...', 'p.....p'],
    palette
  )
  return t.outline()
}
export const crafts = [lamp, postbox, bell, inn, bookcase, swing]

const plantArt = new Map<number, Tile>()
export function sprig(site: number, color: number) {
  const key = site * 10 + color
  if (plantArt.has(key)) return plantArt.get(key)!
  const [, stem, glow] = coralColors[color]
  const pale = tint(stem, glow, 0.52),
    dark = tint(stem, ink, 0.46)
  const t = sand()
  for (const [x, y] of [
    [10, 16],
    [24, 13],
    [6, 11],
    [15, 6],
    [20, 7],
    [11, 5],
    [26, 18]
  ]) {
    if (site === 0) {
      t.path([15, 24, 15, 21, x, 16, x, y], dark, 1.4)
      t.path([15, 23, 15, 20, x, 15, x, y], stem, 0.91)
      t.path([x, y + 6, x - 3, y + 5, x - 3, y + 2], stem, 1)
      t.path([x - 2, y + 2, x - 2, y + 4, x, y + 5, x, y + 8], pale)
      t.line(x, y + 3, x, y, glow, 1)
      t.pixel(x, y, snow)
    }
    if (site === 1) {
      t.path([15, 25, x, 19, x, y], dark, 1.5)
      t.path([15, 24, x - 1, 19, x - 1, y], pale)
      t.oval(x, y + 3, 4.25, 3.23, stem)
      t.oval(x, y + 1, 4.07, 3.46, glow)
      t.oval(x, y + 1, 2.04, 1.37, stem)
      t.span(x - 2, x - 1, y - 1, snow)
    }
    if (site === 2) {
      t.oval(x, y * 0.5 + 13, 3.35, 12.5 - y * 0.5, dark)
      t.oval(x - 0.5, y * 0.5 + 13, 2.74, 12 - y * 0.5, stem)
      t.line(x - 2, y + 2, x - 2, 22, pale)
      t.oval(x, y + 2, 3.2, 2.5, glow)
      t.oval(x, y + 2, 1.5, 1.2, stem)
      t.span(x - 1, x + 1, y, snow)
    }
  }
  t.oval(16, 24, 10, 1.35, stem)
  plantArt.set(key, t.outline())
  return t
}
