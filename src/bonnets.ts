import { Tile, ink, snow } from './pixels.ts'

// One little keepsake for each island. The same sprite is used on the
// reef, on baby portraits, in the island guide and on the travel print.
const cherry = 0xcb2358,
  rouge = 0xf94a65,
  peach = 0xff917c,
  blush = 0xffa3bb
const honey = 0xffbb33,
  toast = 0xe77730,
  butter = 0xffea74,
  milk = 0xffffff
const blue = 0x4a70da,
  sky = 0x6ae2ff,
  ice = 0xc2ffff,
  plum = 0x7140ae,
  violet = 0xba84ff
const green = 0x139668,
  grass = 0x60e87e,
  leaf = 0xd0f77b,
  brown = 0x682f55,
  pink = 0xff72ad
const cap = () => new Tile(23, 23)
function smile(t: Tile, x: number, y: number) {
  for (const side of [-1, 1]) {
    const ex = x + side * 4
    t.rect(ex - 1, y - 1, 2, 3, ink)
    t.pixel(ex - 1, y - 1, milk)
    t.span(ex + side - 1, ex + side, y + 2, pink)
  }
  t.stamp(x - 1, y + 1, ['x.x', '.x.'], { x: ink })
}
function crab() {
  const t = cap()
  for (const d of [-1, 1]) {
    const x = 11 + 8 * d
    t.line(x, 10, 11 + 5 * d, 14, cherry, 1)
    for (const j of [-1, 1]) t.line(11 + 4 * d, 14 + j, 11 + 6 * d, 16 + j, rouge)
    t.poly([x - 2 * d, 8, x - 2 * d, 5, x, 7, x + d, 4, x + 2 * d, 6, x + 2 * d, 9, x, 10], cherry)
    t.path([x - d, 6, x - d, 8, x + d, 8, x + d, 5], peach)
    t.span(x - 1, x + 1, 9, rouge)
  }
  t.oval(11, 13, 6.2, 4.2, cherry)
  t.oval(11, 12, 6.1, 4.4, rouge)
  t.oval(11, 12, 5.5, 3.6, peach)
  t.oval(10, 10, 3, 1, snow)
  for (const x of [8, 14]) {
    t.oval(x, 8, 2.1, 2.4, cherry)
    t.oval(x, 8, 1.8, 2.2, rouge)
    t.rect(x - 1, 7, 2, 3, ink)
    t.pixel(x - 1, 7, milk)
    t.span(x - 1, x + 1, 12, rouge)
  }
  t.stamp(9, 12, ['x...x', '.xxx.'], { x: ink })
  return t.outline()
}
function lotus() {
  const t = cap()
  for (const side of [-1, 1]) {
    const x = 11 + side * 5
    t.oval(x, 16, 5, 2.9, green)
    t.oval(x, 15, 5, 2, grass)
    t.oval(x, 14, 3, 1, leaf)
    t.poly([11, 14, x, 5, x + side, 8, x + side * 4, 7, x + side * 2, 12, x, 15], cherry)
    t.poly([11, 14, x, 7, x, 10, x + side * 2, 9, x, 14], pink)
    t.line(x + side, 10, x, 13, blush)
  }
  t.poly([11, 3, 15, 10, 14, 14, 11, 16, 8, 14, 7, 10], cherry)
  t.poly([11, 4, 14, 10, 13, 14, 11, 15, 9, 14, 8, 10], blush)
  t.poly([11, 6, 13, 11, 11, 14, 9, 10], snow)
  for (const side of [-1, 1]) {
    const x = 11 + side * 8
    t.poly([11, 15, x, 10, x, 14, x - side * 2, 16], cherry)
    t.poly([11, 15, x - side, 12, x - side, 14, x - 2 * side, 15], blush)
  }
  t.oval(11, 15, 2, 2, honey)
  t.pixel(10, 14, snow)
  t.pixel(11, 14, butter)
  return t.outline()
}
function cherries() {
  const t = cap()
  t.path([5, 14, 10, 6, 11, 5, 16, 13], brown, 1)
  t.path([5, 14, 10, 6, 11, 5, 16, 13], green)
  t.poly([2, 4, 6, 3, 11, 5, 8, 8, 5, 8], green)
  t.poly([4, 4, 6, 4, 10, 5, 7, 7, 5, 7], grass)
  t.line(5, 4, 7, 5, leaf)
  for (const x of [6, 16]) {
    const y = x === 6 ? 14 : 15
    t.oval(x, y, 5.1, 5.1, ink)
    t.oval(x, y, 4.35, 4.35, cherry)
    t.oval(x - 1, y - 1, 3.4, 3.44, rouge)
    t.oval(x - 2, y - 2, 1.7, 1.3, blush)
    t.pixel(x - 2, y - 2, milk)
    t.span(x, x + 2, y + 3, pink)
  }
  t.stamp(11, 2, ['...bb...', '..bwwb..', 'bbwwwwbb', 'bwwwywwb', '.bwyoyb.', '.bwwyb..', '..bbb...'], {
    b: blue,
    w: ice,
    y: butter,
    o: toast
  })
  return t.outline()
}
function gems() {
  const t = cap()
  for (const d of [-1, 1]) {
    const x = 11 + 6 * d
    t.poly([x - 3 * d, 15, x - 2 * d, 10, x + 3 * d, 5, x + 3 * d, 11, x, 16], plum)
    t.poly([x - d, 13, x - d, 10, x + 2 * d, 7, x + 2 * d, 10], violet)
    t.line(x + d, 9, x - 1 * d, 12, blush)
  }
  t.poly([6, 11, 11, 2, 16, 11, 11, 17], blue)
  t.poly([8, 11, 11, 3, 15, 10, 11, 15], sky)
  t.poly([8, 10, 11, 4, 11, 11], milk)
  t.poly([11, 11, 14, 10, 11, 14], ice)
  t.line(9, 10, 11, 11, ice)
  t.rect(4, 14, 15, 4, toast)
  t.rect(4, 14, 15, 3, honey)
  t.span(5, 17, 14, butter)
  for (const x of [6, 11, 16]) {
    t.oval(x, 15, 2.15, 2.45, ink)
    t.oval(x, 15, 1.4, 1.6, x === 11 ? rouge : violet)
    t.pixel(x - 1, 14, milk)
  }
  return t.outline()
}
function bee() {
  const t = cap()
  for (const d of [-1, 1]) {
    const x = 11 + 7 * d
    t.oval(x, 10, 3.6, 3.3, blue)
    t.oval(x, 9, 3.1, 2.8, sky)
    t.oval(x, 9, 2.3, 1.9, snow)
    t.line(11 + d * 2, 8, 11 + d * 4, 4, ink)
    t.oval(11 + d * 4, 4, 1.2, 1.1, brown)
  }
  t.oval(11, 12, 7, 6, brown)
  t.oval(11, 12, 7, 4.7, honey)
  t.oval(11, 10, 6.5, 4.3, butter)
  t.span(6, 16, 15, brown)
  t.span(7, 15, 16, brown)
  t.span(9, 13, 17, honey)
  t.span(8, 14, 8, honey)
  t.span(9, 13, 7, snow)
  smile(t, 11, 11)
  return t.outline()
}
function saturn() {
  const t = cap()
  t.oval(11, 11, 7, 7, plum)
  t.oval(10.5, 10, 6.5, 6, blue)
  t.oval(10, 9, 5.6, 5.1, violet)
  t.line(7, 7, 12, 5, blush)
  t.pixel(8, 7, snow)
  t.line(7, 11, 14, 8, pink)
  t.line(13, 14, 16, 12, sky)
  t.path([5, 10, 1, 15, 2, 17, 8, 17, 18, 12, 21, 9, 21, 7, 18, 6], ink, 1)
  t.path([5, 10, 1, 15, 2, 17, 8, 17, 18, 12, 21, 9, 21, 7, 18, 6], honey)
  t.path([2, 16, 6, 16, 12, 14, 18, 11, 20, 9], snow)
  t.stamp(1, 2, ['..y..', '..y..', 'yywyy', '.ywy.', '..y..'], { y: butter, w: milk })
  t.pixel(18, 17, butter)
  t.pixel(18, 18, snow)
  return t.outline()
}
function bunny() {
  const t = cap()
  for (const d of [-1, 1]) {
    const x = 11 + 4 * d
    t.line(x, 9, x + d * 2, 3, blue, 2.35)
    t.line(x, 8, x + d * 2, 3, snow, 2.1)
    t.line(x, 8, x + d * 2, 4, blush, 1)
  }
  t.oval(11, 13, 8, 5.5, blue)
  t.oval(11, 12.5, 8, 5, sky)
  t.oval(11, 12, 7.7, 4.7, ice)
  t.oval(10, 11.5, 6.5, 4.1, snow)
  t.rect(5, 16, 13, 2, cherry)
  t.span(5, 17, 16, rouge)
  t.span(7, 14, 16, peach)
  t.rect(15, 16, 3, 3, cherry)
  t.pixel(16, 17, honey)
  smile(t, 11, 12)
  return t.outline()
}
function pinwheel() {
  const t = cap()
  t.rect(10, 10, 3, 7, brown)
  t.rect(11, 10, 1, 6, toast)
  const v = [
    [rouge, blush],
    [sky, blue],
    [honey, butter],
    [green, grass]
  ]
  for (let i = 0; i < 4; i++) {
    const d = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1]
    ][i]
    const pos = (x: number, y: number) => [11 + d[0] * x - d[1] * y, 9 + d[1] * x + d[0] * y]
    const coords = (p: number[]) => {
      const xy: number[] = []
      for (let j = 0; j < p.length; j += 2) xy.push(...pos(p[j], p[j + 1]))
      return xy
    }
    t.poly(coords([0, 0, 4, -5, 8, -5, 7, 0]), v[i][0])
    t.poly(coords([0, 0, 4, -4, 7, -4]), v[i][1])
  }
  t.oval(11, 9, 2.2, 2.1, ink)
  t.oval(11, 9, 1.6, 1.6, butter)
  t.pixel(10, 8, snow)
  t.oval(11, 17, 6.3, 2.4, plum)
  t.oval(11, 16, 6.2, 1.8, violet)
  t.span(7, 10, 15, blush)
  return t.outline()
}
function fox() {
  const t = cap()
  for (const d of [-1, 1]) {
    const x = 11 + 9 * d
    t.poly([x, 3, x, 12, x - 6 * d, 8], rouge)
    t.poly([x - d, 5, x - d, 11, x - 4 * d, 9], snow)
    t.line(x - d, 8, x - 3 * d, 10, blush)
  }
  t.oval(11, 12, 9, 6.6, peach)
  t.oval(11, 11, 9, 6.4, snow)
  t.oval(11, 8, 6, 2.8, milk)
  for (const d of [-1, 1]) {
    const x = 11 + 6 * d
    t.path([x - d * 3, 9, x - d, 7, x + d * 2, 8], rouge)
    t.poly([x + d * 2, 9, x - d * 2, 11, x - d * 3, 12, x, 12], cherry)
    t.line(x - d, 11, x + d, 10, ink)
    t.line(x, 14, x + 2 * d, 13, rouge)
  }
  t.stamp(9, 6, ['..r..', '.ror.', '..p..'], { r: rouge, o: honey, p: cherry })
  t.stamp(9, 13, ['.xxx.', '..x..', '.x.x.'], { x: ink })
  return t.outline()
}
function duck() {
  const t = cap()
  t.poly([6, 11, 18, 13, 21, 10, 20, 15, 17, 17, 11, 18, 6, 16], toast)
  t.oval(12, 14, 8.3, 3.8, honey)
  t.oval(9, 9, 6.8, 6.5, toast)
  t.oval(9, 9, 6.7, 6.1, honey)
  t.oval(9, 8, 6.2, 5.4, butter)
  t.oval(9, 5, 3, 1.4, snow)
  t.oval(12, 3, 1, 2, honey)
  t.rect(5, 7, 2, 3, ink)
  t.pixel(5, 7, milk)
  t.oval(9, 11, 1.8, 1.2, peach)
  t.rect(1, 10, 6, 3, cherry)
  t.rect(1, 10, 5, 2, toast)
  t.span(2, 4, 10, peach)
  t.oval(15, 14, 4, 2.7, toast)
  t.oval(15, 13, 4, 2.3, butter)
  t.span(15, 18, 12, snow)
  t.line(7, 15, 9, 17, snow)
  return t.outline()
}
export const souvenirArt = [
  crab(),
  lotus(),
  cherries(),
  gems(),
  bee(),
  saturn(),
  bunny(),
  pinwheel(),
  fox(),
  duck()
]
