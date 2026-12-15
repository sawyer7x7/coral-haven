// Each destination occupies the same continuous reef mesh. The landmarks
// sit between the distant shelves and the live coral beds. Only the small
// water, rock and plant palettes change, so the fish retain their colors.
import { millScene, millFrame, stream, bank } from './mill.ts'
import { mill } from './seasons.ts'
import { snowStation, snowFrame } from './station.ts'
import { port, portFrame } from './port.ts'
import { lanternFair, fairFrame } from './festival.ts'
import { Tile, tint } from './pixels.ts'
import { random, clamp, TAU } from './math.ts'

export const places = [
  {
    name: 'Home reef',
    level: 1,
    price: 0,
    info: 'The original turquoise reef, with a sunny patch of sand for the crab.'
  },
  {
    name: 'Lotus pond',
    level: 1,
    price: 85,
    info: 'Float under lily pads past a mossy arch and tiny lanterns.'
  },
  {
    name: 'Petal bay',
    level: 3,
    price: 105,
    info: 'Pink blossoms drift down from the branches of a sunken garden.'
  },
  {
    name: 'Crystal cave',
    level: 6,
    price: 150,
    info: 'A violet grotto of faceted crystals and twinkling blue light.'
  },
  {
    name: 'Honey grove',
    level: 8,
    price: 180,
    info: 'Tiny windows glow among the mushrooms of a warm amber forest.'
  },
  {
    name: 'Star harbor',
    level: 10,
    price: 220,
    info: 'An underwater observatory, a pale moon and a sky full of stars.'
  },
  {
    name: 'Snowbell station',
    level: 4,
    price: 110,
    info: 'A little red train carries sleepy passengers past snowy pines and a glowing chalet.'
  },
  {
    name: 'Pinwheel port',
    level: 7,
    price: 140,
    info: 'Look up from a hillside of turning windmills. A whale balloon floats over the harbor.'
  },
  {
    name: 'Lantern fair',
    level: 10,
    price: 225,
    info: 'Visit a moonlit night market for koi kites, floating lanterns and soft blossoms of light.'
  },
  {
    name: 'Clover mill',
    level: 11,
    price: 145,
    info: 'Follow a family of ducks past a turning waterwheel, from cherry blossoms to first snow. All four seasons included.'
  }
]
const { sin, cos, round } = Math
const colors = [
  [],
  [0x122e61, 0x0e526b, 0x13797b, 0x159693, 0x27bbb0, 0x51d6b9, 0x98f2bd, 0xd6ffba, 0xeaffdd],
  [0x321f71, 0x482e94, 0x604cb9, 0x8762d1, 0xb77bdf, 0xea9ddd, 0xffbbcb, 0xffddd3, 0xffefdb],
  [0x1e164b, 0x301c75, 0x382799, 0x4e34b7, 0x6553d8, 0x8168f1, 0x898ffe, 0xa7cafa, 0xcbf3ff],
  [0x33184d, 0x5e285c, 0x8a3860, 0xa95361, 0xcf7359, 0xef9555, 0xfcb760, 0xffdf88, 0xffefac],
  [0x171447, 0x201957, 0x292274, 0x323390, 0x3c41ac, 0x484ab7, 0x6662c8, 0x9976df, 0xe8a2d9],
  [0x162f68, 0x235695, 0x3e7fbb, 0x63aad4, 0x85cbea, 0x8ce6e4, 0xbcf9ed, 0xe4fff2, 0xfffbf5],
  [0x003967, 0x00799f, 0x0ca9bf, 0x19c8cf, 0x5ee5d2, 0x92f1cc, 0xc3f9ce, 0xfffcbc, 0xffffe4],
  [0x1b154c, 0x2a1e60, 0x482c78, 0x723a90, 0xa44c93, 0xc96093, 0xfc858b, 0xffad85, 0xffdf9e],
  ...stream
]
const ground = [
  [],
  [0x122957, 0x28516d, 0x227878, 0x48a37e, 0x85d18d, 0xc5f7a6],
  [0x271852, 0x60397f, 0xa24899, 0xe373a9, 0xffbed6, 0xffdee0],
  [0x141146, 0x392779, 0x4e46bb, 0x7169f2, 0xb29aff, 0xe1e4ff],
  [0x311b48, 0x5a294e, 0x9e3944, 0xd86437, 0xffaf43, 0xffee88],
  [0x161346, 0x34276f, 0x4040af, 0x5178df, 0x9aacee, 0xc7fcfc],
  [0x182052, 0x234e89, 0x4a85bb, 0x82c8eb, 0xc1f6fe, 0xf2ffff],
  [0x003863, 0x0e6e72, 0x27936c, 0x8ac65b, 0xd0e675, 0xffefbb],
  [0x23134a, 0x612462, 0x97376a, 0xce4667, 0xff8966, 0xffce8e],
  ...bank
]
function blendColors(tile: Tile, fn: (c: number) => number) {
  const memo = new Map<number, number>()
  const px = tile.color
  for (let i = 0; i < px.length; i++) {
    const code = px[i]
    let c = memo.get(code)
    if (!c) {
      c = fn(code)
      memo.set(code, c)
    }
    px[i] = c
  }
}
export function changeReef(t: Tile, place: number, groups: number[][], sand: number[]) {
  if (!place) return
  const palette = ground[place]
  const warm = [
    0,
    0xffedae,
    0xffbfd0,
    0xc8cbff,
    0xffb755,
    0xa6c4ff,
    0xe1fbff,
    0xffec9e,
    0xff9c8e,
    ...bank.map((p) => p[5])
  ][place]
  const table = new Map<number, number>()
  for (const [i, group] of groups.entries()) {
    for (const [j, c] of group.entries()) {
      const f = i < 3 ? 0.76 : i < 6 ? 0.55 : 0.33
      table.set(c, tint(c, palette[j], f))
    }
  }
  for (const [i, c] of sand.entries()) table.set(c, tint(c, i <= 2 ? palette[i + 1] : warm, 0.63))
  blendColors(t, (c) => table.get(c) ?? c)
}

