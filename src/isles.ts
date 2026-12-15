import { Tile, ink, snow, tint } from './pixels.ts'
import { TAU, random } from './math.ts'
const { sin, cos, round, floor } = Math
const aqua = 0x52d8e8,
  shoal = 0x7bf6d1,
  sea = 0x1786bc,
  foam = 0xe1fff6,
  lagoon = 0x38baca
const pink = 0xff7396,
  rose = 0xe9436c,
  blush = 0xffbad1,
  plum = 0x854093,
  berry = 0xae3569
const navy = 0x294577,
  deep = 0x323364,
  violet = 0x795bc7,
  lilac = 0xbb96fd,
  iris = 0x5763ad,
  sky = 0x76bafa
const mint = 0x62d479,
  leaf = 0xb5ed60,
  turf = 0x6fcc50,
  green = 0x169068,
  wood = 0x783e51
const sunny = 0xffe668,
  butter = 0xfff0af,
  peach = 0xffaf62,
  red = 0xf65654,
  ruby = 0xbe334f,
  toast = 0xdc7a40
const beach = 0xffd683,
  driftwood = 0xc37d58,
  bark = 0x6b3650,
  ice = 0xacddff,
  cream = 0xfffbec
const flowering = [
  [0x63406f, berry, 0xf45a91, 0xff99b3, 0xffdfd1],
  [0x15486b, 0x12835a, 0x26bb58, turf, leaf],
  [0x8e3653, 0xe05138, 0xff9134, 0xffbe32, 0xffed9c],
  [0x344774, 0x476eae, sky, ice, foam]
]
function shore(t: Tile, x: number, y: number, id: number) {
  const noise = random(id * 697 + 13)
  const base = id === 3 || id === 5 ? 2 : id === 6 ? 1 : 0
  const ground =
    base === 2 ? [deep, iris, violet, lilac] : base ? [navy, sea, ice, foam] : [wood, driftwood, beach, butter]
  const meadow =
    id === 2
      ? [berry, pink, blush]
      : id === 4
        ? [wood, toast, sunny]
        : base
          ? [navy, ice, foam]
          : [green, turf, leaf]
  // Irregular bays and low shelves, shaded on the southern face.
  const a = id * 0.71
  for (let j = 0; j < 5; j++) {
    const xx = x + (j - 2) * 12,
      yy = y + 2 + round(2 * cos(a + j * 1.1)),
      r = 9 + round(2 * sin(j * 1.4))
    t.oval(xx, yy, r + 4, 8 + (2 - Math.abs(j - 2)) * 2, aqua)
    t.oval(xx, yy, r + 2, 7 + (2 - Math.abs(j - 2)) * 2, shoal)
  }
  for (let i = -31; i <= 31; i++) {
    const d = Math.max(
      1,
      round(10 * Math.sqrt(1 - (i / 31) ** 2) + 1.12 * sin(i * 0.29 + a) + 0.94 * sin(i * 0.57))
    )
    const h = round(3 + 1.6 * sin(i * 0.126 + a))
    const p = x + i
    const edge = y + d
    t.span(p, p, edge + 4, foam)
    t.rect(p, y - d, 1, 2 * d + 3, ground[0])
    t.rect(p, y - d, 1, 2 * d + 2, i % 5 === 0 ? ground[0] : ground[1])
    t.rect(p, y - d - 2, 1, 2 * d + 1, ground[2])
    t.rect(p, y - d - 2, 1, 2 * d, ground[3])
    if (base !== 2 && Math.abs(i) < 28 && id !== 0) {
      t.rect(p, y - d - 3, 1, 2 * d - h, meadow[0])
      t.rect(p, y - d - 4, 1, 2 * d - h - 1, meadow[1])
      t.rect(p, y - d - 4, 1, 2 * d - h - 2, meadow[2])
    }
    if (noise() < 0.4) t.pixel(p, edge - 2, ground[2])
  }
  for (let n = 0; n < 22; n++) {
    const dx = round(noise() * 52 - 26),
      dy = round(noise() * 7)
    if (Math.abs(dx) + dy > 27) continue
    t.pixel(x + dx, y + dy, base ? ice : id === 0 ? beach : turf)
    if (noise() > 0.5) t.pixel(x + dx - 1, y + dy - 1, cream)
  }
}
function bush(t: Tile, x: number, y: number, r = 4, c = 1) {
  const p = flowering[c]
  t.oval(x, y, r + 1, r * 0.73 + 1, p[0])
  t.oval(x, y, r, r * 0.74, p[1])
  t.oval(x, y - 1, r, r * 0.67, p[2])
  t.oval(x - 1, y - 2, r * 0.72, r * 0.49, p[3])
  t.oval(x - 2, y - 2, r * 0.39, 0.7, p[4])
  t.pixel(x + r - 2, y - 2, p[4])
  t.pixel(x + 1, y + 1, p[1])
}
function tree(t: Tile, x: number, y: number, r: number, c: number) {
  const twig = () => t.line(x, y, x + 1, y - r, bark, 1.5)
  twig()
  t.line(x, y - r, x - r * 0.6, y - 2 * r, wood, 1)
  t.line(x - 1, y - r, x - 1, y - 2, driftwood)
  t.line(x, y - r * 0.66, x + r * 0.7, y - r * 2, bark, 1)
  const p = flowering[c]
  const seed = random(7558 + x)
  const xx = x,
    yy = y - r * 2
  const pos = Array.from({ length: 22 }, (_, n) => {
    const a = (TAU * n) / 21,
      d1 = seed() * 0.35 + 0.42
    const dx = cos(a) * r * d1 * 1.43
    const dy = sin(a) * r * d1
    return [round(xx + dx), round(yy + dy), round(r * (0.29 + 0.4 * seed()))]
  })
  for (let i = 0; i < 5; i++) {
    for (const [u, v, w] of pos) {
      const cover = i > 2 ? 0.7 : 1
      const h = Math.max(0.6, w * cover + 0.5 - i * 0.57)
      if (i === 4 && seed() < 0.37) continue
      t.oval(u - i * 0.63, v - i * 0.98, h, h * 0.97, p[i])
    }
  }
  for (let n = 0; n < 26; n++) {
    const u = round(xx + seed() * 2 * r - r),
      v = round(yy + r * (seed() * 1.74 - 1.2))
    t.span(u, u + Number(seed() > 0.72), v, p[2 + floor(seed() * 3)])
  }
}
function windowPane(t: Tile, x: number, y: number) {
  t.rect(x - 1, y - 1, 5, 6, bark)
  t.rect(x, y, 3, 4, peach)
  t.rect(x, y, 2, 3, sunny)
  t.span(x, x + 1, y, snow)
}
function cottage(t: Tile, x: number, y: number, r = 9, roof = red) {
  t.rect(x - r, y - r, 2 * r + 1, r + 1, bark)
  t.rect(x - r + 1, y - r + 1, r + 1, r - 1, cream)
  t.rect(x + 2, y - r + 1, r - 2, r - 1, beach)
  t.rect(x - r + 3, y - r + 3, 4, r - 3, wood)
  windowPane(t, x + round(0.4 * r), y - r + 3)
  t.poly([x - r - 3, y - r, x - 3, y - r * 2, x + r - 2, y - r * 2, x + r + 3, y - r], bark)
  t.poly([x - r - 1, y - r - 1, x - 3, y - r * 2 + 1, x + r - 3, y - r * 2 + 1, x + r + 1, y - r - 1], roof)
  t.poly([x - r + 2, y - r - 1, x - 3, y - r * 2 + 2, x + 2, y - r - 1], tint(roof, cream, 0.42))
  t.span(x - 3, x + r - 4, y - r * 2 + 1, butter)
  t.span(x - 3, x - 2, y - r - 2, bark)
  t.rect(x + 1, y - r * 2 - 3, 3, 4, bark)
  t.span(x, x + 4, y - r * 2 - 3, red)
}
function palm(t: Tile, x: number, y: number, dir: number, time: number) {
  const u = x + dir * 4 + sin(time + dir),
    v = y - 19
  t.path([x, y, x + dir * 3, y - 11, u, v], ink, 1.6)
  t.path([x, y, x + dir * 3, y - 11, u, v], driftwood, 1)
  for (let j = 0; j < 5; j++) t.pixel(x + dir * j, y - j * 4, peach)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.1 * sin(time)
    const d = cos(a) * 11,
      l = sin(a) * 7
    const path = [u, v, u + d * 0.58 - 3, v + l * 0.65 - 3, u + d, v + l + 3, u + d * 0.66 + 3, v + l * 0.67]
    t.poly(path, ink)
    t.path([u, v, u + d * 0.53, v + l * 0.61 - 2, u + d * 0.87, v + l + 1], green, 1.4)
    t.line(u, v - 1, u + d * 0.56, v + l * 0.6 - 3, mint, 1)
    t.line(u, v - 2, u + d * 0.56, v + l * 0.6 - 3, leaf)
  }
  for (const d of [-2, 1]) t.oval(u + d, v + 2, 1.8, 1.6, wood)
}

