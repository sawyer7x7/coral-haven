import { poolArt, nestArt } from './poolart.ts'
import { stardust } from './starart.ts'
import { shopHats } from './genetics.ts'
import { fieldArt } from './fieldart.ts'
import { rosettes } from './rosettes.ts'
import { atlasRows, atlasWidth, cellX, cellY } from './spritegrid.ts'
import { toyTiles } from './toyart.ts'
import { stoneArt } from './stoneart.ts'
import { helperTiles, crumbTile } from './helpart.ts'
import { wildTiles } from './wildtiles.ts'
import { glowArt } from './auras.ts'
import { guestTiles } from './guests.ts'
import { driftTiles } from './drift.ts'
import { Tile, ink } from './pixels.ts'
import { motifs, hats, decorSprites, flame } from './keepsakes.ts'
import { glowColors } from './anatomy.ts'
import { heart } from './art.ts'

const white = 0xfffdf1
const cheeks = 0xff6f80
const eyes = 0x271745

function starfish(blink: boolean) {
  const b = new Tile(31, 29)
  const edge = [
    15, 1, 17, 2, 20, 9, 28, 9, 29, 11, 28, 13, 23, 18, 25, 25, 23, 27, 20, 26, 15, 23, 8, 27, 5, 26, 5, 23, 7,
    18, 1, 13, 1, 10, 3, 9, 10, 9, 13, 3
  ]
  b.poly(edge, 0xe43c46)
  const hi = [
    15, 1, 17, 2, 20, 9, 27, 9, 28, 11, 22, 17, 24, 23, 22, 24, 15, 21, 9, 24, 6, 24, 8, 17, 2, 12, 2, 10, 10,
    9, 13, 3
  ]
  b.poly(hi, 0xff802c)
  b.poly([15, 2, 16, 2, 20, 10, 27, 10, 21, 16, 22, 21, 15, 19, 8, 21, 10, 16, 3, 11, 11, 9], 0xffb736)
  b.poly([15, 2, 16, 3, 17, 7, 19, 10, 26, 10, 17, 13, 11, 13, 5, 11, 11, 10], 0xffdf55)
  b.path([3, 10, 10, 10, 12, 8, 14, 3, 16, 2], 0xffee91)
  b.span(20, 25, 10, 0xffea80)
  b.span(7, 10, 17, cheeks)
  b.span(20, 23, 17, cheeks)
  b.span(8, 9, 18, 0xff8088)
  b.span(21, 22, 18, 0xff8088)
  for (const x of [9, 19]) {
    if (blink) b.stamp(x, 14, ['.x.', 'x.x'], { x: eyes })
    else b.stamp(x, 12, ['.x.', 'xwx', 'xxx', 'xxx', '.x.'], { x: eyes, w: white })
  }
  b.stamp(13, 16, ['x...x', '.xxx.'], { x: eyes })
  b.pixel(15, 5, white)
  b.rect(14, 7, 2, 2, 0xfffb99)
  b.span(7, 8, 22, 0xffcd53)
  b.span(21, 22, 22, 0xffcb54)
  return b.outline()
}

function shell(shut: number) {
  const b = new Tile(32, 32)
  const dark = 0x752887,
    pink = 0xff69b1,
    shade = 0xd447ad,
    peach = 0xffb2c9
  if (shut !== 2) {
    const lengths = [0, 1, 2, 3, 3, 2, 1]
    for (let i = -3; i <= 3; i++) {
      const len = lengths[i + 3] + 3
      const x = 15 + i * 3.3,
        y = 10 - len
      b.line(15, 20, x, y + 4, ink, 4.25)
      b.line(15, 19, x, y + 4, dark, 3.5)
      b.line(15, 17, x, y + 4, pink, 3.18)
      b.line(15, 16, x + 0.35, y + 3.5, peach, 2)
      b.span(x - 1, x + 1, y + 2, 0xffebec)
    }
    b.oval(15, 18, 12, 5.9, ink)
    b.oval(15, 18, 11, 4.9, dark)
    b.oval(15, 18, 9, 3.4, 0x57116d)
    // Iridescent pearl
    b.oval(15, 16, 6.6, 6.6, ink)
    b.oval(15, 16, 5.55, 5.55, 0x9388eb)
    b.oval(15, 15, 5, 4.65, 0x8cf5ff)
    b.oval(15, 14, 4.45, 3.5, 0xfff5ff)
    b.rect(12, 13, 2, 2, white)
    if (shut === 1)
      b.stamp(8, 7, ['...w...', '...w...', '..www..', 'wwwwwww', '..www..', '...w...', '...w...'], { w: white })
  } else {
    b.oval(15, 19, 13, 6, ink)
    b.oval(15, 19, 12, 5, shade)
    b.oval(15, 18, 11, 4, pink)
    b.span(7, 21, 16, peach)
    for (let i = 0; i < 4; i++) b.line(10 + i * 3, 14, 8 + i * 4, 18, 0xffd5dc)
  }
  const lip = new Tile(32, 32)
  lip.poly([2, 19, 5, 19, 9, 20, 21, 20, 25, 19, 28, 19, 28, 22, 23, 28, 19, 29, 11, 29, 7, 27, 2, 22], dark)
  lip.poly([2, 19, 7, 19, 9, 20, 21, 20, 24, 19, 28, 19, 27, 22, 21, 27, 11, 27, 3, 22], shade)
  lip.poly([3, 19, 8, 20, 22, 20, 27, 19, 26, 21, 21, 25, 10, 25, 4, 21], pink)
  lip.span(8, 22, 20, peach)
  lip.span(3, 7, 19, white)
  lip.span(23, 27, 19, white)
  lip.pixel(5, 21, peach)
  lip.rect(10, 22, 2, 3, eyes)
  lip.rect(19, 22, 2, 3, eyes)
  lip.stamp(14, 24, ['x.x', '.x.'], { x: eyes })
  lip.span(7, 9, 24, peach)
  lip.span(21, 23, 24, peach)
  b.paste(lip.outline(), 0, 0)
  return b
}