function mixWater(t: Tile, place: number) {
  const p = colors[place]
  blendColors(t, (c) => {
    const tone = clamp((0.21 * (c >> 16) + 0.58 * ((c >> 8) & 255) + 0.21 * (c & 255)) / 255)
    const slot = Math.min(7.999, Math.max(0.12, tone * 8.63 - 0.72))
    const k = Math.floor(slot)
    return tint(p[k], p[k + 1], slot - k)
  })
}
function twinkle(t: Tile, x: number, y: number, c: number, r = 1) {
  t.line(x - r, y, x + r, y, c)
  t.line(x, y - r - 1, x, y + r + 1, c)
  t.pixel(x, y, 0xffffee)
}

function lotusPond(t: Tile) {
  const rng = random(1277)
  // Pads seen from below, with translucent veins and fine roots.
  function pad(x: number, y: number, r: number, blossom = false) {
    const n = Math.round(0.24 * r)
    const deep = 0x287571,
      light = 0x87d871
    const layer = new Tile(2 * r + 1, 2 * n + 3)
    layer.oval(r, n + 1, r, n, deep)
    layer.oval(r, n, r - 1, n - 1, 0x44b167)
    layer.oval(r, n - 1, r - 3, n - 2, light)
    for (let j = 0; j < 9; j++) {
      const a = (j * TAU) / 9 + 0.3
      layer.line(r, n, r + cos(a) * (r - 3), n + sin(a) * (n - 2), j % 2 ? 0x65bd6b : 0xb9e978)
    }
    layer.poly([r, n, r * 2, n - 2, r * 2, n + 2], 0)
    for (let i = 1; i < r; i += 3) layer.pixel(i, n + 1, 0xa0dc5f)
    t.paste(layer, x - r, y - n)
    t.path([x, y + 1, x + 1, y + 7, x - 4, y + 17, x - 4, y + 25, x - 1, y + 32], 0x37977c)
    for (let i = 0; i < 4; i++) {
      const root = x - 2 + round(rng() * 6)
      t.path([root, y + 2, root - 1, y + 9, root - 4, y + 9 + rng() * 12], 0x48ac71)
    }
    if (blossom) {
      for (const sign of [-1, 1]) {
        t.poly(
          [x, y + 1, x + sign * 12, y - 1, x + sign * 16, y - 7, x + sign * 8, y - 6, x + sign * 2, y - 4],
          0xff779f
        )
        t.path([x, y, x + sign * 8, y - 3, x + sign * 14, y - 6], 0xffcfcf, 1)
        t.oval(x + sign * 5, y - 6, 4, 6, 0xff92af)
        t.oval(x + sign * 4, y - 8, 3, 5, 0xffbcc3)
      }
      t.poly([x - 4, y - 5, x - 3, y - 11, x, y - 16, x + 3, y - 11, x + 4, y - 5, x, y - 2], 0xffedf0)
      t.oval(x, y - 3, 5, 2, 0xffc753)
      t.line(x - 3, y - 4, x + 2, y - 4, 0xfff18d)
    }
  }
  for (const data of [
    [9, 18, 32, 1],
    [76, 14, 24, 0],
    [129, 33, 28, 1],
    [169, 24, 15, 0],
    [258, 8, 39, 0],
    [337, 24, 31, 1],
    [383, 16, 18, 0],
    [453, 33, 40, 1]
  ])
    pad(data[0], data[1], data[2], !!data[3])
  const dark = 0x175773,
    base = 0x23807f,
    moss = 0x58b46d
  const x0 = 153,
    y0 = 192
  for (let i = -67; i <= 67; i++) {
    const y = y0 - round(66 * Math.sqrt(Math.max(0, 1 - (i / 67) ** 2)))
    const inner = y0 - round(51 * Math.sqrt(Math.max(0, 1 - (i / 51) ** 2)))
    const x = x0 + i
    t.rect(x, y, 1, inner - y + 7, dark)
    t.rect(x, y, 1, inner - y, base)
    if (i % 9 < 2) t.rect(x, y, 1, inner - y, 0x1d747a)
    t.rect(x, y - 3, 1, 6, 0x3aa266)
    t.rect(x, y - 4, 1, 4, moss)
    t.pixel(x, y - 5, 0x97d274)
    if (rng() < 0.32) t.rect(x, y + 2, 1, 3 + rng() * 14, 0x328c68)
  }
  for (let x = 90; x < 212; x += 13) {
    const y = y0 - round(66 * Math.sqrt(1 - ((x - x0) / 67) ** 2))
    t.rect(x - 1, y - 14, 4, 13, base)
    t.oval(x, y - 15, 3, 2, moss)
    t.span(x - 1, x + 1, y - 16, 0xcce586)
    if (x > 90) {
      const h = y0 - round(66 * Math.sqrt(1 - ((x - 13 - x0) / 67) ** 2))
      t.line(x - 13, h - 11, x, y - 11, base, 1)
    }
  }
  for (const [x, y] of [
    [115, 135],
    [179, 114],
    [351, 148],
    [381, 122]
  ]) {
    t.rect(x - 2, y, 5, 53, dark)
    t.rect(x - 1, y, 2, 48, base)
    t.rect(x - 7, y - 13, 15, 12, dark)
    t.rect(x - 5, y - 11, 11, 9, 0xffad47)
    t.rect(x - 4, y - 10, 9, 5, 0xffde80)
    t.rect(x - 1, y - 12, 2, 10, base)
    t.rect(x - 10, y - 2, 21, 4, dark)
    t.poly([x - 12, y - 12, x, y - 22, x + 12, y - 12], dark)
    t.path([x - 13, y - 13, x, y - 22, x + 12, y - 13], moss, 1)
    t.oval(x, y - 23, 2, 2, 0x95d869)
  }
}

