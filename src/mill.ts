// A riverside mill shares one silhouette across four seasons. The wheel,
// tailrace, chimney and family of ducks run on the reef clock.
import { Tile, tint } from './pixels.ts'
import { clamp, random, TAU } from './math.ts'
const { abs, cos, sin, round, floor, max, min } = Math
const ink = 0x453763,
  wood = 0x77445c,
  oak = 0xaa5a49,
  rust = 0xd77a4d,
  biscuit = 0xffb469
const light = 0xffefb0,
  warm = 0xffde80,
  orange = 0xffac5f,
  ivory = 0xfff4d9
const ice = 0xd7f6ff,
  white = 0xfffcf3
// Shade, lower leaves, canopy and sunlit tips. The water and bank palettes
// also color the sand and plants in the foreground.
const trees = [
  [0x744579, 0xc75b8d, 0xfc92a4, 0xffb7b4, 0xffe1d3],
  [0x166264, 0x279666, 0x6fc53f, 0xa4e24c, 0xddff89],
  [0x92405c, 0xc04f40, 0xfa7932, 0xffae34, 0xffe785],
  [0x465694, 0x5c8cca, 0x94c0ef, 0xd2f9ff, 0xffffff]
]
export const bank = [
  [0x1f2860, 0x41498a, 0x558ea6, 0x83c697, 0xffb0ae, 0xffedd3],
  [0x0e3157, 0x14626f, 0x249687, 0x5cbd69, 0xbbde6b, 0xffe688],
  [0x312659, 0x67336c, 0xb0534d, 0xe97033, 0xffab43, 0xffefae],
  [0x233771, 0x295b91, 0x4587ba, 0x7fbfe1, 0xb6f4f8, 0xfaf7dd]
]
export const stream = [
  [0x192450, 0x2a3678, 0x554fa4, 0x716fb0, 0x979bd0, 0x97cec9, 0xbee5cf, 0xffedca, 0xfff4e7],
  [0x172451, 0x0f436d, 0x136e85, 0x19968f, 0x35c8a2, 0x58e3b7, 0x9bf6ba, 0xe8ffbb, 0xfcffee],
  [0x211b53, 0x432c74, 0x76426b, 0xa44c59, 0xd87145, 0xfaa053, 0xffca71, 0xffe782, 0xffffbd],
  [0x152255, 0x223e7a, 0x375fac, 0x4c88d7, 0x69b9ef, 0x8adcff, 0xafeff9, 0xd8fff8, 0xfffaff]
]
const grass = [
  [0x316473, 0x43886d, 0x7bb755, 0xa4da6b, 0xe6fa7c],
  [0x195964, 0x238967, 0x44ad5a, 0x8fce47, 0xdaf47c],
  [0x73405b, 0x9e574c, 0xd0824b, 0xf9bf58, 0xffdf7f],
  [0x2f467c, 0x5375b3, 0x97c8ef, 0xceecff, 0xfbfff9]
]
type Random = () => number
function tree(t: Tile, x: number, y: number, r: number, k: number, rng: Random, back = false) {
  const top = y - round(r * 1.6)
  const c = trees[k].map((n) => (back ? tint(n, stream[k][4], 0.35) : n))
  const line = back ? tint(ink, stream[k][4], 0.39) : ink
  t.line(x, y, x - 2, top, line, max(1, round(r * 0.14)))
  t.line(x + 1, y, x, top, oak, 1)
  for (let i = -1; i < 2; i += 2) {
    t.path([x, y - r * 0.62, x + i * r * 0.4, y - r * 0.93, x + i * r * 0.48, top], line, 1)
    t.line(x + i * r * 0.36, top + r * 0.54, x + i * r * 0.78, top + r * 0.3, line)
  }
  // Tall sprays at the crown and small scallops along the bottom.
  const sprays = [
    [0, 0, 1],
    [-0.7, 0.22, 0.42],
    [0.65, 0.18, 0.53],
    [-0.43, -0.43, 0.46],
    [0.32, -0.47, 0.56],
    [0, -0.7, 0.52]
  ]
  for (const [dx, dy, scale] of sprays) {
    const u = round(x + dx * r),
      v = round(top + dy * r),
      w = max(2, round(r * scale)),
      h = round(w * 0.76)
    t.oval(u, v, w, h, c[0])
    t.oval(u - 1, v - 1, w - 1, max(1, h - 1), c[1])
    for (let j = 0; j < w * 2; j++) {
      const a = j * 2.4,
        rr = Math.sqrt(rng())
      const px = round(u + rr * w * cos(a)),
        py = round(v + h * 0.85 * rr * sin(a))
      const b = clamp(round(1.46 - ((py - v) / max(1, h)) * 2 + rng()), 0, 4)
      const size = max(1, floor(scale * r * (0.1 + rng() * 0.17)))
      t.oval(px, py, size, max(1, round(size * 0.74)), c[b])
      if (size > 1) t.span(px - size + 1, px, py - floor(size * 0.6), c[min(4, b + 1)])
      if (rng() < 0.52) t.pixel(px + 2, py + 2, c[4])
    }
  }
}
function hills(t: Tile, k: number, rng: Random) {
  const p = stream[k]
  const sky = p[6]
  // A bank of distant clouds behind two misty ridges.
  for (let i = 0; i < 11; i++) {
    const x = floor(480 * rng()),
      y = round(31 + rng() * 31)
    const c = tint(t.get(x, y), k === 3 ? white : ivory, 0.46)
    const r = 8 + floor(10 * rng())
    t.span(x - r * 2, x + r * 2, y, c)
    t.oval(x - r * 0.5, y - 1, r, 3, c)
    t.oval(x, y - 3, r * 0.65, r * 0.32, c)
  }
  for (let i = 0; i < 3; i++) {
    const c = tint(p[5 - i], sky, i === 2 ? 0.24 : 0.38)
    for (let x = 0; x < 480; x++) {
      const y = round(
        64 +
          i * 18 +
          sin(x * 0.039 + i * 4) * 10 +
          cos(x * 0.061 + i * 0.4) * 6 +
          sin(0.173 * x + 5 * i) * 1.6 +
          sin(x * 0.4 + i * 0.6)
      )
      t.rect(x, y, 1, 142 - y, c)
      if (i === 0 && k === 3) t.rect(x, y, 1, 3, ice)
      if (i === 2 && x % 2 === 0) {
        const h = round(3 + 8 * rng())
        t.line(x, y + 1, x, y - h, c)
        t.line(x + 1, y + 2, x + 1, y - h * 0.53, c)
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = floor(i * 12 + rng() * 10)
    if (x > 139 && x < 236) continue
    tree(t, x, 136, 7 + floor(rng() * 8), k, rng, true)
  }
  const water = p[3]
  for (let y = 130; y < 200; y++) {
    const v = (y - 130) / 70
    const c = tint(tint(p[6], p[4], 0.39), water, v * 0.86)
    t.span(0, 479, y, c)
    for (let n = 0; n < 15; n++) {
      const x = round(480 * rng()),
        r = round(1 + rng() * (v * 8 + 6))
      t.span(x, x + r, y, tint(c, rng() < 0.5 ? p[8] : p[2], rng() * 0.36))
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 64 + i * 382,
      y = 146 + 12 * i
    t.oval(x, y, 94, 7, p[3])
  }
}
function moss(t: Tile, x: number, y: number, w: number, h: number, k: number, rng: Random) {
  const g = grass[k]
  for (let i = x; i < x + w; i++) {
    const top = round(y + sin(i * 0.11) + cos(i * 0.19) * 1.34 + sin(i * 3))
    t.rect(i, top, 1, h, g[0])
    t.rect(i, top, 1, round(h * 0.65), g[1])
    t.rect(i, top, 1, round(h * (0.32 + rng() * 0.26)), g[2])
    t.rect(i, top, 1, 2 + floor(rng() * 2), g[3])
    if (i % 6 === 0) t.span(i - 1, i + 2, top, g[4])
    if (i % 5 === 2) t.pixel(i, top - 2, k === 0 ? 0xffdeec : k === 1 ? 0xffde80 : g[4])
  }
}
function bridge(t: Tile, k: number, rng: Random) {
  const { pow } = Math
  const stone = tint(ink, stream[k][2], 0.46),
    beam = tint(wood, stream[k][4], 0.21)
  const top = k === 3 ? ice : tint(biscuit, ivory, 0.26)
  // Each arch is cut out of the stone, leaving the water below visible.
  for (let x = 104; x <= 259; x++) {
    const arch = round(120 + 8 * ((x - 182) / 78) ** 2)
    const d = abs(((x - 106 + 52) % 52) - 26)
    const low = round(arch + 10 + 21 * (1 - Math.sqrt(max(0, 1 - pow(d / 23, 2)))))
    t.rect(x, arch, 1, low - arch, stone)
    t.rect(x, arch, 1, low - arch - 4, beam)
    if (x % 7 < 4) t.pixel(x, low - 2, tint(stone, white, 0.38))
    if (x % 11 < 5) t.pixel(x, arch + 4, tint(beam, white, 0.29))
    t.pixel(x, arch - 1, top)
    t.pixel(x, arch, oak)
    if (x % 13 === 1) t.rect(x, arch - 8, 2, 8, wood)
    t.rect(x, arch - 8, 1, 2, rust)
    t.pixel(x, arch - 9, top)
  }
  for (let i = 0; i < 3; i++) {
    const x = 132 + i * 52
    t.rect(x - 2, 124 + (i === 1 ? 0 : 3), 4, 3, warm)
  }
  for (const x of [109, 250]) {
    t.rect(x - 1, 102, 3, 26, wood)
    t.rect(x - 3, 101, 7, 10, ink)
    t.rect(x - 2, 102, 5, 8, orange)
    t.rect(x - 1, 103, 3, 6, light)
    t.poly([x - 5, 101, x, 96, x + 5, 101], wood)
    if (k === 3) t.line(x - 4, 100, x, 96, white, 1)
    t.pixel(x, 95, warm)
  }
  for (const x of [105, 157, 209, 258]) moss(t, x - 7, 150 + round(5 * rng()), 14, 5, k, rng)
}

function cottage(t: Tile, k: number, rng: Random) {
  const chimney = 0x794e65,
    brick = 0xb8574f
  const roof = [0xba4357, 0xa43e55, 0x813851, 0x4c507e][k]
  const shingle = [0xef6461, 0xdb5152, 0xd55644, 0x7186b9][k]
  const sunlit = [0xff956d, 0xff9865, 0xff8d44, 0xc4e8ff][k]
  const walls = k === 3 ? 0xffd7a3 : 0xffdf9d
  const shade = k === 3 ? 0xad8188 : 0xc57962
  const edge = k === 3 ? white : sunlit
  t.rect(295, 80, 83, 64, ink)
  t.rect(297, 81, 78, 61, shade)
  t.rect(312, 81, 53, 61, walls)
  // Pitched roof, chimney bricks and a dormer opening on the west side.
  t.rect(356, 49, 11, 23, chimney)
  t.rect(358, 48, 7, 19, brick)
  for (const [x, y] of [
    [359, 62],
    [361, 56],
    [358, 59],
    [362, 64]
  ])
    t.span(x, x + 2, y, shade)
  t.rect(354, 47, 15, 5, ink)
  t.rect(355, 47, 13, 3, k === 3 ? ice : rust)
  t.poly([282, 86, 310, 53, 354, 53, 389, 86, 386, 91, 284, 91], ink)
  for (let y = 55; y < 87; y++) {
    const start = 310 - round((y - 55) * 0.82),
      end = 354 + round((y - 55) * 0.95)
    t.span(start, end, y, (y - 54) % 5 === 0 ? roof : shingle)
    for (let x = start + (y % 3); x < end; x += 7) {
      if (y % 5 === 0) t.span(x, x + 2, y, sunlit)
      else if ((x + y) % 4 === 1) t.pixel(x, y, roof)
    }
  }
  t.path([284, 87, 311, 54, 354, 54, 387, 87], edge, k === 3 ? 2 : 1)
  t.span(285, 386, 87, edge)
  t.span(286, 385, 88, roof)
  if (k === 3) {
    for (let x = 288; x < 386; x += 2) t.rect(x, 85, 2, round(3 + rng() ** 3 * 6), ice)
  }
  t.poly([300, 91, 336, 57, 374, 91], ink)
  t.poly([305, 90, 336, 62, 368, 90], walls)
  t.path([298, 90, 336, 55, 374, 90], roof, 2)
  t.path([297, 89, 336, 53, 375, 89], edge, 1)
  t.line(336, 63, 336, 89, oak, 1)
  for (const x of [297, 309, 319, 352, 364, 374]) {
    t.rect(x, 90, 2, 53, wood)
    t.rect(x, 103, 1, 33, rust)
  }
  for (const y of [92, 113, 139]) {
    t.rect(295, y, 82, 3, wood)
    t.span(296, 376, y, oak)
  }
  function window(x: number, y: number, w = 10) {
    t.rect(x - 2, y - 2, w + 4, 16, wood)
    t.rect(x - 1, y - 1, w + 2, 14, ink)
    t.rect(x, y, w, 12, orange)
    t.rect(x + 1, y + 2, w - 2, 9, warm)
    t.span(x + 1, x + w - 2, y + 2, light)
    t.line(x + 2, y + 7, x + 4, y + 5, light)
    t.span(x, x + w - 1, y + 5, rust)
    t.rect(x + w / 2 - 1, y, 2, 12, rust)
    t.span(x - 3, x + w + 2, y + 13, wood)
    if (k === 3) t.span(x - 3, x + w + 2, y + 12, white)
  }
  window(321, 98)
  window(341, 98)
  window(300, 98, 6)
  window(366, 98, 6)
  window(312, 120)
  window(352, 120)
  t.rect(329, 122, 16, 18, ink)
  t.oval(337, 124, 8, 7, ink)
  t.oval(337, 125, 6, 6, oak)
  t.rect(331, 124, 12, 15, oak)
  t.span(332, 341, 125, wood)
  t.line(335, 128, 335, 138, wood)
  t.line(340, 128, 340, 138, rust)
  t.pixel(334, 131, warm)
  t.oval(337, 122, 3, 2, light)
  t.line(337, 120, 337, 124, wood)
  t.rect(325, 139, 24, 4, ink)
  t.span(326, 347, 139, shade)
  t.span(325, 348, 141, rust)
  // Dormer clock with gilt numerals.
  t.oval(336, 79, 10, 10, ink)
  t.oval(336, 79, 9, 9, rust)
  t.oval(336, 79, 7, 7, walls)
  t.oval(336, 79, 6, 6, ivory)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    t.pixel(336 + cos(a) * 5, 79 + sin(a) * 5, wood)
  }
  t.pixel(336, 79, wood)
  for (const x of [315, 343, 365]) {
    t.rect(x, 111, 14, 3, rust)
    t.span(x, x + 13, 113, wood)
    for (let j = 1; j < 14; j += 2) {
      const y = 109 + round(rng() * 2)
      t.oval(x + j, y, 2, 2, grass[k][1])
      t.oval(x + j, y - 1, 1, 1, trees[k][3])
      t.pixel(x + j, y - 2, k === 1 ? 0xff87a0 : trees[k][4])
    }
  }
  t.poly([371, 117, 384, 107, 404, 107, 416, 120, 416, 139, 373, 140], ink)
  t.rect(377, 118, 36, 22, shade)
  t.rect(382, 120, 27, 19, walls)
  t.poly([367, 120, 381, 106, 402, 106, 417, 120], roof)
  t.path([368, 120, 381, 106, 402, 106, 417, 120], sunlit)
  t.rect(370, 120, 45, 2, wood)
  window(389, 124)
  // Timber flume behind the wheel.
  t.line(264, 93, 300, 93, ink, 1)
  t.line(266, 92, 301, 92, oak)
  t.line(270, 96, 295, 103, wood)
  t.line(291, 82, 291, 97, wood)
  t.line(293, 86, 293, 97, rust)
  if (k === 3) t.span(266, 297, 91, ice)
}
export function millScene(t: Tile, k: number) {
  const rng = random(846257)
  hills(t, k, rng)
  tree(t, 144, 124, 17, k, rng, true)
  bridge(t, k, rng)
  for (const [x, y, r] of [
    [422, 135, 27],
    [449, 133, 33],
    [389, 138, 22],
    [280, 140, 19],
    [253, 145, 10],
    [89, 138, 23],
    [36, 129, 36]
  ]) {
    tree(t, x, y, r, k, rng)
  }
  moss(t, 0, 133, 115, 18, k, rng)
  moss(t, 0, 146, 90, 22, k, rng)
  moss(t, 252, 134, 228, 23, k, rng)
  moss(t, 330, 149, 150, 13, k, rng)
  cottage(t, k, rng)
  moss(t, 289, 145, 148, 9, k, rng)
  for (const [x, y, r] of [
    [16, 133, 34],
    [46, 149, 17],
    [72, 149, 11],
    [467, 156, 27],
    [426, 154, 18],
    [409, 155, 11]
  ]) {
    tree(t, x, y, r, k, rng)
  }
  // Planted island in the distance.
  for (let i = 0; i < 15; i++) {
    const x = floor(82 + rng() * 45),
      y = 135 + floor(rng() * 12)
    t.oval(x, y, 3, 2, grass[k][1])
    t.span(x - 2, x + 2, y - 2, grass[k][3])
  }
  for (const x of [93, 132, 197, 315, 381]) {
    const y = 164 + floor(rng() * 21)
    for (let n = 0; n < 7; n++) {
      const u = round(x + (rng() - 0.5) * 26),
        v = round(y + (rng() - 0.5) * 11)
      t.oval(u, v, 5, 2, grass[k][0])
      t.oval(u, v - 1, 5, 1, grass[k][2])
      t.pixel(u, v, grass[k][3])
      if (n === 3)
        t.stamp(u - 2, v - 5, ['..o..', 'p.o.p', 'pooop', '.pgp.'], {
          p: k === 3 ? ice : 0xff779b,
          o: k === 1 ? white : 0xffeea1,
          g: grass[k][3]
        })
    }
  }
}

function wheel(t: Tile, time: number, k: number) {
  const u = 279,
    v = 123,
    r = 23
  const foam = 0xb8fffb,
    race = tint(0x54c2ef, stream[k][3], 0.28)
  // Each scoop fills on the left and sheds its load on the way back up.
  for (let y = 94; y < 150; y++) {
    const d = y - 94
    const x = round(264 - Math.sqrt(d) * 5.6 + d * 0.49)
    const w = round(6 + sin(0.6 * d - 15 * time))
    t.span(x, x + w, y, race)
    if ((d + 64 - (floor(time * 36) % 8)) % 8 < 4) t.span(x + 2, x + 4, y, foam)
    t.pixel(x + w, y, ice)
    if (y > 125) t.span(x - 1, x, y, ice)
  }
  const angle = (-time * TAU) / 18
  function ring(x: number, radius: number, c: number, thick: number) {
    let p = x + radius,
      q = v
    for (let i = 1; i <= 56; i++) {
      const a = (TAU * i) / 56
      const xx = x + round(radius * cos(a)),
        yy = v + round(radius * sin(a))
      t.line(p, q, xx, yy, c, thick)
      p = xx
      q = yy
    }
  }
  ring(u - 5, r, ink, 2)
  ring(u - 5, r, wood, 1)
  for (let i = 0; i < 16; i++) {
    const a = angle + (TAU * i) / 16,
      x = cos(a),
      y = sin(a),
      sx = u + (r + 3) * x,
      sy = v + (r + 3) * y
    t.line(sx - 6, sy, sx, sy, ink, 2)
    t.line(sx - 6, sy - 1, sx, sy - 1, y > 0.1 ? wood : oak, 1)
    t.line(sx - 5, sy - 2, sx - 1, sy - 2, y < 0.25 ? biscuit : rust)
    t.line(u + (r - 1) * x, v + (r - 1) * y, sx, sy, ink, 1)
    t.line(u + r * x, v + r * y, sx, sy, oak)
    if (i % 2 === 0) {
      t.line(u, v, u + r * x, v + r * y, ink, 2)
      t.line(u, v, u + r * x, v + r * y, oak, 1)
      t.line(u, v - 1, u + r * x, v - 1 + r * y, rust)
    }
  }
  ring(u, r - 2, ink, 2)
  ring(u, r - 2, rust, 1)
  ring(u, r - 1, biscuit, 0)
  for (let i = 0; i < 16; i++) {
    const a = angle + (TAU * i) / 16,
      x = round(u + (r - 2) * cos(a)),
      y = round(v + (r - 2) * sin(a))
    t.pixel(x, y, ink)
    t.pixel(x, y + 1, biscuit)
  }
  for (const [size, c] of [
    [6, ink],
    [5, oak],
    [4, biscuit],
    [3, wood],
    [2, rust]
  ])
    t.oval(u, v, size, size, c)
  t.pixel(u - 1, v - 1, ivory)
  t.oval(u - 5, 151, 27, 2, race)
  t.span(244, 295, 151, ice)
  for (let i = 0; i < 33; i++) {
    const lifetime = (time * (1.13 + (i % 5) * 0.06) + i * 0.412) % 1
    const reach = sin(i * 3.54)
    const x = u - 7 + 18 * reach + lifetime * (reach * 7 - 5),
      y = 150 - sin(lifetime * Math.PI) * (i % 11) + sin(i * 5)
    if (i % 5 === 0) t.oval(x, y, 2, 1, race)
    t.span(x, x + 1, y, i % 2 ? ice : foam)
    t.span(x - 5, x - 2, 154 + sin(i * 50 + time * 2) * 2, i % 2 ? race : foam)
  }
  // Chimney smoke curls and dissipates. The clock ticks in miniature.
  for (let i = 0; i < 5; i++) {
    const p = (time / 6 + i / 5) % 1,
      x = 361 + 18 * p * p + sin(6 * p + time) * p * 6,
      y = 46 - 34 * p
    const c = tint(white, stream[k][6], 0.12 + 0.88 * p)
    const r = round((2 + sin(p * 3) * 3) * min(1, (1 - p) * 8))
    if (!r) continue
    t.oval(x, y, r, max(1, r - 1), c)
    t.oval(x + 2, y - 1, r * 0.8, r * 0.66, c)
  }
  for (const [r, h] of [
    [3, 720],
    [4, 60]
  ]) {
    const a = ((time + 295) / h) * TAU
    t.line(336, 79, 336 + sin(a) * r, 79 - cos(a) * r, ink)
  }
}
const duck = [
  '............####.....',
  '...........#wwww#....',
  '..........#wwwwww#...',
  '..........#wwww#w#...',
  '..........#wwpwwwrrr.',
  '..........#wwwss#rr..',
  '.##.....##wwwwww#....',
  '.#s#####wwwwwww#.....',
  '..#wwwwwwwwwwww#.....',
  '..#wswwwsswwwww#.....',
  '...#wssswwwwwws#.....',
  '....#wwwwwwwss#......',
  '.....#sssssss#.......',
  '......#######........'
]
const duckling = [
  '......##....',
  '.....#yy#...',
  '....#yyyy#..',
  '....#yy#yr..',
  '.#..#ypy#rr.',
  '.###yyyy#...',
  '..#yyyys#...',
  '...#sss#....',
  '....###.....'
]
const ducks = [duck, duckling].map((sprite, i) => {
  const art = new Tile(sprite[0].length, sprite.length)
  art.stamp(0, 0, sprite, {
    '#': ink,
    p: 0xff8a8a,
    r: 0xff8441,
    w: white,
    s: i ? 0xffb741 : 0xbfd3ed,
    y: 0xffec60
  })
  return art
})
function swim(t: Tile, time: number, k: number) {
  const phase = (time + 26) % 142
  const right = phase < 71
  const dir = right ? 1 : -1
  const base = (right ? phase : 142 - phase) * 8.1 - 48
  for (let i = 0; i <= 3; i++) {
    const x = round(base - dir * (i === 0 ? 0 : 7 + i * 17) + sin(time * 0.68 - i) * 2)
    const y = round(170 + sin(x * 0.037) * 3 + sin(time * 2.7 - i) + i * 1.3)
    if (x < 0 || x >= 480) continue
    const art = ducks[i ? 1 : 0]
    // A little wedge of sky and a broken reflection in the wake.
    const shadow = stream[k][3]
    const spray = tint(stream[k][6], white, 0.6)
    const r = i ? 6 : 10
    t.oval(x, y, r, 1, shadow)
    t.line(x - dir * r, y, x - dir * (r + 6), y - 1, spray)
    t.line(x - dir * r, y + 1, x - dir * (r + 6), y + 2, spray)
    t.span(x - r + 2, x + r - 2, y + 1, spray)
    for (let j = 3; j < (i ? 6 : 9); j += 2) {
      const m = x + sin(time * 3 - j) * 2,
        w = (r - j * 0.7) * 0.72
      t.span(m - w, m + w, y + j, tint(stream[k][4], i ? biscuit : ice, 0.56))
    }
    t.paste(art, x - r, y - art.h + 1, !right)
    if (!i && sin(time * 3.3) > 0.62) {
      t.line(x - 5 * dir, y - 4, x - dir, y - 4, white)
      t.line(x - 6 * dir, y - 5, x - 2 * dir, y - 3, 0xbfd3ed)
    }
  }
}
export function millFrame(t: Tile, time: number, k: number) {
  const p = stream[k]
  for (let i = 0; i < 40; i++) {
    const x = round((i * 183.7 + time * (3 + cos(i) * 2)) % 490) - 7,
      y = round(173 + 15 * sin(i * 11.35) + 3 * cos(i * 0.31))
    if (y < 168 && (x < 91 || x > 317)) continue
    const strength = 0.5 + 0.5 * sin(time * 2 + i)
    if (strength > 0.12) t.span(x, x + 7 * strength, y, tint(p[5], p[8], 0.07 + strength * 0.46))
  }
  wheel(t, time, k)
  swim(t, time, k)
}
