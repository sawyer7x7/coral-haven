import { clamp, random } from './math.ts'
import { Tile, ink, tint } from './pixels.ts'
import { seascape } from './seaside.ts'
import type { Life } from './sunroom.ts'

const { round, sin } = Math
function stones(t: Tile, dark: number, x: number, y: number, size: number) {
  const lower = tint(0x555086, 0x242455, dark),
    middle = tint(0x9685ac, 0x383578, dark)
  const lit = tint(0xe3b9ad, 0x887ac2, dark)
  t.oval(x, y, size, size * 0.63, lower)
  t.oval(x - 1, y - 2, size - 1, size * 0.56, middle)
  t.span(x - 2, x + 2, y - round(size * 0.55), lit)
}

function crab(t: Tile, x: number, y: number, sleep: boolean) {
  const k = ink,
    c = 0xd8424d,
    r = 0xff735d,
    w = 0xfff3ac
  t.oval(x, y + 1, 7, 1, 0x8a527a)
  for (const side of [-1, 1]) {
    t.rect(x + side * 5 - 1, y - 1, 3, 2, k)
    t.path([x, y - 3, x + 6 * side, y - 3, x + side * 8, y - 6], k, 1)
    const u = x + side * 8
    t.oval(u, y - 7, 3, 3, k)
    t.oval(u, y - 7, 2, 2, r)
    t.rect(u, y - 10, 1, 3, k)
    t.pixel(u - 1, y - 8, w)
  }
  t.oval(x, y - 4, 6, 4, k)
  t.oval(x, y - 4, 5, 3, c)
  t.oval(x, y - 5, 4, 2, r)
  for (const dx of [-3, 3]) {
    t.oval(x + dx, y - 7, 2, 2, k)
    if (sleep) t.span(x + dx - 1, x + dx + 1, y - 7, r)
    else t.pixel(x + dx - 1, y - 8, 0xfffded)
    t.span(x + dx - 1, x + dx + 1, y - 4, 0xffafa0)
  }
  t.path([x - 1, y - 4, x, y - 3, x + 1, y - 4], k)
}
export const poolWidth = 176,
  poolHeight = 96
export function tidepool(t: Tile, m: Life) {
  const w = t.w,
    h = t.h
  const skyseat = { width: w, height: h, water: { x: 60, y: 0 }, desk: h + 22 }
  seascape(t, skyseat, m)
  const { time: s, night, rain } = m
  const dark = clamp(night + 0.37 * rain)
  const waterline = round(h - 10 - 21 * m.moon.height)
  const light = tint(0xfffac7, 0xf9daff, dark)
  const middle = tint(0x9be8e7, 0x8582d9, dark)
  // A fixed post on the beach makes the changing water line legible.
  const post = 104
  t.rect(post - 5, 52, 11, 42, ink)
  t.rect(post - 4, 53, 9, 37, 0xae5362)
  t.rect(post - 3, 53, 5, 37, 0xff7b61)
  for (let i = 0; i < 5; i++) {
    const y = 55 + i * 8
    t.rect(post - 4, y, 9, 4, 0xc4cadc)
    t.rect(post - 3, y, 5, 4, light)
    t.rect(post + 2, y + 1, 3, 1, 0x654269)
  }
  t.rect(post - 6, 50, 13, 4, ink)
  t.rect(post - 5, 51, 11, 2, 0x986385)
  const sand = tint(0xffdc8e, 0x8066a4, dark)
  const wet = tint(0xe89e61, 0x544b94, dark)
  for (let x = 0; x < w; x++) {
    const y = round(waterline + 1.53 * sin(x * 0.091 + s) + 0.74 * sin(x * 0.35 - s * 1.42))
    const c = t.get(x, y - 1)
    if (sin(x * 0.18 + s) > 0.12) t.pixel(x, y - 2, middle)
    t.pixel(x, y - 1, light)
    t.span(x, x, y, tint(c, light, 0.62))
    t.rect(x, y + 1, 1, 5, wet)
    t.rect(x, y + 5, 1, h - y, sand)
  }
  const rng = random(66)
  for (let i = 0; i < 117; i++) {
    const x = round(rng() * w),
      y = round(h - 2 - rng() * 27)
    if (y < waterline + 5) continue
    t.span(x, x + (i % 3 === 1 ? 2 : 0), y, i % 2 ? wet : tint(sand, light, 0.6))
  }
  for (const x of [-4, 9, 20, 31, 38, 147, 158, 173]) {
    stones(t, dark, x, 93 - (x % 7), 5 + Math.abs(x % 9))
  }
  for (const x of [6, 12, 166, 172]) {
    const y = 88 - ((x * 7) % 11)
    for (let d = 0; d < 4; d++) {
      const dx = x - 7 + d * 5,
        dy = y - 5 - (((x + d) * 11) % 13)
      t.line(x, y, dx, dy, ink, 2)
      t.line(x, y, dx, dy, tint(d % 2 ? 0x2da390 : 0x47cc8d, 0x165692, dark), 1)
      t.pixel(dx, dy, 0xaff485)
    }
  }
  const cx = round(50 + 4 * sin(s * 0.42))
  crab(t, cx, 91 + round(sin(s * 4)), night > 0.52 || sin(s * 2) > 0.989)
  t.oval(post, waterline + 2, 6, 1, wet)
  t.span(post - 5, post + 3, waterline + 1, light)
}