function home(t: Tile, x: number, y: number, time: number) {
  palm(t, x - 20, y - 2, 1, time)
  palm(t, x + 20, y, -1, time + 0.5)
  const u = x - 2,
    v = y - 1
  t.oval(u, v + 1, 12, 3.2, driftwood)
  t.oval(u, v, 11, 3, beach)
  for (let j = 0; j < 29; j++) {
    const r = round(8 - j * 0.113)
    const a = j % 12 < 6
    t.span(u - r, u + r, v - j, ink)
    t.span(u - r + 1, u + r - 1, v - j, a ? ruby : iris)
    t.span(u - r + 1, u + 2, v - j, a ? red : snow)
    t.pixel(u - r + 2, v - j, a ? peach : cream)
  }
  t.span(u - 8, u + 8, v, ink)
  t.rect(u - 4, v - 5, 5, 6, wood)
  t.oval(u - 2, v - 5, 2, 1.5, bark)
  t.span(u - 1, u - 1, v - 2, sunny)
  for (const d of [10, 21]) t.rect(u - 3, v - d - 1, 2, 4, navy)
  t.rect(u - 7, v - 30, 15, 3, ink)
  t.span(u - 6, u + 6, v - 29, berry)
  t.rect(u - 5, v - 36, 11, 7, deep)
  t.rect(u - 4, v - 35, 8, 5, peach)
  t.rect(u - 3, v - 35, 5, 5, sunny)
  t.rect(u - 2, v - 35, 3, 4, cream)
  t.rect(u + 3, v - 35, 1, 5, deep)
  t.poly([u - 7, v - 36, u, v - 43, u + 7, v - 36], ink)
  t.poly([u - 5, v - 37, u, v - 42, u + 5, v - 37], red)
  t.line(u - 3, v - 37, u, v - 41, peach)
  t.line(u, v - 42, u, v - 47, ink)
  t.rect(u + 1, v - 47, 7, 4, rose)
  t.span(u + 1, u + 5, v - 47, butter)
  t.pixel(u + 6, v - 45, butter)
  bush(t, x - 13, y + 2, 4)
  bush(t, x + 8, y, 3)
  bush(t, x + 13, y + 1, 4)
  t.stamp(x + 19, y + 3, ['..a..', 'yaoay', '.ooo.', '.a.a.'], { a: toast, y: sunny, o: peach })
}
function flowers(t: Tile, x: number, y: number) {
  t.oval(x, y + 1, 6, 2.45, green)
  t.oval(x, y, 6, 1.74, leaf)
  t.stamp(
    x - 4,
    y - 7,
    ['....r....', '...rwr...', '.r.rwr.r.', '.rwwwwwr.', 'rbrbwbrrr', '.rbwywbr.', '..rryrr..'],
    { r: rose, b: blush, w: snow, y: sunny }
  )
}
function lotus(t: Tile, x: number, y: number, time: number) {
  for (const d of [-1, 1]) {
    tree(t, x + 17 * d, y - 5, 7, 1)
    for (let i = 0; i < 3; i++) {
      const u = x + d * (19 + i * 3),
        h = 16 + ((i + 2) % 3) * 5
      t.rect(u - 1, y - h, 3, h, ink)
      t.rect(u, y - h, 1, h, green)
      for (let j = 0; j < h; j += 6) {
        t.span(u, u + 1, y - j, leaf)
        if (j > h * 0.48) t.line(u, y - j, u + d * 4, y - j - 5, mint, 1)
      }
    }
    t.rect(x + d * 10 - 2, y - 23, 5, 23, ink)
    t.rect(x + d * 10 - 1, y - 21, 3, 21, ruby)
    t.rect(x + d * 10 - 1, y - 21, 1, 21, red)
  }
  t.rect(x - 15, y - 21, 31, 4, ink)
  t.span(x - 14, x + 14, y - 20, red)
  t.rect(x - 18, y - 27, 37, 5, wood)
  t.rect(x - 17, y - 26, 35, 2, red)
  t.path([x - 19, y - 29, x - 15, y - 27, x + 15, y - 27, x + 19, y - 29], ink, 1)
  t.path([x - 19, y - 30, x - 15, y - 28, x + 15, y - 28, x + 19, y - 30], sunny)
  t.rect(x - 2, y - 24, 5, 6, bark)
  t.rect(x - 1, y - 23, 3, 4, peach)
  for (const d of [-1, 1]) {
    const u = x + d * 6
    t.rect(u, y - 18, 1, 4, wood)
    t.oval(u, y - 13, 2.6, 3.3, berry)
    t.oval(u, y - 13, 1.8, 2, sin(time) > 0 ? sunny : peach)
  }
  t.oval(x, y + 2, 22, 6, green)
  t.oval(x, y + 2, 21, 5, lagoon)
  t.oval(x - 1, y + 2, 19, 3, sea)
  for (let j = -2; j <= 2; j++) t.span(x + 6 * j - 2, x + 6 * j + 3, y + 3 * sin(time + j * 2), aqua)
  flowers(t, x - 17, y + 1)
  flowers(t, x + 13, y + 3)
  flowers(t, x - 5, y + 6)
  bush(t, x + 23, y - 3)
}
function petal(t: Tile, x: number, y: number, time: number) {
  tree(t, x - 10, y - 2, 12, 0)
  tree(t, x + 15, y - 4, 9, 0)
  tree(t, x - 26, y - 5, 5, 0)
  t.oval(x, y + 2, 16, 6, sea)
  t.oval(x, y + 1, 15, 5, aqua)
  t.oval(x + 2, y + 4, 7, 1, foam)
  for (let i = -17; i <= 17; i++) {
    const d = round((i / 17) ** 2 * 6)
    const v = y + d - 12
    t.rect(x + i, v + 6, 1, 4, wood)
    if (i % 3 !== 0) t.span(x + i, x + i, v + 7, peach)
    if (i % 4 === 0) {
      t.rect(x + i, v - 1, 2, 9, bark)
      t.rect(x + i, v, 1, 7, ruby)
      t.pixel(x + i, v - 2, sunny)
    }
    t.rect(x + i, v, 1, 2, berry)
    t.pixel(x + i, v - 1, red)
  }
  bush(t, x + 15, y + 1, 5, 0)
  bush(t, x + 22, y - 2, 4)
  bush(t, x - 17, y + 3, 5)
  for (let i = 0; i < 20; i++) {
    const age = (i * 0.618 + time * 0.16) % 1
    const u = round(x - 25 + ((i * 17) % 48) + 4 * cos(time * 1.8 + i))
    const h = y + round(age * 34) - 29
    t.pixel(u, h, snow)
    t.pixel(u + 1, h, blush)
  }
}