function crab(frame: number) {
  const t = new Tile(32, 24)
  const light = 0xffb069,
    red = 0xff5940,
    shade = 0xcc2745
  for (const sign of [1, -1]) {
    for (let j = 0; j < 3; j++) {
      const x = 15.5 + (8 - j) * sign
      t.line(x, 15 + j, x + 4 * sign, 15 + j * 3, red)
      t.line(x + 4 * sign, 15 + j * 3, x + (4 + (frame % 2)) * sign, 16 + j * 3, shade)
    }
    const x = round(15.5 + 11.5 * sign),
      y = 6 + (sign > 0 ? frame : 2 - frame)
    t.line(x, y + 2, 15 + sign * 7, 13, shade, 1.6)
    t.oval(x, y, 3.7, 3.6, shade)
    t.oval(x, y - 1, 3.7, 3.2, red)
    t.span(x - 2, x + 2, y - 3, light)
    t.rect(x - 1, y - 5, 3, 4, 0)
    t.pixel(x, y - 1, 0)
  }
  t.oval(15.5, 14, 9.35, 5.8, shade)
  t.oval(15.5, 13, 9.15, 5.5, red)
  t.oval(15.5, 11, 7.8, 3.66, 0xff7353)
  t.span(12, 19, 8, light)
  for (const x of [11, 20]) {
    t.oval(x, 9, 2.5, 3.35, white)
    t.rect(x - 1, 8, 3, 4, eyes)
    t.pixel(x, 8, white)
    t.span(x - 2, x + 1, 14, 0xff9991)
  }
  t.stamp(13, 14, ['x...x', '.xxx.'], { x: eyes })
  return t.outline()
}
const { round } = Math
const shine = (gold: boolean) => {
  const t = new Tile(9, 11)
  t.stamp(
    0,
    0,
    [
      '....a....',
      '....a....',
      '....w....',
      '...awa...',
      '..awwwa..',
      'aawwwwwaa',
      '..awwwa..',
      '...awa...',
      '....w....',
      '....a....',
      '....a....'
    ],
    { a: gold ? 0xffdb59 : 0x75efff, w: white }
  )
  return t
}
function nap() {
  const t = new Tile(9, 11)
  t.stamp(1, 2, ['wwwwwww', '.....ww', '....ww.', '...ww..', '..ww...', '.ww....', 'wwwwwww'], { w: 0xf7fbff })
  return t.outline(0x504aae)
}
// A sandy perch, shared by the two creatures resting on the side shelves.
function ledge() {
  const t = new Tile(32, 32)
  t.oval(15.5, 17, 14.5, 4.6, ink)
  t.oval(15.5, 17, 13.8, 3.8, 0x954779)
  t.oval(15.5, 16, 14.5, 3.7, 0xee8969)
  t.oval(15.5, 15, 13.8, 3.46, 0xffd886)
  t.oval(15.5, 14.5, 12.9, 2.85, 0xffefac)
  t.oval(15.5, 15, 8.6, 1.8, 0xdf8a6a)
  t.span(10, 21, 15, 0xad5563)
  t.span(3, 5, 15, white)
  t.pixel(7, 16, white)
  t.pixel(23, 17, white)
  t.span(3, 5, 18, 0xffbd71)
  t.span(19, 23, 18, 0xffbd71)
  return t.outline()
}
function shadow() {
  const t = new Tile(32, 32)
  t.oval(15.5, 15.5, 13.8, 2.67, 0x743b67)
  return t
}
// Positions correspond to particle types starting at 5. Each badge uses
// a square texel cell with a transparent margin to its nearest neighbour.
export const friendArt = [starfish(false), shell(1), crab(1)]
export function trinkets() {
  const sprites = [
    heart(),
    starfish(false),
    starfish(true),
    shell(0),
    shell(1),
    shell(2),
    crab(0),
    crab(1),
    crab(2),
    shine(false),
    shine(true),
    nap(),
    ledge(),
    shadow(),
    ...decorSprites.slice(0, 6).flat(),
    ...hats.slice(0, 6),
    ...glowColors.slice(1).map(flame),
    motifs.egg,
    motifs.crack,
    ...driftTiles,
    ...guestTiles,
    motifs.level,
    ...hats.slice(6, shopHats.length),
    ...decorSprites.slice(6).flat(),
    motifs.pearl,
    motifs.notes,
    ...glowArt,
    motifs.post,
    ...wildTiles,
    ...helperTiles,
    crumbTile,
    ...stoneArt,
    ...rosettes,
    ...fieldArt,
    ...hats.slice(shopHats.length),
    ...stardust,
    ...toyTiles,
    ...poolArt,
    ...nestArt
  ]
  const map = new Tile(atlasWidth, 32 * atlasRows)
  sprites.forEach((sprite, j) => {
    const s = Math.floor(30 / Math.max(sprite.w, sprite.h)) || 1
    const x = cellX(j) + Math.floor((32 - s * sprite.w) / 2)
    const y = cellY(j) + Math.floor((32 - s * sprite.h) / 2)
    for (let a = 0; a < sprite.w; a++)
      for (let b = 0; b < sprite.h; b++)
        if (sprite.get(a, b)) map.rect(x + a * s, y + b * s, s, s, sprite.get(a, b))
  })
  return map
}
