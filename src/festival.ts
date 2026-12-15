// An evening lantern market. The kites have stitched scales, tapering
// tails and a travelling ripple. Blossoms of light arc out and drift down.
import { Tile, tint } from './pixels.ts'
import { random, TAU } from './math.ts'
const { round, floor, sin, cos, abs } = Math
const gold = 0xffde80,
  lemon = 0xffefb0,
  ember = 0xffac5f
const plum = 0x43245f,
  wine = 0x772956,
  shade = 0x592264,
  silk = 0xc03559,
  red = 0xf9535b
const blush = 0xff997a,
  melon = 0xff7655,
  jade = 0x319c9b,
  pink = 0xe8578f
function lantern(t: Tile, x: number, y: number, r: number, c: number) {
  t.rect(x, y + r, 1, 4, melon)
  t.rect(x - 1, y + r + 3, 3, 2, red)
  t.oval(x, y, r + 1, r + 2, wine)
  t.oval(x, y, r, r + 1, c)
  t.oval(x, y, r * 0.66, r + 1, c === red ? melon : gold)
  t.oval(x, y, r * 0.38, r, c === red ? ember : lemon)
  for (const a of [-1, 1]) t.rect(x - r * 0.55, y + a * (r + 1), r + 2, 1, plum)
}
function stall(t: Tile, x: number, y: number, w: number, h: number, id: number) {
  const roof = y - h,
    c = [red, pink, jade][id]
  t.rect(x - w + 3, roof, 2 * w - 5, h, plum)
  t.rect(x - w + 6, roof, 2 * w - 11, h - 7, wine)
  t.rect(x - w + 7, roof + 2, 2 * w - 13, h - 17, 0xf78968)
  for (let j = 0; j < 6; j++) t.rect(x - w + 7, roof + 8 + j, 2 * w - 13, 1, tint(0xf78968, 0xffbb75, j / 6))
  for (let u = -w + 4; u < w - 3; u += 2 * w - 8) {
    t.rect(x + u - 1, roof - 7, 3, h + 7, silk)
    t.rect(x + u - 1, roof, 1, h, blush)
  }
  t.rect(x - w + 4, y - 11, 2 * w - 7, 10, c)
  for (let u = 6; u < w * 2 - 5; u += 6) t.rect(x - w + u, y - 9, 2, 6, silk)
  t.rect(x - w + 1, y - 14, 2 * w - 1, 3, plum)
  t.rect(x - w + 2, y - 14, 2 * w - 3, 1, blush)
  t.rect(x - w, y - 2, 2 * w, 5, plum)
  vendor(t, x, y, id)
  // Rice dumplings, paper fans and flower cones on the three counters.
  for (let i = -w + 10; i < w - 6; i += 7) {
    const a = x + i,
      b = y - 16
    if (id === 0) {
      t.rect(a, b - 4, 1, 6, wine)
      t.oval(a, b, 1.4, 1.4, jade)
      t.oval(a, b - 2, 1.4, 1.4, lemon)
      t.oval(a, b - 4, 1.4, 1.4, pink)
    } else if (id === 1) {
      t.oval(a, b - 4, 3, 2, red)
      t.path([a - 2, b - 4, a, b + 1, a + 2, b - 4], wine)
      t.rect(a, b - 5, 1, 6, gold)
    } else {
      t.oval(a, b - 2, 3, 3, pink)
      t.oval(a + 2, b - 3, 1, 1, lemon)
      t.rect(a - 2, b, 5, 2, plum)
    }
  }
  t.poly(
    [
      x - w - 4,
      roof,
      x - w * 0.7,
      roof - 4,
      x - w * 0.45,
      roof - 14,
      x + w * 0.52,
      roof - 14,
      x + w * 0.72,
      roof - 4,
      x + w + 4,
      roof
    ],
    shade
  )
  t.poly(
    [
      x - w - 2,
      roof,
      x - w * 0.64,
      roof - 5,
      x - w * 0.4,
      roof - 13,
      x + w * 0.39,
      roof - 13,
      x + w * 0.64,
      roof - 5,
      x + w,
      roof
    ],
    c
  )
  for (let j = -1; j <= 1; j++) t.line(x + j * 8, roof - 13, x + j * 13, roof - 2, id === 2 ? 0x62cac3 : blush)
  t.path([x - w - 4, roof - 3, x - w * 0.77, roof - 1, x + w * 0.78, roof - 1, x + w + 4, roof - 3], plum, 2)
  t.path([x - w - 4, roof - 4, x - w * 0.77, roof - 2, x + w * 0.78, roof - 2, x + w + 4, roof - 4], blush)
  t.rect(x - w * 0.52, roof - 15, round(w * 1.04), 2, plum)
  for (let i = 0; i < 5; i++) {
    const d = floor((2 * w - 6) / 5)
    const u = x - w + 4 + d * i
    t.rect(u, roof + 1, d - 1, 7, c)
    t.rect(u, roof + 6, d - 1, 1, gold)
    t.rect(u + 2, roof + 3, d - 5, 2, lemon)
  }
  for (const j of [-1, 1]) {
    t.rect(x + j * (w + 1), roof, 1, 6, plum)
    lantern(t, x + j * (w + 1), roof + 9, 4, id === 1 ? ember : red)
  }
}
function bridge(t: Tile) {
  for (let x = 109; x < 371; x++) {
    const u = x - 240
    const y = round(136 + u * u * 0.002)
    const b = round(145 + u * u * 0.0029)
    t.rect(x, y, 1, b - y, plum)
    t.rect(x, y, 1, b - y - 4, shade)
    t.rect(x, y, 1, 3, wine)
    t.pixel(x, y, melon)
    t.pixel(x, b - 5, silk)
    if (u % 5 === 0) t.rect(x, y - 8, 1, 9, silk)
    if (u % 20 === 0) {
      t.rect(x - 1, y - 15, 3, 17, wine)
      t.rect(x, y - 15, 1, 15, red)
      t.rect(x - 2, y - 16, 5, 3, wine)
      t.oval(x, y - 17, 1, 1, gold)
    }
    t.pixel(x, y - 8, red)
    t.rect(x, y - 12, 1, 3, wine)
    t.pixel(x, y - 12, red)
  }
  for (const u of [177, 303]) {
    t.rect(u - 3, 153, 7, 36, plum)
    t.rect(u - 2, 155, 2, 34, silk)
    t.rect(u - 5, 183, 11, 5, shade)
    t.rect(u - 5, 158, 11, 3, plum)
  }
}
function lights(t: Tile, left: number, right: number, h: number, dip: number) {
  for (let i = left; i <= right; i++) {
    const v = round(h + sin((Math.PI * (i - left)) / (right - left)) * dip)
    t.pixel(i, v, shade)
    if ((i - left) % 26 === 13) {
      t.rect(i, v, 1, 7, shade)
      lantern(t, i, v + 10, 4, (i - left) % 52 === 13 ? red : ember)
    } else if ((i - left) % 13 === 0) t.rect(i - 1, v, 2, 2, lemon)
  }
}
export function lanternFair(t: Tile) {
  const rng = random(111)
  // A luminous evening horizon above a violet river.
  for (let y = 0; y < 168; y++) {
    const c = y < 100 ? tint(0x281559, 0xf76489, y * 0.01) : tint(0xe66876, 0x432268, (y - 100) / 68)
    for (let x = 0; x < 480; x++)
      t.pixel(x, y, tint(t.get(x, y), c, y < 30 ? 0.5 + 0.013 * y : 0.89 - 0.005 * Math.max(0, y - 101)))
  }
  for (let j = 0; j < 185; j++) {
    const x = round(rng() * 479),
      y = round(12 + rng() * 92)
    t.pixel(x, y, tint(t.get(x, y), 0xffefe2, rng() * 0.65 + 0.19))
  }
  // The pagodas recede into the evening mist.
  for (let x = 0; x < 480; x++) {
    const h = round(93 + 4 * sin(0.07 * x) - 6 * cos(0.034 * x) + 7 * sin(0.016 * x) + rng() * 2)
    t.rect(x, h, 1, 140 - h, 0xb44882)
    t.rect(x, h + 15, 1, 133 - h, 0x8f3375)
    t.rect(x, 128, 1, 8, 0xac407b)
  }
  for (const [x, y, h] of [
    [182, 119, 17],
    [276, 121, 13],
    [317, 118, 16]
  ]) {
    for (let i = 0; i < 4; i++) {
      const w = h - i * 2,
        v = y - i * 10
      t.rect(x - w + 5, v - 6, 2 * w - 9, 9, 0x86346c)
      if (w >= 8) for (let j = -w + 6; j <= w - 5; j += 4) t.rect(x + j, v - 4, 2, 3, blush)
      t.poly([x - w - 1, v - 8, x - 4, v - 12, x, v - 16, x + 4, v - 12, x + w + 1, v - 8], 0x682966)
      t.path([x - w - 2, v - 10, x - w + 2, v - 7, x + w - 3, v - 7, x + w + 2, v - 10], 0x682966)
    }
    t.rect(x, y - 52, 1, 11, 0x682966)
    t.oval(x, y - 53, 1, 1, blush)
  }
  for (let j = 0; j < 360; j++) {
    const x = round(rng() * 479),
      y = round(125 + rng() * 74)
    const c = tint(t.get(x, y), j % 4 ? 0xdd578a : 0xffb064, rng() * 0.43 + 0.08)
    t.rect(x, y, rng() * 12 + 2, 1, c)
  }
  bridge(t)
  for (let side = 0; side < 2; side++) {
    const xx = (x: number) => (side ? 479 - x : x)
    t.rect(xx(side ? 166 : 0), 159, 167, 13, plum)
    t.rect(xx(side ? 168 : 0), 160, 169, 2, silk)
    for (let j = 0; j < 10; j++) {
      const u = xx(145 - j * 15)
      t.rect(u - 3, 152, 7, 43, plum)
      t.rect(u - 2, 163, 2, 29, shade)
      t.rect(u - 5, 169, 10, 2, wine)
    }
    stall(t, xx(66), 149, 23, 38, side ? 0 : 2)
    stall(t, xx(142), 157, 24, 38, side ? 1 : 0)
    stall(t, xx(95), 160, 26, 43, side ? 2 : 1)
    t.rect(xx(135), 56, 2, 47, plum)
  }
  lights(t, -15, 135, 11, 31)
  lights(t, 135, 344, 11, 18)
  lights(t, 344, 494, 11, 31)
}