function gem(t: Tile, x: number, y: number, r: number, dx: number, shade: number, mid: number, light: number) {
  const p = x + dx * r * 0.82
  t.poly(
    [x - r, y, x - r + dx * r * 0.7, y - 2 * r, p, y - 2.92 * r, x + r + dx * r * 0.65, y - 1.8 * r, x + r, y],
    ink
  )
  t.poly(
    [
      x - r + 1,
      y - 1,
      x - r + 1 + dx * r * 0.7,
      y - 2 * r,
      p,
      y - 2.76 * r,
      x + r - 1 + dx * r * 0.65,
      y - 1.8 * r,
      x + r - 1,
      y - 1
    ],
    shade
  )
  t.poly(
    [x - r + 1, y - 1, x - r + 1 + dx * r * 0.7, y - 2 * r, p, y - 2.76 * r, p + 1, y - 1.8 * r, x, y - 1],
    mid
  )
  t.poly([x - r + 1 + dx * r * 0.7, y - 2 * r, p, y - 2.76 * r, p + 1, y - 1.8 * r], light)
  t.line(x - r + 2, y - 3, x - r + 1 + dx * r * 0.7, y - 2 * r, light)
  t.line(p + 1, y - 1.8 * r, x + r - 1 + dx * r * 0.65, y - 1.8 * r, snow)
  t.line(p - 2, y - 2.35 * r, p - 1, y - 2.5 * r, cream)
}
function star(t: Tile, x: number, y: number, r: number, c: number) {
  t.line(x - r, y, x + r, y, c)
  t.line(x, y - r - 1, x, y + r + 1, c)
  if (r >= 3) t.oval(x, y, 1.55, 1.56, c)
  t.pixel(x, y, cream)
}
function crystal(t: Tile, x: number, y: number, time: number) {
  gem(t, x - 6, y - 4, 13, -0.32, plum, violet, lilac)
  gem(t, x + 11, y - 4, 10, 0.62, iris, sky, ice)
  gem(t, x - 17, y - 2, 8, -0.95, plum, pink, blush)
  t.oval(x, y - 4, 16, 13, deep)
  t.oval(x, y - 4, 15, 12, iris)
  t.oval(x - 1, y - 5, 14, 11, violet)
  t.oval(x, y - 1, 10, 12, ink)
  t.rect(x - 10, y - 2, 21, 4, ink)
  t.oval(x, y + 3, 12, 2, sea)
  t.span(x - 6, x + 7, y + 4, aqua)
  for (const d of [-1, 1]) {
    gem(t, x + 16 * d, y + 4, 6, d * 0.25, berry, pink, blush)
    gem(t, x + 23 * d, y + 2, 4, d * 0.31, sea, aqua, ice)
  }
  for (const [i, a, b] of [
    [0, -9, -33],
    [1, 13, -26],
    [2, 24, -7],
    [3, -16, -10]
  ])
    star(t, x + a, y + b, round(2 + sin(time * 2 + i)), cream)
  const blink = cos(time * 2) > 0.94
  for (const dx of [-3, 3]) t.rect(x + dx - 1, y - 6, 2, blink ? 1 : 3, sunny)
  t.stamp(x - 1, y - 2, ['x.x', '.x.'], { x: pink })
}
function grove(t: Tile, x: number, y: number, time: number) {
  tree(t, x - 18, y - 3, 8, 2)
  tree(t, x + 18, y - 5, 9, 2)
  t.oval(x, y + 1, 14, 3, driftwood)
  for (let i = 0; i <= 18; i++) {
    const r = round(7 + 5 * (i / 18) ** 2)
    t.span(x - r, x + r, y - 18 + i, wood)
    t.span(x - r + 1, x + r - 1, y - 18 + i, peach)
    t.span(x - r + 1, x + 3, y - 18 + i, butter)
  }
  windowPane(t, x + 5, y - 8)
  t.oval(x, y - 19, 19, 5, bark)
  t.oval(x - 1, y - 20, 18, 4, beach)
  t.oval(x, y - 22, 17, 13, wood)
  t.oval(x, y - 22, 16, 12, ruby)
  t.oval(x - 2, y - 23, 14, 11, red)
  t.span(x - 16, x + 16, y - 20, ruby)
  t.oval(x, y - 18, 18, 3, ruby)
  t.oval(x - 3, y - 19, 15, 3, red)
  for (const [a, b, r] of [
    [-10, -24, 3],
    [-5, -31, 2],
    [2, -24, 4],
    [12, -22, 2],
    [-5, -17, 1.6]
  ]) {
    t.oval(x + a, y + b, r, r, butter)
    t.oval(x + a - 1, y + b - 1, r - 1, r - 1, snow)
  }
  for (let j = -9; j <= 9; j++) {
    const h = y - 9 + round(0.65 * (j / 3) ** 2)
    t.span(x + j, x + j, h + 1, toast)
    t.span(x + j, x + j, h, peach)
    if (Math.abs(j) < 5) t.rect(x + j, h, 1, 8, butter)
  }
  t.oval(x - 1, y - 5, 3, 4, wood)
  t.rect(x - 4, y - 5, 7, 6, bark)
  t.rect(x - 3, y - 6, 5, 6, toast)
  t.pixel(x, y - 3, sunny)
  bush(t, x + 12, y, 5, 1)
  bush(t, x - 11, y, 5, 2)
  bush(t, x - 19, y, 4, 1)
  for (let i = 0; i < 9; i++) {
    const xx = x + round(21 * cos(i + time * 0.6)),
      yy = y - 11 + round(10 * sin(i * 6.9 + time))
    t.pixel(xx, yy, sunny)
    t.pixel(xx + 1, yy, cream)
  }
}