function blossom(t: Tile, x: number, y: number, r: number) {
  const hue = [0xff85bc, 0xffacc3, 0xffd4d1]
  for (let j = 0; j < 5; j++) {
    const a = (j * TAU) / 5 - 1.57
    t.oval(x + cos(a) * r, y + sin(a) * r, r * 0.72, r * 0.85, hue[j % 3])
  }
  t.oval(x, y, Math.max(1, r * 0.65), Math.max(1, r * 0.65), 0xffdb6c)
  t.pixel(x - 1, y - 1, 0xfff5c5)
}
function petalBay(t: Tile) {
  const r = random(7331)
  const lilac = 0x8652a8
  for (const side of [0, 1]) {
    const reflect = (x: number) => (side ? 479 - x : x)
    for (const [x, y] of [
      [95, 148],
      [118, 163],
      [346, 129],
      [381, 139]
    ]) {
      if (x > 240 !== !!side) continue
      t.rect(x - 6, y, 13, 53, 0x7256b1)
      t.rect(x - 4, y, 7, 49, lilac)
      t.oval(x, y, 14, 8, 0xb280c9)
      t.oval(x, y - 5, 9, 6, 0xefa3ca)
    }
    // Blossomy branches reaching into the sunlit water.
    const offset = side ? -15 : 8
    for (const pts of [
      [-15, 42, 35, 51, 75, 33, 109, 41, 135, 23],
      [50, 43, 70, 64, 103, 59, 138, 78],
      [78, 33, 91, 12, 115, 4],
      [98, 36, 141, 46, 173, 41]
    ]) {
      const path = pts.map((v, i) => (i % 2 ? v + offset : reflect(v)))
      for (let j = 2; j < path.length; j += 2) {
        const width = Math.max(0.4, 4 - j * 0.52)
        t.line(path[j - 2], path[j - 1], path[j], path[j + 1], 0x613975, width + 1)
        t.line(path[j - 2], path[j - 1] - 1, path[j], path[j + 1] - 1, 0xad528f, width)
      }
    }
    for (const [u, v, radius] of [
      [16, 31, 36],
      [40, 54, 19],
      [103, 44, 15],
      [84, 18, 21],
      [134, 23, 17],
      [168, 40, 16],
      [142, 76, 12],
      [92, 60, 10],
      [101, 3, 26]
    ]) {
      const x = reflect(u),
        y = v + offset
      for (let j = 0; j < 16; j++) {
        const rx = radius * (0.18 + 0.32 * r())
        const px = x + (r() - 0.5) * radius * 1.45,
          py = y + (r() - 0.5) * radius * 0.97
        t.oval(px, py, rx, rx * 0.8, [0xc1529a, 0xf06fab, 0xff9ac2, 0xffb7c4][Math.floor(j / 4)])
        t.span(px - rx * 0.4, px + rx * 0.53, py - rx * 0.68, 0xffcccf)
      }
      for (let j = 0; j < 13; j++)
        blossom(t, x + (r() - 0.5) * radius * 2, y + (r() - 0.5) * radius * 1.27, r() < 0.73 ? 1 : 2.5)
    }
  }
  // A small arched garden pavilion on the far bank.
  const x = 343,
    y = 165
  const post = 0x72428e
  for (const px of [-23, -16, 16, 23]) t.rect(x + px - 2, y - 28, 4, 55, post)
  for (const v of [0, -19]) {
    const w = v === 0 ? 36 : 24
    t.poly(
      [
        x - w,
        y + v - 32,
        x - w * 0.7,
        y + v - 34,
        x - 4,
        y + v - 48,
        x,
        y + v - 57,
        x + 5,
        y + v - 48,
        x + w * 0.7,
        y + v - 34,
        x + w,
        y + v - 32,
        x + w - 5,
        y + v - 27,
        x - w + 5,
        y + v - 27
      ],
      0x8c448d
    )
    t.path(
      [
        x - w,
        y + v - 34,
        x - w + 6,
        y + v - 32,
        x - 3,
        y + v - 47,
        x,
        y + v - 54,
        x + 4,
        y + v - 47,
        x + w - 7,
        y + v - 32,
        x + w,
        y + v - 34
      ],
      0xffadbb,
      1
    )
    t.span(x - w + 4, x + w - 4, y + v - 27, 0xf498a5)
    t.oval(x, y + v - 56, 2, 2, 0xffd78f)
  }
  t.rect(x - 28, y + 2, 57, 35, post)
  t.rect(x - 32, y, 65, 4, 0xe581a8)
  for (const dx of [-15, 15]) {
    t.line(x + dx, y - 27, x + dx, y - 13, post)
    t.oval(x + dx, y - 18, 4, 5, 0xff806e)
    t.rect(x + dx - 2, y - 21, 4, 6, 0xffde80)
  }
}

