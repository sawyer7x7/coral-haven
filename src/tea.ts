import { Tile, ink, snow } from './pixels.ts'
import type { Genome } from './genetics.ts'

export const flavors = ['Honey', 'Milk', 'Mint', 'Berries']
export const recipes = [
  { name: 'Sunny flan', mix: [0, 1] },
  { name: 'Leaf cookies', mix: [0, 2] },
  { name: 'Berry toast', mix: [0, 3] },
  { name: 'Mint float', mix: [1, 2] },
  { name: 'Cloud cake', mix: [1, 3] },
  { name: 'Jam parfait', mix: [2, 3] }
]
export function favoriteDish(g: Genome) {
  // Each of the six carried nature cards has a favorite. In the next
  // generation a parent's visible nature can become the hidden one.
  return g.nature[1]
}
export function recipeFor(a: number[]) {
  return a.length === 2 && a[0] !== a[1]
    ? recipes.findIndex((d) => d.mix.includes(a[0]) && d.mix.includes(a[1]))
    : -1
}

const sugar = 0xffedb4,
  vanilla = 0xffd476,
  honey = 0xffad40,
  amber = 0xdc6428,
  choc = 0x9d414a,
  brown = 0x743e60
const berry = 0xef365d,
  pink = 0xff83a5,
  light = 0xffbece
const ice = 0xcdf7ff,
  foam = 0x81e8fb,
  water = 0x5ca3de,
  blue = 0x3655a2,
  mint = 0x58ebb3,
  green = 0x1bad8d,
  dark = 0x246783
const white = 0xfffdf9
function leaf(t: Tile, x: number, y: number, d: number) {
  t.poly([x, y, x, y - 3, x + 2 * d, y - 5, x + 6 * d, y - 6, x + 6 * d, y - 3, x + 3 * d, y, x, y], dark)
  t.poly([x, y - 1, x + d, y - 4, x + 5 * d, y - 5, x + 5 * d, y - 3, x + 3 * d, y - 1], green)
  t.path([x, y - 1, x + d, y - 3, x + 5 * d, y - 5], mint)
  t.pixel(x + 4 * d, y - 5, 0xb2ff9f)
}
function apple(t: Tile, x: number, y: number) {
  t.oval(x, y, 3.7, 3.44, choc)
  t.oval(x, y - 1, 3.66, 3.1, berry)
  t.oval(x - 0.7, y - 1.7, 2.1, 1.7, pink)
  t.pixel(x - 1, y - 2, white)
  t.pixel(x + 2, y, sugar)
  t.pixel(x - 1, y + 1, sugar)
}
function milk() {
  const t = new Tile(22, 22)
  t.rect(6, 7, 11, 13, blue)
  t.rect(6, 6, 10, 13, water)
  t.rect(6, 6, 7, 13, foam)
  t.rect(6, 10, 7, 7, snow)
  t.rect(13, 10, 4, 7, ice)
  t.rect(6, 6, 7, 5, white)
  t.oval(9, 13, 2, 2, water)
  t.span(8, 10, 12, foam)
  t.poly([6, 6, 9, 3, 16, 3, 17, 6], ice)
  t.rect(9, 1, 7, 3, blue)
  t.span(9, 15, 1, foam)
  t.span(9, 13, 2, white)
  t.line(13, 6, 15, 4, water)
  return t.outline()
}
function honeypot() {
  const t = new Tile(22, 22)
  t.oval(10.5, 12, 8.2, 7.5, amber)
  t.oval(10.5, 11, 8, 6.6, honey)
  t.rect(5, 3, 12, 5, choc)
  t.rect(4, 2, 14, 3, amber)
  t.span(5, 16, 2, vanilla)
  t.span(5, 12, 2, white)
  t.rect(6, 6, 10, 3, vanilla)
  t.oval(7, 8, 2, 2, vanilla)
  t.oval(10.5, 12, 5, 4, sugar)
  t.stamp(8, 10, ['.h.h.', 'hhhhh', 'hrhrh', '.hhh.', '..r..'], { h: amber, r: choc })
  t.span(4, 6, 9, snow)
  t.pixel(4, 10, snow)
  return t.outline()
}
function berries() {
  const t = new Tile(22, 22)
  leaf(t, 9, 11, -1)
  leaf(t, 10, 9, 1)
  t.oval(11, 13, 5, 5.6, choc)
  t.oval(11, 12, 5.1, 5.6, berry)
  apple(t, 6, 14)
  apple(t, 15, 14)
  apple(t, 10, 10)
  return t.outline()
}
function mintleaves() {
  const t = new Tile(22, 22)
  t.line(10, 19, 13, 4, dark, 1)
  t.line(10, 19, 13, 5, green)
  leaf(t, 10, 17, -1)
  leaf(t, 11, 15, 1)
  leaf(t, 11, 11, -1)
  leaf(t, 12, 9, 1)
  return t.outline()
}
export const flavorArt = [honeypot(), milk(), mintleaves(), berries()]