// Tiny vendors occupy the gap between the curtain and their wares.
function vendor(t: Tile, x: number, y: number, id: number) {
  const face = [
    [
      '...ppppppp...',
      '..pfffffffp..',
      '.pffwwfffffp.',
      '.pfwffffffffp',
      'pfffffffffffp',
      'pfbbfffffbbfp',
      'pfbbfffffbbfp',
      'pfrffpppffrfp',
      '.pfffpfpfffp.',
      '..pffpppffp..',
      '.pffpfffpffp.'
    ],
    [
      'p..........p.',
      'ppp......ppp.',
      'pffppppppffp.',
      'pfooffffoofp.',
      'pfffffffffffp',
      'pfbbfffffbbfp',
      'pfbbfffffbbfp',
      'pfrfffbfffrfp',
      '.pfffbfbfffp.',
      '..pfffffffpp.',
      '.pffpppppffp.'
    ],
    [
      '..pp....pp...',
      '.pffp..pffp..',
      '.pfrp..prfp..',
      '.pffppppffp..',
      '.pfffffffffp.',
      'pfbbfffffbbfp',
      'pfbbfffffbbfp',
      'pfrfffbfffrfp',
      '.pffffrffffp.',
      '..pfffffffpp.',
      '.pffpppppffp.'
    ]
  ][id]
  t.stamp(x - 6, y - 29, face, {
    p: wine,
    f: [0xff8295, lemon, 0xffeef3][id],
    r: red,
    b: plum,
    w: lemon,
    o: melon
  })
}

