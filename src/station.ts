// A miniature railway tucked among snow-laden firs. All of the distant
// scenery is painted once, leaving only the train and weather to redraw.
import { Tile, tint } from './pixels.ts'
import { random, smooth, TAU } from './math.ts'

const { floor, round, cos, sin, abs } = Math
const ice = 0xeaffff,
  sky = 0xaeedf7,
  shade = 0x76b4db,
  deep = 0x395c92
const cherry = 0xcf405b,
  melon = 0xff7464,
  ochre = 0xffac5f,
  honey = 0xffde80,
  lemon = 0xffefb0
const fir = (t: Tile, x: number, y: number, h: number, far = false) => {
  const base = far ? 0x508eba : 0x245785
  const branch = far ? 0x63b4ce : 0x257e97
  const light = far ? 0x8bcfdf : 0x54bac8
  t.rect(x - 1, y - h * 0.78, 3, h * 0.81, base)
  for (let j = 0; j < 4; j++) {
    const w = round((0.26 - 0.041 * j) * h),
      n = round(y - h * 0.07 - j * h * 0.193)
    const p = round(n - h * (0.39 - 0.013 * j))
    t.poly(
      [
        x - w,
        n - 2,
        x - w * 0.61,
        n - h * 0.18,
        x,
        p,
        x + w * 0.66,
        n - h * 0.19,
        x + w,
        n - 1,
        x + w * 0.6,
        n - 1,
        x + w * 0.68,
        n + 1,
        x,
        n + 1,
        x - w * 0.5,
        n,
        x - w * 0.42,
        n - 2
      ],
      base
    )
    t.poly([x - w + 2, n - 4, x, p, x + w * 0.53, n - 4, x + w * 0.27, n - 5, x, n - 2, x - 1, n - 4], branch)
    t.poly(
      [x - w * 0.36, n - 6, x, p + 2, x + w * 0.72, n - 5, x + w * 0.41, n - 5, x + w * 0.33, n - 3],
      light
    )
    const v = p + (n - p) * 0.64
    t.path(
      [
        x - w * 0.55,
        v,
        x - w * 0.45,
        v,
        x - w * 0.25,
        v - 2,
        x - w * 0.19,
        v - 1,
        x + 1,
        v - 3,
        x + w * 0.25,
        v - 1,
        x + w * 0.56,
        v - 1
      ],
      far ? light : shade,
      1
    )
    t.poly(
      [
        x - w * 0.58,
        v - 1,
        x,
        p - 1,
        x + w * 0.5,
        v - 2,
        x + w * 0.23,
        v - 2,
        x + 1,
        v - 4,
        x - w * 0.24,
        v - 2,
        x - w * 0.3,
        v - 3
      ],
      far ? 0xa4e5ed : sky
    )
    if (!far)
      t.path([x - w * 0.55, v - 1, x - w * 0.28, v - 4, x - w * 0.23, v - 4, x, p, x + w * 0.14, p + 4], ice, 1)
  }
}

function chalet(t: Tile, x: number, y: number) {
  const beam = 0x724671,
    wood = 0xc37273,
    log = 0xeb967b
  t.rect(x - 19, y - 36, 54, 35, beam)
  t.rect(x - 18, y - 31, 50, 30, wood)
  for (let i = 1; i < 9; i++) t.rect(x - 18, y - i * 3 - 2, 50, 1, log)
  for (const d of [-18, -11, 12, 21, 31]) t.rect(x + d, y - 33, 2, 32, beam)
  // The signal house with a high gable, clock and little half shutters.
  t.rect(x + 21, y - 54, 7, 13, deep)
  t.rect(x + 22, y - 53, 4, 10, 0x8e779f)
  t.rect(x + 20, y - 56, 9, 4, sky)
  t.rect(x + 21, y - 56, 7, 2, ice)
  t.poly([x - 25, y - 32, x, y - 56, x + 30, y - 56, x + 42, y - 32], 0x764776)
  t.poly([x, y - 55, x + 30, y - 55, x + 41, y - 35, x, y - 35], 0x5377af)
  for (let i = 0; i < 6; i++) t.rect(x + 2 * i, y - 55 + 3 * i, 30, 1, 0x7ea5d3)
  for (let i = 0; i < 5; i++) t.oval(x + 6 + i * 6, y - 53, 6, 3, sky)
  t.rect(x, y - 57, 30, 3, ice)
  t.poly([x - 19, y - 32, x, y - 51, x + 20, y - 31], wood)
  t.path([x - 24, y - 34, x - 1, y - 58, x + 24, y - 34, x + 41, y - 34], beam, 2)
  t.path([x - 24, y - 36, x - 1, y - 59, x + 24, y - 36, x + 40, y - 36], sky, 2)
  t.path([x - 24, y - 37, x - 1, y - 60, x + 24, y - 37, x + 40, y - 37], ice, 1)
  t.oval(x, y - 38, 7, 7, beam)
  t.oval(x, y - 38, 5, 5, honey)
  t.oval(x, y - 38, 4, 4, lemon)
  t.path([x, y - 42, x, y - 38, x + 3, y - 37], beam)
  for (const a of [-14, 15, 26]) {
    t.rect(x + a - 4, y - 24, 9, 14, beam)
    t.rect(x + a - 3, y - 23, 7, 12, ochre)
    for (const u of [-3, 1])
      for (const v of [-22, -17]) t.rect(x + a + u, y + v, 3, 5, v === -22 ? honey : lemon)
    t.rect(x + a - 5, y - 11, 11, 2, beam)
    t.rect(x + a - 4, y - 11, 9, 1, ice)
  }
  t.rect(x - 8, y - 24, 17, 24, beam)
  t.rect(x - 6, y - 21, 13, 19, 0x985374)
  t.rect(x - 5, y - 21, 11, 12, honey)
  t.rect(x - 4, y - 19, 9, 10, lemon)
  t.rect(x, y - 22, 1, 22, beam)
  t.rect(x - 6, y - 15, 12, 1, beam)
  t.rect(x - 22, y - 30, 60, 4, beam)
  t.rect(x - 23, y - 31, 62, 3, ice)
  for (let i = 0; i < 9; i++) t.rect(x - 20 + i * 7, y - 26, 2, 2, i % 2 ? honey : 0xff8571)
  t.rect(x - 23, y - 4, 60, 6, deep)
  t.rect(x - 24, y - 5, 62, 3, sky)
  t.rect(x - 9, y - 6, 19, 2, ice)
}

