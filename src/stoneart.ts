import { Tile, ink } from './pixels.ts'
import { firstHelper, helperTiles } from './helpart.ts'
const cream = 0xfff7d8,
  white = 0xfffcef,
  rose = 0xf3628c,
  blush = 0xffa6a3,
  berry = 0xab406d,
  plum = 0x5e3679,
  gold = 0xffb648

function face(t: Tile, cx = 14, cy = 16) {
  for (const x of [cx - 4, cx + 3]) {
    t.stamp(x, cy - 1, ['wx', 'xx', 'xx'], { w: white, x: ink })
    t.span(x - 1, x + 2, cy + 2, rose)
    t.span(x, x + 1, cy + 2, blush)
  }
  t.stamp(cx - 1, cy + 1, ['x..x', '.xx.'], { x: ink })
}
function hole(t: Tile, mid: number, light: number) {
  t.span(12, 17, 6, mid)
  t.span(11, 18, 7, light)
  t.span(12, 17, 8, mid)
  t.span(13, 16, 7, ink)
}
function whale() {
  const t = new Tile(30, 30)
  const dark = 0x3048ae,
    blue = 0x4090ef,
    cyan = 0x64deff,
    frost = 0xb4ffff
  t.poly(
    [17, 15, 21, 14, 24, 12, 25, 8, 24, 5, 19, 5, 20, 9, 24, 11, 26, 6, 29, 5, 28, 11, 27, 15, 24, 19, 19, 20],
    dark
  )
  t.path([20, 6, 23, 6, 25, 9, 22, 8], cyan, 1)
  t.path([25, 10, 28, 7, 27, 10, 24, 14], blue, 1)
  t.path([21, 5, 23, 5, 24, 7], frost)
  t.span(26, 28, 6, frost)
  t.oval(13, 16, 11.5, 9.6, dark)
  t.oval(13, 15, 11.4, 9, blue)
  t.oval(13, 14, 10.7, 7.6, cyan)
  t.oval(13, 20, 9.5, 4.5, frost)
  t.oval(13, 20, 8, 3.5, white)
  t.path([5, 13, 7, 10, 11, 9], frost, 1)
  t.span(7, 10, 10, white)
  t.pixel(5, 13, white)
  t.path([19, 9, 22, 13], blue)
  face(t, 12, 16)
  t.oval(21, 20, 3.7, 2.5, dark)
  t.oval(20, 19, 3.5, 2, blue)
  t.span(18, 20, 18, cyan)
  hole(t, blue, frost)
  return t.outline()
}
function peach() {
  const t = new Tile(30, 30)
  t.poly([14, 11, 11, 5, 6, 3, 2, 3, 5, 7, 9, 10], 0x177889)
  t.poly([13, 9, 9, 4, 4, 3, 7, 7], 0x90da6c)
  t.path([5, 4, 8, 5, 11, 8], 0xfffcac)
  t.poly([16, 10, 19, 4, 26, 3, 25, 7, 19, 11], 0x0b8083)
  t.poly([17, 9, 20, 5, 26, 3, 22, 8], 0x42eb99)
  t.span(21, 24, 5, 0xc1f887)
  for (const x of [11, 18]) {
    t.oval(x, 16, 8, 9, berry)
    t.oval(x, 15.5, 8, 8.3, rose)
    t.oval(x, 14, 7, 6.7, blush)
    t.oval(x, 13, 6, 4.9, 0xffd498)
  }
  t.oval(14.5, 22, 6.8, 4.2, berry)
  t.oval(14.5, 20, 7.5, 5, rose)
  t.oval(14.5, 17, 8.5, 6, blush)
  t.oval(14.5, 15, 8.5, 6, 0xffd498)
  t.stamp(5, 9, ['...ww', '.www.', 'ww...', 'w...w'], { w: white })
  t.span(20, 22, 10, cream)
  t.path([16, 8, 15, 10, 15, 12], 0xffaa89)
  face(t, 14, 16)
  t.span(12, 17, 22, 0xffc284)
  hole(t, rose, 0xfff5a7)
  return t.outline()
}
function pot() {
  const t = new Tile(30, 30)
  const purple = 0x9752d4,
    lilac = 0xde90e9,
    bloom = 0xffc5f7
  t.oval(22, 16, 6.9, 6.8, plum)
  t.oval(22, 15, 6.4, 5.4, gold)
  t.oval(22, 15, 4, 3.6, ink)
  t.oval(22, 15, 3.4, 2.9, 0)
  t.span(21, 25, 10, cream)
  t.poly([10, 14, 8, 13, 5, 10, 1, 10, 3, 13, 4, 18, 10, 22], purple)
  t.path([8, 15, 5, 13, 4, 11], lilac, 1)
  t.span(1, 6, 10, gold)
  t.span(2, 5, 9, cream)
  t.oval(14.5, 24, 6.8, 2.2, plum)
  t.span(9, 20, 25, gold)
  t.oval(14.5, 17, 9.4, 8, plum)
  t.oval(14.5, 16, 9.4, 7.8, purple)
  t.oval(14.5, 16, 8.4, 6.7, lilac)
  t.oval(14.5, 15, 8, 5.7, bloom)
  t.path([8, 15, 9, 13, 10, 13], white)
  face(t, 14, 16)
  t.span(7, 22, 11, plum)
  t.oval(14.5, 10, 7.5, 1.6, gold)
  t.oval(14.5, 8, 5.5, 3.1, purple)
  t.span(9, 20, 10, cream)
  t.span(10, 13, 8, bloom)
  hole(t, 0xe46959, 0xffe091)
  return t.outline()
}
export const firstStone = firstHelper + helperTiles.length + 1
export const stoneArt = [whale(), peach(), pot()]