function cave(t: Tile) {
  const r = random(1236)
  const hues = [
    [0x322281, 0x633bc3, 0x967bff, 0xc496ff, 0xffdaff],
    [0x23277e, 0x344cd4, 0x4887e5, 0x68d5ff, 0xbdfeff],
    [0x492288, 0x8735bd, 0xe265f3, 0xffa1ed, 0xffd6d5]
  ]
  function prism(x: number, y: number, h: number, w: number, lean: number, c: number[], direction = 1) {
    const top = y - h * direction,
      tip = x + lean,
      f = y - h * 0.74 * direction
    const p = [x - w, y, tip - w, f, tip, top, tip + w, f, x + w, y]
    t.poly(p, c[1])
    t.poly([x - w, y, tip - w, f, tip, top, tip + 1, f - 2, x + 3, y], c[2])
    t.poly([tip - w, f, tip, top, tip + w, f, tip + 1, f + direction * 6], c[3])
    t.path([...p, x - w, y], c[0])
    t.path([x - w, y, tip - w, f, tip, top, tip + 1, f + direction * 6, x + 3, y], c[3])
    t.path([tip - w, f, tip, top, tip + w, f], c[4])
    t.line(tip - w, f, tip + 1, f + direction * 6, c[4])
    t.line(tip + 1, f + direction * 6, tip + w, f, c[2])
    if (h > 40) {
      t.line(tip - w * 0.45, f + direction * 5, tip - w * 0.43, f + direction * 10, c[4])
      t.pixel(tip - w * 0.43, f + direction * 13, c[4])
      twinkle(t, tip + 1, top, c[4], 2)
    }
  }
  for (let i = 0; i < 78; i++) {
    const x = r() * 480,
      y = 190 - 28 * Math.abs(x / 240 - 1)
    prism(x, y, 10 + 18 * r(), 3 + 5 * r(), 6 - r() * 12, [0x342794, 0x322580, 0x3d328d, 0x473caa, 0x5549be])
  }
  for (const d of [1, -1]) {
    const base = d > 0 ? 199 : -3
    for (const side of [1, -1]) {
      const x = side === 1 ? 0 : 480
      for (let i = 0; i < 24; i++) {
        const u = x + side * r() * 161
        const h = 8 + Math.pow(r(), 1.7) * (d > 0 ? 49 : 42)
        prism(u, base, h, 4 + r() * 6, side * r() * 20, hues[Math.floor(r() * 3)], d)
      }
    }
  }
  for (const [x, h, w, dx, k] of [
    [109, 89, 16, -10, 0],
    [128, 102, 12, 18, 1],
    [110, 62, 17, 41, 2],
    [172, 38, 10, 7, 1],
    [352, 119, 15, 4, 2],
    [344, 98, 10, -33, 0],
    [324, 63, 12, -36, 1],
    [364, 54, 13, 15, 1]
  ]) {
    prism(x, 193, h, w, dx, hues[k])
  }
  for (let j = 0; j < 140; j++) {
    const x = r() * 480,
      y = r() * 190
    if (r() < 0.052) twinkle(t, x, y, 0x93fbff, 1)
    else t.pixel(x, y, tint(t.get(round(x), round(y)), 0xefffd8, 0.44))
  }
}