export function island(t: Tile, id: number, x: number, y: number, time = 0) {
  shore(t, x, y, id)
  const paint = [home, lotus, petal, crystal, grove, observatory, snowbell, port, lanterns, millHouse][id]
  if (paint) paint(t, x, y, time)
}

function observatory(t: Tile, x: number, y: number, time: number) {
  const u = x - 5
  t.oval(u + 12, y - 24, 16, 17, sunny)
  t.oval(u + 12, y - 24, 15, 16, butter)
  t.oval(u + 8, y - 27, 15.5, 14, sea)
  t.oval(u + 10, y - 26, 13, 14, 0x265193)
  star(t, x + 16, y - 30, 1, snow)
  t.oval(u, y + 1, 17, 3.9, ink)
  t.rect(u - 15, y - 17, 31, 18, ink)
  t.rect(u - 14, y - 17, 29, 17, plum)
  t.rect(u - 13, y - 15, 19, 15, iris)

  t.oval(u, y - 18, 15, 15, ink)
  t.oval(u, y - 18, 14, 14, plum)
  t.oval(u - 2, y - 19, 12, 13, violet)
  t.oval(u - 3, y - 23, 9, 8, lilac)
  t.path([u - 12, y - 21, u - 9, y - 27, u - 3, y - 30], ice, 1)
  t.poly([u - 10, y - 16, u - 6, y - 30, u - 1, y - 32, u + 3, y - 31, u + 1, y - 17], deep)
  t.rect(u - 14, y - 16, 29, 12, plum)
  t.rect(u - 14, y - 16, 20, 12, iris)
  for (const dx of [-11, -5, 1, 8]) {
    t.rect(u + dx - 1, y - 11, 5, 7, deep)
    t.oval(u + dx + 1, y - 11, 2, 2, deep)
    t.rect(u + dx, y - 11, 3, 5, peach)
    t.span(u + dx, u + dx + 2, y - 10, sunny)
  }
  t.rect(u - 17, y - 17, 35, 4, ink)
  t.rect(u - 16, y - 16, 33, 2, peach)
  t.span(u - 16, u + 13, y - 16, sunny)
  t.rect(u - 16, y - 4, 33, 5, iris)
  t.span(u - 15, u + 14, y - 4, lilac)
  const a = -0.64 + 0.08 * sin(time * 0.57),
    xp = u - 3,
    yp = y - 22
  const xr = xp - 21 * cos(a),
    yr = yp + 21 * sin(a)
  t.line(xp, yp, xr, yr, ink, 5)
  t.line(xp, yp, xr, yr, toast, 4)
  t.line(xp, yp - 1, xr, yr - 1, sunny, 2.9)
  t.line(xp, yp - 2, xr, yr - 2, butter, 1)
  t.oval(xr, yr, 5, 6, deep)
  t.oval(xr - 1, yr - 1, 4, 5, peach)
  t.oval(xr - 2, yr - 1, 3, 4, ink)
  t.oval(xr - 2, yr - 2, 2, 2.6, sky)
  t.pixel(xr - 3, yr - 3, cream)
  for (const [i, a, b] of [
    [0, -27, -22],
    [1, 18, -18],
    [2, 25, -1],
    [3, 8, -36]
  ]) {
    star(t, x + a, y + b, round(2 + sin(time * 2 + i)), i % 2 ? ice : sunny)
  }
  gem(t, x + 14, y + 4, 4, 0.3, iris, sea, sky)
  gem(t, x + 20, y + 2, 3, 0.64, plum, pink, blush)
}
function pine(t: Tile, x: number, y: number, h: number) {
  t.rect(x - 1, y - h / 2, 3, round(h / 2) + 1, bark)
  for (let j = 0; j < 3; j++) {
    const edge = round(y - h * (0.09 + j * 0.247)),
      top = round(y - h * (0.64 + j * 0.185))
    const r = round((0.28 - j * 0.05) * h)
    t.poly([x - r, edge, x, top, x + r, edge], navy)
    t.poly([x - r + 1, edge - 2, x, top + 1, x + r - 2, edge - 2], sea)
    t.poly([x - r + 2, edge - 4, x, top, x + r - 1, edge - 3, x + 1, edge - 5, x, edge - 3], ice)
    t.line(x - r + 2, edge - 4, x, top, foam, 1)
  }
}
function snowbell(t: Tile, x: number, y: number, time: number) {
  for (const [dx, h] of [
    [11, 41],
    [-9, 45]
  ]) {
    const u = x + dx
    t.poly([u - 23, y - 4, u, y - h, u + 20, y - 4], deep)
    t.poly([u - 21, y - 5, u, y - h + 2, u + 17, y - 4], iris)
    t.poly([u - 21, y - 5, u, y - h + 2, u - 5, y - 4], sky)
    t.poly(
      [
        u - 14,
        y - h + 19,
        u,
        y - h,
        u + 11,
        y - h + 20,
        u + 2,
        y - h + 13,
        u - 2,
        y - h + 19,
        u - 5,
        y - h + 12
      ],
      ice
    )
    t.poly(
      [u - 12, y - h + 15, u, y - h, u + 7, y - h + 13, u + 2, y - h + 9, u - 2, y - h + 13, u - 5, y - h + 11],
      snow
    )
  }
  pine(t, x - 22, y - 4, 26)
  pine(t, x + 21, y - 4, 23)
  cottage(t, x + 8, y - 5, 9, 0x63c7ed)
  t.rect(x - 22, y, 44, 4, navy)
  t.span(x - 22, x + 21, y, peach)
  for (const d of [-19, -12, -5, 2, 9, 16]) t.rect(x + d, y + 1, 3, 4, iris)
  const u = x + round(5 * sin(time * 0.57)) - 1
  for (const d of [-10, 0]) {
    const a = u + d
    t.rect(a - 5, y - 10, 11, 10, ink)
    t.rect(a - 4, y - 9, 9, 7, ruby)
    t.rect(a - 4, y - 9, 9, 4, red)
    t.rect(a - 6, y - 12, 12, 3, navy)
    t.span(a - 5, a + 4, y - 12, foam)
    t.rect(a - 3, y - 8, 3, 3, sunny)
    t.rect(a + 1, y - 8, 3, 3, butter)
    t.span(a - 4, a + 3, y - 4, peach)
    for (const dx of [-2, 2]) t.oval(a + dx, y - 1, 1.5, 1.6, ink)
  }
  t.rect(u + 5, y - 8, 10, 7, ink)
  t.rect(u + 6, y - 7, 8, 5, ruby)
  t.rect(u + 9, y - 14, 4, 8, navy)
  t.rect(u + 8, y - 15, 6, 3, ink)
  t.span(u + 6, u + 13, y - 6, red)
  t.oval(u + 15, y - 5, 2.25, 2.2, toast)
  t.oval(u + 15, y - 5, 1.2, 1.3, sunny)
  t.oval(u + 8, y - 2, 3.2, 3.2, deep)
  t.oval(u + 8, y - 2, 1.85, 1.8, peach)
  for (let j = 0; j < 5; j++) {
    const a = (j * 0.2 + time * 0.47) % 1
    t.oval(u + 10 - 21 * a, y - 17 - 14 * a, 1.6 + 2 * a, 1.7 + 2.8 * a, snow)
  }
  for (let i = 0; i < 24; i++) {
    const age = (i * 0.618 + time * 0.19) % 1
    const u = round(x - 31 + ((i * 31.75) % 60) + 2 * cos(time + i))
    const v = y + round(age * 41) - 40
    t.pixel(u, v, cream)
  }
}