function viaduct(t: Tile, rng: () => number) {
  for (let i = 0; i < 8; i++) {
    const x = 60 * i
    for (let j = 0; j < 60; j++) {
      const dx = abs(j - 30)
      const drop = dx < 25 ? round(29 - 24 * Math.sqrt(1 - (dx / 25) ** 2)) : 50
      const d = dx < 25 ? 2 + floor((dx / 12) ** 3) : 5
      t.rect(x + j, 143, 1, drop + d, 0x354b87)
      t.rect(x + j, 143, 1, drop, 0x4669a2)
      t.rect(x + j, 143 + drop - 2, 1, 2, 0x6697c5)
      if (dx >= 25) t.rect(x + j, 167, 1, 31, j >= 55 ? 0x3e5b9b : 0x5078b0)
      if (dx >= 25 && j % 5 === 0) t.rect(x + j, 170, 1, 26, 0x6595c2)
    }
    t.rect(x - 7, 167, 15, 4, 0x365b9f)
    t.rect(x - 7, 167, 15, 2, 0x7fb0db)
    t.rect(x - 9, 190, 19, 12, 0x4666a1)
    t.rect(x - 9, 190, 19, 2, 0x6c98cb)
    t.oval(x, 198, 16, 3, 0x3c6caa)
    t.rect(x - 12, 196, 23, 2, 0x5896c3)
    t.rect(x - 15, 198, 13, 1, 0x82bddb)
    t.rect(x + 2, 198, 10, 1, 0x91cfe5)
    t.rect(x - 9, 200, 19, 7, 0x3c6caa)
    for (let j = 0; j < 9; j++) t.rect(x - 4 + floor(rng() * 9), 148 + floor(rng() * 15), 3, 1, 0x5e84b8)
    t.rect(x + 28, 145, 5, 5, 0x879ec5)
    t.rect(x + 29, 145, 3, 4, 0xa5c3de)
  }
  t.rect(0, 139, 480, 5, deep)
  t.rect(0, 141, 480, 2, sky)
  for (let x = 0; x < 480; x += 4) t.rect(x, 139, 3, 1, shade)
  for (let j = 0; j < 50; j++) {
    const x = rng() * 480
    t.rect(x, 142, 1, 1 + floor(rng() * 4), sky)
    t.rect(x, 141, 2 + rng() * 5, 1, ice)
  }
}
export function snowStation(t: Tile) {
  const rng = random(41)
  for (let y = 19; y <= 117; y++) {
    const fog = smooth(23, 100, y) * 0.75
    const c = tint(0xffc5d6, 0xffe9cb, smooth(40, 98, y))
    for (let x = 0; x < t.w; x++) t.pixel(x, y, tint(t.get(x, y), c, fog * (1 - abs(227 - x) / 474)))
  }
  // Double ridge with rose-lit snowcaps.
  for (const [x, y, w] of [
    [54, 52, 108],
    [278, 59, 143],
    [199, 76, 83],
    [436, 62, 112],
    [146, 68, 102],
    [337, 84, 103]
  ]) {
    const h = 124 - y
    t.poly(
      [
        x - w,
        124,
        x - w * 0.54,
        y + 0.54 * h,
        x - w * 0.46,
        y + 0.52 * h,
        x - w * 0.36,
        y + 0.41 * h,
        x - w * 0.28,
        y + 0.38 * h,
        x - 3,
        y,
        x + 5,
        y + 3,
        x + w * 0.16,
        y + h * 0.26,
        x + w * 0.22,
        y + h * 0.27,
        x + w,
        124
      ],
      0xb5cbe7
    )
    t.poly(
      [
        x,
        y + 1,
        x + w * 0.28,
        y + h * 0.51,
        x + w * 0.38,
        y + h * 0.56,
        x + w * 0.72,
        121,
        x - 14,
        122,
        x + 4,
        y + 13,
        x - 7,
        y + 15
      ],
      0x9abfde
    )
    t.poly(
      [
        x - w * 0.41,
        y + 0.47 * h,
        x - w * 0.29,
        y + 0.37 * h,
        x - 3,
        y,
        x + 5,
        y + 3,
        x + w * 0.16,
        y + h * 0.26,
        x + w * 0.22,
        y + h * 0.27,
        x + w * 0.42,
        y + 0.47 * h,
        x + w * 0.2,
        y + 0.35 * h,
        x + w * 0.21,
        y + 0.42 * h,
        x + 4,
        y + 0.22 * h,
        x - 8,
        y + 0.43 * h,
        x - 7,
        y + 0.33 * h,
        x - w * 0.25,
        y + 0.52 * h,
        x - w * 0.2,
        y + 0.36 * h
      ],
      0xffeddc
    )
    t.poly(
      [
        x - 3,
        y,
        x + 5,
        y + 3,
        x + w * 0.16,
        y + h * 0.26,
        x + w * 0.22,
        y + h * 0.27,
        x + w * 0.42,
        y + 0.47 * h,
        x + w * 0.2,
        y + 0.35 * h,
        x + w * 0.21,
        y + 0.42 * h,
        x + 4,
        y + 0.22 * h
      ],
      0xd8e8f3
    )
  }
  // Backlit waterline and a reflected band of pink light below the pass.
  for (let x = 0; x < 480; x++) {
    const y = round(103 + sin(x * 0.047) * 3 - cos(x * 0.017) * 6 + rng() * 1.4)
    t.rect(x, y, 1, 131 - y, 0x72accc)
    t.rect(x, 126, 1, 6, 0x8bdce7)
    t.rect(x, 131, 1, 2, sky)
  }
  for (let x = 0; x < 486; x += 3 + rng() * 6) fir(t, x, round(120 + sin(x * 0.029) * 2), 14 + rng() * 15, true)
  for (let j = 0; j < 192; j++) {
    const x = round(rng() * 480),
      y = round(123 + rng() * 69)
    const c = tint(t.get(x, y), j % 3 ? sky : 0xffdad5, 0.19 + rng() * 0.32)
    t.rect(x, y, 3 + rng() * 15, 1, c)
  }
  for (const [x, y, h] of [
    [102, 131, 56],
    [126, 130, 39],
    [164, 125, 43],
    [307, 129, 51],
    [394, 129, 70],
    [421, 134, 58],
    [50, 131, 57]
  ])
    fir(t, x, y, h)
  chalet(t, 342, 131)
  for (const [x, y, h] of [
    [131, 132, 67],
    [84, 130, 76],
    [183, 132, 34],
    [303, 134, 35],
    [379, 134, 47],
    [408, 135, 52],
    [61, 136, 55]
  ])
    fir(t, x, y, h)
  for (let x = 0; x < 480; x += 10)
    if (x < 196 || x > 281) {
      t.oval(x, 134, 14, 5, shade)
      t.oval(x, 132, 11, 3, sky)
      t.oval(x, 131, 7, 2, ice)
    }
  viaduct(t, rng)
}