function autumn(t: Tile) {
  const r = random(10784)
  const cap = (x: number, y: number, w: number, h: number, p: number[]) => {
    t.oval(x, y, w, h, p[0])
    t.oval(x, y - 2, w - 2, h - 2, p[1])
    t.oval(x - w * 0.17, y - h * 0.24, w * 0.73, h * 0.63, p[2])
    t.oval(x - w * 0.22, y - h * 0.58, w * 0.37, h * 0.28, p[3])
    t.oval(x, y + h * 0.26, w * 0.97, h * 0.52, p[0])
    t.oval(x, y + h * 0.29, w * 0.88, h * 0.34, p[3])
    for (let i = 0; i < 8; i++) {
      const u = w * (r() - 0.5) * 1.43
      const v = r() * h * 0.49 + 0.25 * h
      t.oval(x + u, y - v, w * 0.09, h * 0.112, p[4])
    }
    for (let i = 0; i < 10; i++) {
      const u = w * (r() - 0.5) * 1.26
      t.line(x + u, y + h * 0.27, x + u * 0.76, y + h * 0.49, p[1])
    }
  }
  // Layered silhouettes give the little mushroom village a deep forest.
  for (let x = -12; x < 492; x += 12 + r() * 32) {
    const y = 127 + r() * 45,
      col = tint(0x7d3046, 0xcb6b51, r() * 0.82)
    t.rect(x - 3, y, 7, 83, col)
    t.oval(x, y, 10 + r() * 16, 6 + r() * 9, col)
  }
  function fungus(x: number, y: number, w: number, h: number, alt = false) {
    const p = alt
      ? [0x782b5e, 0xb13759, 0xe74664, 0xff9967, 0xffdfb0]
      : [0x883348, 0xb94e36, 0xf57a29, 0xffb73c, 0xfffad3]
    const top = y - h
    t.poly([x - w * 0.5, y, x - w * 0.27, top, x + w * 0.27, top, x + w * 0.54, y], p[0])
    t.poly([x - w * 0.47, y, x - w * 0.24, top, x + w * 0.15, top, x + w * 0.38, y], 0xe08a52)
    t.poly([x - w * 0.4, y, x - w * 0.2, top, x - w * 0.03, top, x - 0.11 * w, y], 0xfcbc6a)
    const unit = w * 0.15
    for (const row of [1, 2]) {
      const v = top + h * row * 0.31
      if (w > 19) {
        t.oval(x, v, unit + 2, unit + 3, 0x70344a)
        t.oval(x, v, unit, unit + 1, 0xffde80)
        t.line(x - unit, v, x + unit, v, 0x9e4632)
        t.line(x, v - unit, x, v + unit, 0x9e4632)
      }
    }
    cap(x, top, w, w * 0.59, p)
  }
  for (const [x, y, w, h, a] of [
    [81, 184, 26, 72, 1],
    [148, 195, 34, 63, 0],
    [173, 198, 17, 45, 1],
    [186, 188, 11, 26, 0],
    [298, 196, 17, 42, 0],
    [340, 184, 39, 71, 1],
    [372, 196, 18, 55, 0],
    [415, 157, 24, 76, 1]
  ])
    fungus(x, y, w, h, !!a)
  for (const side of [0, 1]) {
    const reflect = (x: number) => (side ? 480 - x : x)
    t.path([reflect(-20), 51, reflect(44), 38, reflect(93), 55, reflect(158), 25], 0xac4551, 4)
    for (let i = 0; i < 69; i++) {
      const x = r() * 152,
        y = r() * 45 + 4
      const c = [0xcd4041, 0xf37139, 0xff9b2c, 0xffd044, 0xe35924][i % 5]
      t.oval(reflect(x), y, 5 + r() * 17, 3 + r() * 9, c)
      t.span(reflect(x) - 6, reflect(x) + 5, y - 4, 0xffcc58)
    }
  }
}
function starHarbor(t: Tile) {
  const r = random(9321)
  const moon = new Tile(64, 64)
  moon.oval(31, 32, 27, 27, 0xffad82)
  moon.oval(31, 30, 26, 25, 0xffde80)
  moon.oval(34, 28, 24, 23, 0xffefb0)
  moon.oval(42, 23, 23, 23, 0)
  t.paste(moon, 223, 20)
  for (let i = 0; i < 190; i++) {
    const x = r() * 480,
      y = r() * 165 + 9,
      c = [0xffef9f, 0x83f0e4, 0xfd9fdd, 0xe4d5ff][i % 4]
    if (r() < 0.09) twinkle(t, x, y, c, r() < 0.7 ? 1 : 2)
    else t.pixel(x, y, c)
  }
  for (const pts of [
    [100, 53, 122, 71, 140, 57, 156, 84, 121, 71, 111, 96],
    [283, 68, 307, 51, 328, 73, 331, 87, 311, 93, 280, 88]
  ]) {
    t.path(pts, 0x7c7bd3)
    for (let i = 0; i < pts.length; i += 2) twinkle(t, pts[i], pts[i + 1], 0xffc275, 1)
  }
  for (let i = 0; i < 15; i++) {
    const x = round(r() * 480),
      y = round(128 + r() * 41)
    t.rect(x - 5, y, 11, 70, 0x393396)
    t.poly([x - 7, y, x, y - 9, x + 7, y], 0x494bab)
    t.rect(x, y + 4, 2, 4, 0xe98ae0)
  }
  const dark = 0x1c2267,
    roof = 0x3235a1,
    warm = 0xffde80
  function tower(x: number, y: number, w: number, dome = false) {
    t.rect(x - w, y, w * 2 + 1, 200 - y, dark)
    t.rect(x - w + 2, y + 2, w, 195 - y, 0x4743ae)
    t.rect(x + 2, y, w - 5, 195 - y, 0x283a8a)
    for (let k = y + 12; k < 187; k += 14) {
      for (let j = x - w + 4; j < x + w - 3; j += 6) {
        t.rect(j - 1, k - 1, 5, 8, 0x252365)
        t.rect(j, k, 3, 5, r() < 0.63 ? warm : 0x7fc7de)
        t.pixel(j, k, 0xfff2b8)
      }
    }
    if (dome) {
      t.oval(x, y, w + 1, w, dark)
      t.oval(x, y, w - 2, w - 2, roof)
      t.oval(x - w * 0.18, y - 2, w * 0.65, w * 0.88, 0x7160d8)
      t.oval(x - w * 0.31, y - 6, w * 0.36, w * 0.38, 0xbc8bfc)
      t.line(x - w * 0.84, y - w * 0.5, x + w * 0.8, y + w * 0.48, dark, 1)
      t.line(x - w * 0.7, y - w * 0.54, x + w * 0.62, y + w * 0.29, 0x64cdeb)
      t.oval(x, y + w * 0.79, w + 3, 4, dark)
      t.oval(x, y + w * 0.7, w + 2, 3, warm)
      t.line(x, y - 2, x - 16, y - 17, dark, 5)
      t.line(x, y - 4, x - 16, y - 18, 0xf99960, 3)
      t.line(x, y - 7, x - 16, y - 21, warm)
      t.oval(x - 17, y - 19, 5, 6, 0x3467b3)
      t.oval(x - 18, y - 21, 3, 3, 0xadffff)
    } else {
      t.poly([x - w - 3, y + 2, x - 4, y - w, x, y - 2 * w, x + 6, y - w * 0.66, x + w + 3, y + 2], dark)
      t.poly([x - w, y, x, y - w * 1.58, x + 1, y], 0x7c5bd3)
      t.rect(x - w - 2, y + 1, w * 2 + 5, 3, 0xd3758d)
      t.span(x - w - 2, x + w + 2, y, warm)
      t.line(x, y - w * 1.7, x, y - 2 * w - 8, warm)
      twinkle(t, x, y - 2 * w - 9, warm)
    }
  }
  tower(94, 123, 11)
  tower(127, 149, 13)
  tower(170, 158, 10, true)
  tower(331, 144, 10)
  tower(365, 113, 25, true)
  tower(391, 134, 12)
  tower(414, 111, 9)
}

export function landmarks(t: Tile, place: number) {
  if (!place) return
  mixWater(t, place)
  if (animation(place)) {
    // The taller mountain and harbor silhouettes replace the distant
    // spires at the extreme edges of the original sea.
    for (let y = 43; y < 103; y++) {
      t.span(0, 26, y, t.get(27, y))
      t.span(452, 479, y, t.get(451, y))
    }
  }
  if (place >= mill) return millScene(t, place - mill)
  const paint = [lotusPond, petalBay, cave, autumn, starHarbor, snowStation, port, lanternFair][place - 1]
  paint(t)
}

// Ambient scenes play on the same eight-beat clock as their shop portraits.
const mills = stream.map((_, k) => (t: Tile, time: number) => millFrame(t, time, k))
export function animation(place: number) {
  if (place >= mill) return mills[place - mill]
  switch (place) {
    case 6:
      return snowFrame
    case 7:
      return portFrame
    case 8:
      return fairFrame
  }
}
export const motionStep = (place: number, seconds: number) => (animation(place) ? Math.floor(seconds * 8) : -1)
