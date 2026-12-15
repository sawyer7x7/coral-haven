import { Tile, ink } from './pixels.ts'
import { firstWild, wildTiles } from './wildtiles.ts'

const cream = 0xfff5b7,
  white = 0xfffdeb,
  pink = 0xff7992,
  blush = 0xffabb1,
  shadow = 0x423773
const sea = 0x28cfa6,
  foam = 0xa0ffcc,
  light = 0xe5ffe0,
  green = 0x247893

function smile(t: Tile, x: number, y: number, pose: number) {
  for (const dx of [-4, 3]) {
    if (pose === 3) t.stamp(x + dx - 1, y, ['.x.', 'x.x'], { x: ink })
    else t.stamp(x + dx, y - 1, ['wx', 'xx', 'xx'], { x: ink, w: white })
    t.span(x + dx - 1, x + dx + 1, y + 2, pink)
  }
  t.stamp(x - 1, y + 1, ['x.x', '.x.'], { x: ink })
}
function snail(pose: number, coat: number) {
  const t = new Tile(30, 27)
  const [dark, shade, mid, hi] =
    coat === 2
      ? [0x9b3475, 0xe9448a, 0xff7c9a, 0xffeda3]
      : coat
        ? [0xbb5340, 0xf88539, 0xffc13c, 0xffeb78]
        : [0x573396, 0x9557db, 0xdb8cf6, 0xffbbeb]
  const hop = [0, 1, 0, -1][pose]
  // A spiral shell with a fat highlight.
  t.oval(10, 13, 8, 8, ink)
  t.oval(10, 13, 7.3, 7.3, dark)
  t.oval(10, 12, 7, 6.5, shade)
  t.oval(9.6, 11, 6.3, 5.5, mid)
  t.path([5, 15, 4, 13, 4, 10, 7, 7, 12, 7], hi)
  t.path(
    [
      16, 14, 16, 11, 13, 8, 9, 8, 6, 11, 6, 14, 9, 17, 12, 17, 14, 15, 14, 12, 12, 10, 9, 10, 8, 12, 8, 14, 10,
      15, 12, 14, 12, 12, 10, 12
    ],
    dark
  )
  t.path([8, 16, 11, 16, 13, 14, 13, 12], hi)
  t.span(7, 9, 7, white)
  t.span(5, 6, 8, white)
  t.pixel(4, 10, white)
  const top = 15 + hop
  t.path([19, top, 18, 8, 16, 6 + hop], ink, 1)
  t.path([24, top, 26, 8, 27, 6 + hop], ink, 1)
  for (const x of [16, 27]) {
    t.oval(x, 6 + hop, 1.55, 1.55, ink)
    t.oval(x, 6 + hop, 1, 1, foam)
  }
  t.poly([1, 21, 4, 19, 12, 19, 16, 16, 18, 16, 25, 19, 24, 22, 19, 24, 7, 24, 2, 22], green)
  t.poly([2, 21, 12, 19, 17, 17, 24, 19, 23, 22, 8, 23], sea)
  t.span(4, 17, 21, foam)
  t.span(7, 12, 20, light)
  t.oval(21, top + 1, 7.6, 6.3, ink)
  t.oval(21, top + 1, 6.6, 5.3, sea)
  t.oval(21, top, 6.1, 5.2, foam)
  t.oval(21, top - 2, 5, 3, light)
  t.span(18, 20, top - 4, white)
  smile(t, 21, top, pose)
  return t.outline()
}
function shrimp(pose: number, coat: number) {
  const t = new Tile(30, 26)
  const [dark, red, mid, hi] =
    coat === 2
      ? [0x147580, 0x45c568, 0xb9e85e, 0xffef87]
      : coat
        ? [0x3b3c8e, 0x585ae8, 0x639aff, 0xa2f6ff]
        : [0xad3267, 0xf44056, 0xff8957, 0xffb887]
  const p = [0, -1, 0, 1][pose]
  // Forked tail, alternating segments, moving legs and thin antennae.
  t.poly([7, 18, 2, 17, 1, 15, 1, 11 + p, 5, 12, 7, 14, 7, 9 + p, 10, 11, 10, 16], red)
  t.path([2, 12 + p, 3, 14, 6, 16], mid)
  t.path([7, 10 + p, 8, 13, 7, 15], hi)
  for (let i = 0; i < 4; i++) {
    const x = 10 + 3 * i
    const phase = i % 2 === 0 ? p : -p
    t.path([x, 17, x + 1, 20, x + 3 + phase, 22], ink, 1)
    t.path([x, 17, x + 1, 20, x + 3 + phase, 22], hi)
  }
  for (let i = 0; i < 4; i++) {
    const x = 8 + i * 2,
      y = 17 - i * 0.94
    t.oval(x, y, i * 0.45 + 2.5, 3 + i * 0.44, dark)
    t.oval(x, y - 1, i * 0.45 + 2, 2.5 + i * 0.43, i % 2 === 0 ? white : mid)
    t.span(x - 1, x, y - 3, hi)
  }
  t.path([21, 11, 20, 7, 17 + p, 3, 12 + p, 3], mid)
  t.path([24, 11, 24, 7, 26, 4 + p, 28, 3 + p], mid)
  t.oval(20, 14, 8.2, 6.85, dark)
  t.oval(20, 13, 8, 6.25, red)
  t.oval(21, 13, 7, 5.7, mid)
  t.oval(21, 14, 6.2, 4.7, hi)
  t.oval(21, 15, 5.6, 3.5, cream)
  t.path([14, 10, 17, 8, 21, 8], white)
  t.span(16, 18, 9, blush)
  for (const x of [17, 26]) {
    const y = 20 + p * (x === 17 ? 1 : -1)
    t.oval(x, y, 2.7, 2.17, dark)
    t.oval(x, y - 0.5, 2, 1.5, red)
    t.span(x - 1, x, y - 1, hi)
  }
  smile(t, 21, 13, pose)
  return t.outline()
}
function sponge(pose: number, coat: number) {
  const t = new Tile(30, 28)
  const [dark, shade, mid, hi, top] =
    coat === 2
      ? [0x6335a7, 0x7c6be2, 0x8698ff, 0x80edff, 0xf7f4fb]
      : coat
        ? [green, 0x25bd9b, 0x9ada56, 0xdaf987, light]
        : [0xa33d63, 0xef6451, 0xffa554, 0xffd975, cream]
  const wave = [0, 1, 0, -1][pose]
  t.oval(15, 23, 13.6, 3.1, shadow)
  t.oval(14, 22, 12.5, 2.6, 0x7771b4)
  for (const [x, y, w, d] of [
    [5, 12 + wave, 4, 4],
    [23, 9 - wave, 4, -2],
    [14, 6 + wave, 7, 1]
  ]) {
    t.line(x, y, x + d, 19, ink, w + 0.5)
    t.line(x, y, x + d, 19, dark, w)
    t.line(x, y, x + d, 18, shade, w - 0.5)
    t.line(x - 1, y, x + d - 1, 17, mid, w - 1.3)
    t.line(x - 2, y, x + d - 2, 15, hi, w * 0.42)
    t.oval(x, y, w + 0.54, w * 0.56, ink)
    t.oval(x, y, w, w * 0.46, hi)
    t.oval(x, y, w - 1.5, w * 0.36, dark)
    t.oval(x, y + 1, w - 2, w * 0.21, shade)
    t.span(x - w + 1, x - 1, y - 2, top)
  }
  t.oval(15, 17, 7.4, 5.9, mid)
  t.oval(15, 16, 6.9, 5, hi)
  smile(t, 15, 15, pose)
  for (const [x, y] of [
    [5, 17],
    [20, 12],
    [24, 14],
    [11, 21],
    [16, 10],
    [22, 20],
    [14, 22]
  ]) {
    t.pixel(x, y, shade)
    t.pixel(x + 1, y, top)
  }
  return t.outline()
}
export const firstHelper = firstWild + wildTiles.length
export const spriteNumber = (id: number, coat = 0, frame = 0) => id * 12 + coat * 4 + frame
export const helperTiles = [snail, shrimp, sponge].flatMap((draw) =>
  Array.from({ length: 12 }, (_, i) => draw(i % 4, i >> 2))
)
const crumb = new Tile(12, 12)
crumb.stamp(2, 3, ['...cc...', '..cyyc..', '.cwwyyc.', 'cyyygggc', '.cggggc.', '..cccc..'], {
  c: ink,
  y: 0xffb751,
  w: white,
  g: 0xdf6268
})
export const crumbTile = crumb