const railInk = 0x3b3763
const wheels = (t: Tile, x: number, v: number, r: number) => {
  const y = 138 - r
  t.oval(x, y, r, r, railInk)
  t.oval(x, y, r - 1, r - 1, r === 2 ? 0x8995b5 : cherry)
  if (r > 2) {
    t.oval(x, y, r - 2, r - 2, railInk)
    t.pixel(x + cos(v / r), y + sin(v / r), honey)
  }
}
function carriage(t: Tile, x: number, v: number, k: number) {
  t.rect(x - 3, 134, 33, 1, deep)
  t.rect(x, 121, 27, 14, railInk)
  t.rect(x + 1, 121, 25, 13, cherry)
  t.rect(x + 1, 122, 25, 8, ochre)
  t.rect(x + 1, 133, 25, 1, honey)
  for (let i = 0; i < 4; i++) {
    const a = x + 2 + i * 6
    t.rect(a, 123, 5, 6, 0x905279)
    t.rect(a + 1, 124, 4, 5, lemon)
    if ((k + i) % 3) {
      t.rect(a + 1, 126, 3, 3, k + i === 1 ? deep : 0xb9656e)
      t.pixel(a + 3, 127, lemon)
      t.pixel(a + 1, 125, deep)
    }
  }
  t.rect(x - 1, 119, 29, 3, deep)
  t.rect(x, 118, 27, 2, sky)
  t.rect(x + 1, 118, 25, 1, ice)
  for (const j of [4, 22]) wheels(t, x + j, v, 2)
}
function locomotive(t: Tile, x: number, v: number) {
  t.rect(x - 1, 131, 35, 5, railInk)
  t.rect(x - 2, 132, 36, 2, melon)
  t.rect(x, 116, 14, 17, railInk)
  t.rect(x + 1, 117, 12, 15, cherry)
  t.rect(x + 2, 118, 10, 9, railInk)
  t.rect(x + 3, 119, 8, 7, honey)
  t.stamp(x + 3, 119, ['..bbb...', '.bbbbbb.', '.bbbb...', 'bbwbwb..', 'bbwwwbo.', '.bwwwb..', 'bbbbbbb.'], {
    b: railInk,
    w: ice,
    o: ochre
  })
  t.rect(x - 2, 114, 18, 3, railInk)
  t.rect(x, 113, 15, 2, ice)
  t.rect(x + 2, 129, 10, 2, ochre)
  t.rect(x + 16, 120, 5, 6, railInk)
  t.rect(x + 16, 119, 5, 2, ochre)
  t.rect(x + 24, 117, 5, 8, deep)
  t.rect(x + 23, 115, 7, 4, railInk)
  t.rect(x + 23, 116, 7, 1, honey)
  t.rect(x + 24, 119, 1, 5, cherry)
  t.rect(x + 12, 123, 20, 9, railInk)
  t.rect(x + 13, 124, 16, 6, cherry)
  t.rect(x + 13, 124, 16, 2, melon)
  for (const i of [15, 21, 28]) t.rect(x + i, 124, 1, 6, honey)
  t.rect(x + 31, 126, 2, 5, ochre)
  t.oval(x + 32, 127, 2, 2, lemon)
  t.pixel(x + 33, 127, 0xffffff)
  t.poly([x + 32, 133, x + 36, 138, x + 31, 138], cherry)
  for (const i of [5, 14, 25]) wheels(t, x + i, v, i === 25 ? 3 : 4)
  t.rect(x + 5 + round(cos(v / 4)), 134 + round(sin(v / 4)), 11, 1, 0xe6b2a0)
}
const snowRand = random(206)
const flakes = Array.from({ length: 168 }, () => [
  snowRand() * 480,
  snowRand() * 192,
  4 + snowRand() * 9,
  snowRand() * TAU
])
export function snowFrame(t: Tile, time: number) {
  // A slow, transparent curtain of light, with no abrupt keyframes.
  for (let x = 0; x < 480; x++) {
    const u = time * 0.22 + x * 0.033
    const v = round(38 + sin(u) * 6 + sin(x * 0.013 - time * 0.17) * 9)
    const h = round(12 + 3 * sin(u * 1.3) + 2 * sin(x * 1.36))
    const c = tint(0x68ffcf, 0xdeafff, 0.52 + 0.47 * cos(x * 0.021 + time * 0.28))
    for (let j = 0; j < h; j++) t.pixel(x, v - j, tint(t.get(x, v - j), c, 0.36 * (1 - j / h)))
  }
  const v = floor((time * 13 + 251) % 616)
  const x = v - 34
  for (let i = 0; i < 6; i++) {
    const p = (time * 0.52 + i / 6) % 1
    const a = round(x + 26 - p * 37 + sin(p * 18) * 1.6),
      y = round(111 - p * 36)
    const r = round(2 + 3 * sin(p * 3))
    if (a < 0 || a >= 480) continue
    const c = tint(t.get(a, y), ice, 0.95 * (1 - p))
    t.oval(a, y, r, r - 1, c)
    if (p < 0.7) t.oval(a - 1, y - 1, r - 1, r - 2, ice)
  }
  carriage(t, x - 31, v, 1)
  carriage(t, x - 62, v, 2)
  carriage(t, x - 93, v, 3)
  locomotive(t, x, v)
  for (const [i, [u, b, s, a]] of flakes.entries()) {
    const x = round(u + sin(time * 0.9 + a) * s * 0.36)
    const y = round((b + time * s) % 195)
    if (x < 0 || x >= 480) continue
    if (i % 11 === 0) {
      t.rect(x - 1, y, 3, 1, sky)
      t.rect(x, y - 1, 1, 3, sky)
    }
    t.pixel(x, y, tint(t.get(x, y), ice, 0.3 + s / 19))
  }
}