function koi(t: Tile, x: number, y: number, n: number, sign: number, hue: number, time: number) {
  const w = round(n * 2.8)
  for (let i = 0; i < w; i++) {
    const u = x + i * sign,
      f = i / w
    const v = round(y + i * 0.089 + f * 4 * sin(f * 6 - time * 3))
    const h = round(n * (0.49 + 0.063 * sin(5 * f) - 0.18 * f))
    const edge = f < 0.76 ? h : h + (i - 0.76 * w) * 0.39
    t.rect(u, v - edge, 1, round(2 * edge) + 1, wine)
    t.rect(u, v - edge + 1, 1, round(2 * edge) - 1, hue)
    t.rect(u, v + edge - 2, 1, 1, blush)
    if (f > 0.77) t.rect(u, v - (i - 0.77 * w) * 0.47, 1, 1 + (i - 0.77 * w) * 0.87, shade)
    else if (f > 0.35 && i % 5 !== 0) t.rect(u, v - h + 2 + abs((i % 5) - 2), 1, 1, f < 0.62 ? gold : blush)
    if (i === 2 || i === floor(n * 0.99)) t.rect(u, v - edge + 1, 1, 2 * edge - 1, gold)
  }
  const a = x + round(n * 0.58) * sign
  t.oval(a, y, 3, 3, lemon)
  t.oval(a - sign, y, 1, 2, plum)
  t.pixel(a - sign, y - 1, lemon)
}
function blossom(t: Tile, x: number, y: number, r: number, time: number, hue: number) {
  if (time < 0 || time > 1) return
  const g = 1 - (1 - time) ** 3
  const count = 19
  for (let j = 0; j < count; j++) {
    const a = (j * TAU) / count
    const size = r * (j % 2 ? 1 : 0.82)
    for (let i = 0; i < 6; i++) {
      const d = g * size * (1 - i * 0.067)
      const u = round(x + cos(a) * d),
        v = round(y + sin(a) * d + time ** 2 * 13)
      const c = t.get(u, v)
      if (!c) continue
      const fade = (time < 0.22 ? time / 0.22 : Math.min(1, (1 - time) * 2.3)) * (1 - i * 0.17)
      t.pixel(u, v, tint(c, hue, fade))
      if (i === 0 && fade > 0.8 && j % 2) t.pixel(u + 1, v, tint(c, lemon, fade * 0.74))
    }
  }
}
export function fairFrame(t: Tile, time: number) {
  for (let n = 0; n < 3; n++) {
    const q = time + 5 * n + 1.45
    const k = floor(q / 15)
    const x = [212, 113, 353, 166, 297, 238][(k * 3 + n) % 6]
    blossom(
      t,
      x,
      51 + ((k + n) % 3) * 6,
      n === 0 ? 27 : 22,
      (q % 15) / 4.7,
      [gold, 0x94ffee, 0xff95ba][(k + n) % 3]
    )
  }
  for (const side of [-1, 1]) {
    const x = side === -1 ? 135 : 344
    t.oval(x, 55, 2, 2, gold)
    for (let i = 0; i < 2; i++) {
      const y = 62 + 17 * i
      t.path([x, y - 6, x + 6 * side, y - 5, x + 6 * side, y + 5, x, y + 7], plum)
      koi(
        t,
        x + 6 * side,
        y,
        14 - i * 4,
        side,
        i === 0 ? (side === 1 ? jade : red) : pink,
        time + i + 0.16 * side
      )
    }
  }
  for (let n = 0; n < 9; n++) {
    const f = (time * 0.019 + n * 0.43) % 1
    const x = round(84 + ((n * 54) % 319) + 7 * sin(n * 1.61 + f * 5))
    const y = round(124 - f * 139)
    const r = n % 3 === 0 ? 3 : 2
    if (r === 3) lantern(t, x, y, r, ember)
    else {
      t.oval(x, y, 2, 3, melon)
      t.oval(x, y, 1, 2, gold)
      t.pixel(x, y + 2, lemon)
    }
  }
  for (let i = 0; i < 8; i++) {
    const f = (i * 0.866 + time * 0.029) % 1
    const x = round(164 + f * 153),
      y = round(162 + (i % 4) * 8 + sin(i + time * 1.5))
    const h = floor(1 + 3 * sin(f * Math.PI))
    t.rect(x - h, y - 1, h * 2 + 1, 2, red)
    t.rect(x - h + 1, y - h - 2, h * 2 - 1, h + 1, ember)
    t.rect(x, y - h - 2, 1, h + 1, lemon)
    t.rect(x - h + 1, y + 2, h * 2 + 1, 1, silk)
    t.rect(x - 2, y + 3, 4, 1, red)
  }
}
