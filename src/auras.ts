import { Tile, ink } from './pixels.ts'
import { TAU } from './math.ts'

// The badge, printed emblem and larger particles share the same pixel map.
const swatches = {
  x: ink,
  w: 0xffffff,
  c: 0xe8fff9,
  i: 0x78eaff,
  b: 0x488aff,
  d: 0x5141b4,
  g: 0x41f0a7,
  l: 0xbfff77,
  t: 0x08ad9f,
  u: 0x3770bd,
  y: 0xffde37,
  h: 0xfff998,
  o: 0xff912d,
  r: 0xec4870,
  a: 0xa43e7b,
  p: 0xff80a5,
  f: 0xffc8de,
  v: 0xb092ff,
  m: 0xff94ee
}
function badge(rows: string[]) {
  const t = new Tile(15, 15)
  t.stamp(Math.floor((15 - rows[0].length) / 2), Math.floor((15 - rows.length) / 2), rows, swatches)
  return t.outline()
}
const firefly = badge([
  '.....x.x.....',
  '......x......',
  '.ww..xxx..ww.',
  'wiiwxwxwxwiiw',
  'ccciuxxxuiccc',
  '..bbxyyyxbb..',
  '.wwxyhhhyxww.',
  '..ixhwwwhxi..',
  '...xhhwhhx...',
  '....lyyyl....',
  '.....lll.....'
])
const sakura = badge([
  '.....p.p.....',
  '....pwfwp....',
  '....pwffp....',
  '.pp.pfffp.pp.',
  'pwfprfffrpfwp',
  'pwwfrphprfwwp',
  '.pffphyhpffp.',
  '..rppphpppr..',
  '..pfrrprrfp..',
  '..pwffrffwp..',
  '..pffprpffp..',
  '...pp...pp...'
])
const comet = badge([
  '............h',
  '...........hi',
  '..........wib',
  '....o....wiv.',
  '...yhy..wib..',
  '...yhy.wiv...',
  'oyyhwhyyob...',
  '.yhwwwhyv....',
  '..yhhhy......',
  '..yhyhy......',
  '.oyy.yyo.....',
  '.oo...oo.....'
])
const aurora = badge([
  '..........c..',
  '.........cw..',
  '....c....cg..',
  '...cw...cigw.',
  '..cigw..iggw.',
  '.ciggwwwgglt.',
  '.igggccggtt..',
  'cggtgggttub..',
  'gttbigttubd..',
  'tbubiibv.d...',
  'bu.d.bvd.....',
  '.d...vd......'
])
const moon = badge([
  '....vvv......',
  '..vvwwv...h..',
  '.vcwwv...hyh.',
  '.vwciv....h..',
  'vcwiv........',
  'vwiiv.....c..',
  'vciiv....ccc.',
  'vviivv....c..',
  '.viiicvv...v.',
  '.dviiiicvvvi.',
  '..dvviiiiiv..',
  '....dvvvvv...',
  '......dd.....'
])
const rainbow = badge([
  '....rrrrr....',
  '..rrooooorr..',
  '.rooyyyyyoor.',
  '.roygggggyor.',
  'royggiibigyor',
  'roygibbbigyor',
  'oygibvvvbigyo',
  'oygib...bigyo',
  '.www.....www.',
  'wcwcw...wcwcw',
  '.ccc.....ccc.'
])
export const glowArt = [firefly, sakura, comet, aurora, moon, rainbow]
export const descriptions = [
  'Little lights hover near its fins.',
  'Pink blossoms drift down with the current.',
  'A tiny comet skips along its wake.',
  'Mint and lilac lights ripple behind its tail.',
  'Crescents rise and fade like the moon.',
  'A rainbow follows every turn.'
]
type Draw = (x: number, y: number, w: number, alpha: number, stamp: number) => void

export function trail(draw: Draw, glow: number, face: number, time: number, seed: number, night: number) {
  const size = 0.87 + 0.13 * night
  const pulse = time * (glow === 3 ? 0.72 : 0.44) + seed
  for (let i = 0; i < (glow === 6 || glow === 4 ? 5 : 3); i++) {
    const p = (pulse + i / 3) % 1,
      angle = p * TAU
    const sparkle = Math.sin(Math.PI * p)
    const wave = Math.cos(time * 2.13 + i * 2.23 + seed)
    const tiny = 36 + glow,
      large = 124 + glow
    if (glow === 1) {
      const k = angle + i * 0.09
      draw(
        -face * (0.51 + 0.092 * Math.sin(k)),
        0.206 * Math.cos(k) + 0.043 * wave,
        0.107 + 0.046 * sparkle,
        sparkle,
        tiny
      )
    } else if (glow === 2) {
      draw(
        -face * (0.36 + 0.31 * p + 0.052 * wave),
        0.3 - 0.62 * p,
        0.122 + 0.069 * sparkle,
        size * sparkle,
        i === 1 ? tiny : large
      )
    } else if (glow === 3) {
      const s = (pulse % 1) * 0.42 + 0.34
      draw(
        -face * (s + i * 0.105),
        0.22 * Math.sin(s * 7) + 0.045 * i,
        0.21 - i * 0.054,
        Math.sin(Math.PI * (pulse % 1)) * (1 - i * 0.18),
        i ? tiny : large
      )
    } else if (glow === 4) {
      draw(
        -face * (0.424 + i * 0.074),
        0.127 * Math.sin(time * 2.8 - 1.2 * i + seed),
        0.165 - 0.012 * i,
        0.9 - 0.12 * i,
        i === 1 ? large : i % 2 ? 41 : 40
      )
    } else if (glow === 5) {
      draw(
        -face * (0.44 + 0.18 * p + 0.08 * wave),
        -0.135 + 0.54 * p,
        0.102 + 0.084 * sparkle,
        sparkle,
        i === 0 ? large : tiny
      )
    } else if (glow === 6) {
      const tint = 1 + ((Math.floor(time * 1.7 + seed) + i) % 6)
      draw(
        -face * (0.418 + i * 0.078),
        0.09 * Math.sin(time * 3.7 + 0.61 * i),
        0.135 - 0.01 * i,
        0.77 + 0.17 * wave,
        i === 2 ? large : 36 + tint
      )
    }
  }
}