function port(t: Tile, x: number, y: number, time: number) {
  tree(t, x + 10, y - 5, 7, 1)
  cottage(t, x + 15, y, 8, red)
  cottage(t, x - 19, y - 3, 6, sea)
  const u = x - 5
  for (let n = 0; n < 26; n++) {
    const r = round(10 - 0.135 * n)
    t.span(u - r, u + r, y - n, bark)
    t.span(u - r + 1, u + r - 1, y - n, peach)
    t.span(u - r + 1, u + 3, y - n, snow)
  }
  t.oval(u - 2, y - 5, 3, 4, wood)
  t.rect(u - 5, y - 5, 7, 6, wood)
  t.rect(u - 4, y - 5, 5, 6, ruby)
  t.pixel(u, y - 2, butter)
  t.rect(u - 10, y - 12, 21, 3, bark)
  t.span(u - 9, u + 9, y - 11, toast)
  const v = y - 23
  t.poly([u - 10, v, u, v - 12, u + 10, v], ink)
  t.poly([u - 8, v - 1, u, v - 10, u + 8, v - 1], ruby)
  t.poly([u - 8, v - 1, u, v - 10, u + 1, v - 1], red)
  for (let i = 0; i < 4; i++) {
    const a = time * 0.46 + (i * TAU) / 4 + 0.4
    const c = cos(a),
      s = sin(a)
    const xy = (r: number, w: number) => [u + c * r - s * w, v + s * r + c * w]
    t.poly([...xy(2, 1), ...xy(18, 1), ...xy(18, -5), ...xy(10, -5)], ink)
    t.poly([...xy(4, 0), ...xy(17, 0), ...xy(17, -4), ...xy(10, -4)], cream)
    t.poly([...xy(15, 0), ...xy(17, 0), ...xy(17, -4), ...xy(15, -4)], red)
    t.poly([...xy(10, 0), ...xy(11, 0), ...xy(11, -4), ...xy(10, -4)], peach)
  }
  t.oval(u, v, 3.3, 3.4, ink)
  t.oval(u, v, 2.35, 2.4, toast)
  t.oval(u - 1, v - 1, 1.5, 1.5, sunny)
  bush(t, x + 7, y + 1, 3)
  bush(t, x + 18, y + 2, 3)
  bush(t, x - 17, y + 2, 5)
}