function saucer(t: Tile) {
  t.oval(15.5, 25, 14, 4.65, blue)
  t.oval(15.5, 24, 14, 4.33, foam)
  t.oval(15.5, 24, 13.5, 3.04, white)
  t.oval(15.5, 24, 10, 2, water)
}
function smile(t: Tile, x: number, y: number) {
  t.stamp(x - 6, y, ['...i.....i...', '...i.....i...', '.pp..i.i..pp.', '......i......'], { i: ink, p: pink })
}
function flan() {
  const t = new Tile(32, 32)
  saucer(t)
  t.oval(16, 22, 10.8, 3.64, amber)
  t.poly([5, 22, 8, 11, 24, 11, 27, 22], honey)
  t.oval(16, 21, 10, 3.3, vanilla)
  t.poly([7, 21, 9, 12, 22, 12, 25, 21], vanilla)
  t.path([9, 16, 9, 19], sugar, 1.2)
  t.oval(16, 11, 8, 3.7, choc)
  t.oval(16, 10, 7.16, 2.68, amber)
  t.span(11, 15, 9, honey)
  t.line(19, 13, 19, 15, choc, 1)
  t.oval(16, 8, 4.1, 2.36, snow)
  apple(t, 16, 7)
  t.path([17, 4, 18, 2, 20, 1], choc)
  smile(t, 16, 17)
  return t.outline()
}
function cookies() {
  const t = new Tile(32, 32)
  saucer(t)
  function cookie(x: number, y: number) {
    t.oval(x, y, 9, 5.68, choc)
    t.oval(x, y - 2, 9.01, 4.7, honey)
    t.oval(x, y - 3, 8.8, 4.41, vanilla)
    for (const [u, v] of [
      [-4, -5],
      [6, -4],
      [2, -2],
      [-6, -2],
      [-1, 0],
      [0, -5]
    ])
      t.span(x + u, x + u + 1, y + v, brown)
  }
  cookie(20, 18)
  cookie(18, 14)
  cookie(14, 10)
  cookie(11, 21)
  leaf(t, 14, 9, 1)
  leaf(t, 14, 10, -1)
  t.oval(18, 19, 1, 1, berry)
  smile(t, 11, 18)
  return t.outline()
}
function toast() {
  const t = new Tile(32, 32)
  saucer(t)
  t.rect(6, 11, 20, 14, choc)
  t.rect(7, 9, 18, 15, amber)
  t.oval(11, 10, 7, 5, choc)
  t.oval(20, 10, 7, 5, choc)
  t.oval(15, 10, 11, 6, amber)
  t.rect(8, 10, 16, 13, vanilla)
  t.oval(16, 11, 10, 5, vanilla)
  t.rect(10, 11, 12, 11, sugar)
  t.oval(16, 11, 8, 4, sugar)
  t.oval(16, 13, 7, 5, berry)
  t.oval(15, 12, 6, 4, pink)
  t.span(12, 14, 10, snow)
  t.rect(16, 10, 4, 3, 0xffe352)
  smile(t, 16, 17)
  apple(t, 23, 8)
  leaf(t, 24, 8, 1)
  return t.outline()
}
function fountain(t: Tile, a: number, b: number, c: number) {
  t.oval(16, 28, 7.5, 2, blue)
  t.oval(16, 27, 7.5, 1.4, ice)
  t.rect(14, 21, 5, 7, water)
  t.rect(15, 21, 2, 7, ice)
  t.poly([5, 11, 27, 11, 23, 21, 19, 25, 13, 25, 9, 21], blue)
  t.poly([6, 11, 26, 11, 22, 21, 19, 24, 13, 24, 10, 21], water)
  t.poly([7, 11, 25, 11, 21, 21, 18, 23, 14, 23, 11, 21], a)
  t.poly([7, 12, 25, 12, 22, 17, 10, 19], b)
  t.oval(16, 11, 11, 3, ice)
  t.oval(16, 11, 10, 2, c)
  t.line(9, 13, 11, 18, snow)
  t.line(23, 14, 22, 16, snow)
  smile(t, 16, 17)
}
function soda() {
  const t = new Tile(32, 32)
  fountain(t, mint, green, ice)
  t.path([19, 12, 22, 3, 28, 2], berry, 1)
  t.span(25, 28, 2, white)
  t.oval(13, 8, 6.3, 5.6, sugar)
  t.oval(13, 7, 6.2, 5.04, snow)
  t.span(10, 13, 6, white)
  t.oval(18, 11, 3, 2, mint)
  leaf(t, 12, 10, -1)
  return t.outline()
}
function cake() {
  const t = new Tile(32, 32)
  saucer(t)
  t.rect(5, 13, 22, 11, amber)
  t.rect(6, 12, 20, 11, vanilla)
  t.rect(6, 18, 20, 3, snow)
  t.span(7, 24, 18, berry)
  t.oval(16, 14, 10.8, 2.5, light)
  t.rect(6, 10, 20, 6, light)
  t.rect(6, 11, 20, 5, snow)
  t.oval(16, 11, 10.5, 3.6, white)
  for (const x of [8, 15, 23]) t.oval(x, 13, 2, 3, white)
  apple(t, 11, 8)
  apple(t, 21, 8)
  t.oval(16, 9, 3, 3, snow)
  apple(t, 16, 6)
  smile(t, 16, 13)
  return t.outline()
}
function parfait() {
  const t = new Tile(32, 32)
  fountain(t, pink, white, berry)
  t.oval(16, 10, 8.5, 3.7, light)
  t.oval(18, 8, 6, 3.9, snow)
  t.oval(20, 8, 4.8, 3, mint)
  t.oval(13, 10, 4, 3, honey)
  leaf(t, 18, 8, 1)
  apple(t, 12, 8)
  apple(t, 17, 9)
  return t.outline()
}
export const dishes = [flan(), cookies(), toast(), soda(), cake(), parfait()]
