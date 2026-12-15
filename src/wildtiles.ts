import { Tile, ink, tint } from './pixels.ts'
import { TAU } from './math.ts'

const foam = 0xfcffff,
  aqua = 0xa9ffff,
  plum = 0x5e45ad,
  coral = 0xff6981
// Each pod contracts its bell before the swim stroke. Four thin arms
// follow that motion with increasing delay toward the tips.
function jelly(frame: number, rose: boolean) {
  const p = (frame * TAU) / 8
  const tile = new Tile(28, 30)
  const low = rose ? 0x974bc2 : 0x3e69c1
  const mid = rose ? 0xfe92e0 : 0x46cee9
  const light = rose ? 0xffd2f6 : 0x9affef
  const lip = rose ? 0xffbcdd : 0xd6fcff
  const squeeze = (1 - Math.cos(p)) * 0.5
  const rx = 11 - Math.round(3 * squeeze),
    ry = 8 + Math.round(2 * squeeze)
  const base = 12 + Math.round(2 * squeeze)
  for (const j of [-2, -1, 1, 2]) {
    const len = (Math.abs(j) === 2 ? 11 : 15) - Math.round(1.8 * squeeze)
    const x = 13.5 + rx * j * 0.34
    for (let i = 0; i < len; i++) {
      const c = i / len
      const a = x + Math.sin(p - 0.5 * i + j * 1.7) * (0.6 + c * 1.25) - j * c * 0.43
      const y = base + i
      const shade = i === len - 1 ? foam : i % 6 === 0 ? lip : light
      tile.pixel(a + (j < 0 ? -1 : 1), y, i < len - 1 ? mid : light)
      tile.pixel(a, y, shade)
    }
  }
  for (const sign of [-1, 1]) {
    tile.oval(13.5 + sign * rx * 0.32, base + 2, rx * 0.31, 2.7, low)
    tile.oval(13.5 + sign * rx * 0.32, base + 2, rx * 0.24, 2.4, light)
    tile.pixel(13.5 + sign * 4, base + 5, foam)
  }
  for (let dy = -ry; dy <= 1; dy++) {
    const w = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2))
    const y = base + dy
    const x = Math.min(rx, Math.max(3, w))
    tile.span(14 - x, 13 + x, y, dy < -2 ? foam : light)
    if (w > 2) {
      tile.span(15 - x, 12 + x, y, dy < -5 ? light : mid)
      if (dy > -4) tile.span(15 - x, 12 + x, y, tint(mid, low, 0.24))
      if (dy === -4) tile.span(17 - x, 11 + x, y, mid)
    }
  }
  const edge = 14 - rx
  for (let x = edge; x < 28 - edge; x++) {
    const y = base + Math.round(1.3 * Math.cos((x - edge) * 1.38))
    tile.span(x, x, y, foam)
    tile.pixel(x, y + 1, lip)
    tile.pixel(x, y + 2, low)
  }
  const peak = base - ry
  tile.rect(10, peak - 1, 8, 1, foam)
  tile.rect(9, peak + 1, 4, 1, foam)
  tile.rect(7, peak + 2, 3, 2, foam)
  tile.pixel(6, peak + 4, foam)
  tile.rect(15, peak + 2, 2, 1, foam)
  tile.pixel(19, peak + 3, light)
  for (const x of [10, 17]) {
    tile.rect(x, base - 3, 1, 2, ink)
    tile.rect(x + (x < 13 ? -2 : 1), base - 2, 2, 1, rose ? 0xff709d : 0xfbb0eb)
  }
  tile.rect(13, base - 2, 2, 1, plum)
  return tile
}

function angel(frame: number) {
  const wing = new Tile(29, 28)
  const p = (TAU * frame) / 8
  const x = 14
  for (const sign of [-1, 1]) {
    // A sea angel swims upright with a pair of translucent paddles.
    for (let j = 10; j >= 0; j--) {
      const y = 13 + Math.cos(p) * (0.41 * j + 0.046 * j * j)
      const a = x + sign * (3 + j)
      const width = 1 + Math.sin(j * 0.31) * 2.3
      wing.oval(a, y, 1.2, width, aqua)
      wing.oval(a, y, 1, width * 0.69, j % 4 === 1 ? foam : 0x85dbff)
      wing.pixel(a, y - width, foam)
    }
    const u = x + 4 * sign
    wing.line(u, 8, u + sign, 3, foam, 1.6)
    wing.line(u, 7, u + sign, 3, 0xffb09a, 0.8)
    wing.rect(u + sign - 1, 2, 3, 2, coral)
  }
  for (let i = 0; i < 14; i++) {
    const a = x + Math.sin(p - i * 0.39) * (i / 6.6),
      w = 4.9 - i * 0.31,
      y = 13 + i
    wing.span(a - w, a + w, y, aqua)
    if (i < 12) wing.span(a - w + 1, a + w - 1, y, foam)
    if (i < 9) wing.span(a - w + 2, a + w - 2, y, i < 6 ? coral : 0xffae71)
  }
  wing.oval(x, 9, 6.8, 5.3, 0x5396d6)
  wing.oval(x, 9, 6.3, 4.8, aqua)
  wing.oval(x, 8.5, 5.3, 4.3, foam)
  wing.rect(12, 6, 5, 1, 0xffcdc4)
  wing.rect(10, 9, 1, 2, plum)
  wing.rect(18, 9, 1, 2, plum)
  wing.rect(9, 11, 2, 1, 0xff9aab)
  wing.rect(18, 11, 2, 1, 0xff9aab)
  wing.rect(13, 11, 3, 1, coral)
  wing.pixel(13, 15, foam)
  return wing
}
function sunny(frame: number) {
  const tile = new Tile(14, 11)
  const flash = frame === 1 || frame === 2
  const f = flash ? 0xffcf56 : 0x80deef
  const light = flash ? 0xfff7ce : 0xd2fffc
  tile.stamp(
    0,
    2,
    [
      '......ss......',
      '.....slllll...',
      '..l.lllllfll..',
      '..swwwwwwwkww.',
      '..s.ffffffff..',
      '....sssssss...',
      '.......s......'
    ],
    { s: 0x5099c6, f, l: light, w: foam, k: ink }
  )
  if (frame % 3 === 0) tile.line(2, 5, 1, 5, f, 1)
  else {
    tile.line(3, 5, 0, 2, f)
    tile.line(3, 5, 0, 8, light)
    tile.rect(1, 3, 1, 5, light)
  }
  return tile
}
function glimmer(frame: number) {
  const tile = new Tile(15, 15)
  const len = 2 + frame
  const edge = frame % 2 === 0 ? 0x62fbff : 0xcb9cff
  tile.oval(7, 7, 1.68 + frame * 0.63, 1.68 + frame * 0.63, 0x2f95e9)
  tile.line(7 - len, 7, 7 + len, 7, edge)
  tile.line(7, 7 - len, 7, 7 + len, edge)
  tile.oval(7, 7, 1 + frame * 0.42, 1 + frame * 0.42, edge)
  tile.oval(7, 7, 1 + frame * 0.24, 1 + frame * 0.24, foam)
  if (frame >= 4) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) tile.pixel(7 + a * 4, 7 + b * 4, aqua)
  }
  return tile
}

export const firstWild = 132
export const wildTiles = [
  ...Array.from({ length: 16 }, (_, i) => jelly(i % 8, i >= 8)),
  ...Array.from({ length: 8 }, (_, i) => angel(i)),
  ...Array.from({ length: 6 }, (_, i) => sunny(i)),
  ...Array.from({ length: 6 }, (_, i) => glimmer(i))
]