function lanterns(t: Tile, x: number, y: number, time: number) {
  tree(t, x + 18, y - 5, 7, 0)
  tree(t, x - 15, y - 4, 8, 0)
  t.line(x, y - 27, x, y - 44, bark, 1)
  t.oval(x, y - 43, 2, 2, sunny)
  for (const [i, r] of [12, 15, 18].entries()) {
    const v = y - 23 + i * 11
    t.rect(x - r + 4, v - 9, r * 2 - 7, 11, ink)
    t.rect(x - r + 6, v - 9, r * 2 - 11, 10, ruby)
    for (let j = -r + 6; j <= r - 5; j += 5) windowPane(t, x + j, v - 6)
    t.rect(x - 2, v - 8, 5, 9, wood)
    t.rect(x - 1, v - 6, 3, 5, peach)
    t.poly(
      [
        x - r - 2,
        v - 12,
        x - r + 3,
        v - 13,
        x,
        v - 20,
        x + r - 3,
        v - 13,
        x + r + 2,
        v - 12,
        x + r - 3,
        v - 8,
        x - r + 3,
        v - 8
      ],
      ink
    )
    t.poly([x - r, v - 12, x - 1, v - 19, x + r, v - 12, x + r - 4, v - 10, x - r + 4, v - 10], plum)
    t.path([x - r, v - 12, x - r + 4, v - 11, x + r - 4, v - 11, x + r, v - 12], rose, 1)
    t.path([x - r, v - 12, x - r + 4, v - 11, x + r - 4, v - 11, x + r, v - 12], peach)
    if (i > 0) {
      for (let j = -r + 7; j <= r - 7; j += 4) {
        t.rect(x + j - 1, v - 7, 4, 4, wood)
        t.rect(x + j, v - 7, 2, 3, peach)
        t.span(x + j, x + j + 1, v - 6, sunny)
      }
    }
    for (const side of [-1, 1]) {
      t.rect(x + side * (r - 3) - 1, v - 7, 3, 4, red)
      t.rect(x + side * (r - 3), v - 7, 1, 3, sunny)
    }
  }
  t.rect(x - 6, y - 6, 13, 7, wood)
  t.rect(x - 5, y - 5, 4, 5, peach)
  t.rect(x + 1, y - 5, 4, 5, red)
  for (let i = 0; i < 3; i++) t.span(x - 4 - i * 2, x + 4 + i * 2, y + 1 + i, i === 1 ? wood : toast)
  bush(t, x - 16, y + 2, 4, 0)
  bush(t, x + 20, y + 1, 4, 0)
  for (const d of [-1, 1]) {
    t.rect(x + d * 24 - 1, y - 20, 2, 22, wood)
    t.path([x + d * 25, y - 18, x + d * 16, y - 11, x + d * 8, y - 9], ink)
    for (let i = 0; i < 4; i++) {
      const a = x + d * (24 - i * 5),
        b = y - 15 + round(sin(i * 0.5) * 8 + sin(time + i) * 0.72)
      t.oval(a, b, 2.4, 2.9, ink)
      t.oval(a, b, 1.9, 2, i % 2 ? pink : toast)
      t.rect(a - 1, b - 1, 2, 2, i % 2 ? blush : sunny)
      t.pixel(a, b + 3, red)
    }
  }
}
function millHouse(t: Tile, x: number, y: number, time: number) {
  tree(t, x - 17, y - 4, 10, 1)
  tree(t, x + 16, y - 5, 7, 2)
  t.oval(x - 10, y + 2, 13, 6, sea)
  t.oval(x - 10, y + 3, 12, 5, aqua)
  t.rect(x - 12, y - 12, 6, 17, ice)
  t.rect(x - 12, y - 9, 3, 12, snow)
  const u = x + 7
  t.rect(u - 12, y - 19, 25, 19, bark)
  t.rect(u - 10, y - 18, 21, 17, peach)
  t.rect(u - 10, y - 18, 15, 17, butter)
  for (const d of [-8, 0, 9]) t.rect(u + d, y - 18, 2, 17, wood)
  t.rect(u - 11, y - 10, 24, 2, bark)
  windowPane(t, u + 4, y - 15)
  windowPane(t, u - 5, y - 15)
  t.rect(u + 3, y - 6, 5, 6, bark)
  t.pixel(u + 6, y - 4, sunny)
  t.rect(u + 7, y - 34, 5, 12, wood)
  t.span(u + 6, u + 12, y - 34, ink)
  t.poly([u - 17, y - 17, u - 8, y - 32, u + 7, y - 32, u + 16, y - 17], ink)
  t.poly([u - 14, y - 18, u - 7, y - 31, u + 7, y - 31, u + 14, y - 18], ruby)
  t.poly([u - 14, y - 18, u - 7, y - 31, u + 1, y - 18], peach)
  for (let i = 0; i < 4; i++) t.span(u - 5 + i * 2, u + 7 + i * 2, y - 30 + i * 3, red)
  t.span(u - 7, u + 6, y - 31, sunny)
  windowPane(t, u - 8, y - 24)
  const cx = x - 9,
    cy = y - 8
  t.oval(cx, cy, 11.5, 11.5, bark)
  t.oval(cx, cy, 10.2, 10.2, toast)
  t.oval(cx, cy, 8.3, 8.3, wood)
  t.oval(cx, cy, 7, 7, navy)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10 - time * 0.86,
      c = cos(a),
      s = sin(a)
    t.line(cx, cy, cx + 11 * c, cy + 11 * s, peach)
    t.line(cx + 11 * c, cy + 11 * s, cx + 12 * c, cy + 12 * s, bark, 1)
    t.pixel(cx + 11 * c, cy + 11 * s, sunny)
  }
  t.oval(cx, cy, 3.5, 3.4, wood)
  t.oval(cx, cy, 2.3, 2.3, butter)
  for (let i = 0; i < 3; i++) {
    const age = (i / 3 + time * 0.47) % 1
    t.oval(u + 9 - 7 * age, y - 36 - 10 * age, 2 + age, 1.8 + age, snow)
  }
  bush(t, x + 20, y + 1, 4)
  for (let i = 0; i < 3; i++) {
    const dx = x - 16 + 6 * i
    t.span(dx, dx + 3, y + 4 + sin(time + i), foam)
  }
}
