import { ink, Tile, snow } from './pixels.ts'
import { firstStone, stoneArt } from './stoneart.ts'
export const firstPin = firstStone + stoneArt.length
export { atlasRows } from './spritegrid.ts'
// Shadow, braid and satin highlight for each of the twelve shows.
const silk = [
  [0xbb4b47, 0xff8950, 0xffdf85],
  [0xad3764, 0xf95880, 0xffb3b6],
  [0x206580, 0x2acbb6, 0x97ffd9],
  [0x7038a5, 0xb966f5, 0xf2bcfa],
  [0x284da6, 0x357ded, 0x8bdcff],
  [0x972e64, 0xd06891, 0xffbfba],
  [0x207473, 0x63ce83, 0xd8ff86],
  [0xb02f54, 0xfa5940, 0xffc859],
  [0x423583, 0x6563ca, 0xd0a1ff],
  [0x1468aa, 0x4ccde6, 0xbdffff],
  [0x783e98, 0xb857bb, 0xffbbef],
  [0xa65927, 0xf5b337, 0xffec8b]
]
const emblems = [
  ['...xx....', '..xggx...', '..gggg.x.', '.gggggggx', '.gxgggggx', '.ggggg.x.', '..xxxx...'],
  ['.gg...gg.', 'gggg.gggg', 'gwggggggg', 'ggggggggg', '.ggggggg.', '..ggggg..', '...ggg...', '....g....'],
  ['g......g.', 'ggg..ggg.', 'gwgggggg.', 'gggxxggg.', 'ggg..ggg.', 'g..gg..g.', '..g..g...', '.g....g..'],
  [
    '....g....',
    '.g..g..g.',
    '..g...g..',
    '....g....',
    'gg.gwg.gg',
    '....g....',
    '..g...g..',
    '.g..g..g.',
    '....g....'
  ],
  ['...ggg...', '..gwggg..', '.ggg..g..', '.gg....gg', 'gggg..ggg', 'ggggggggg', '..gggg...'],
  ['....ggg..', '...gwggg.', '.ggggggg.', 'gwggggg..', 'ggggg....', '.gxxxg...', '..ggg....', '...g.....'],
  ['......gg.', '.....gg..', '.ggggggg.', '.gwwwwwg.', '.ggggggg.', '.gxggxgg.', '..ggxgg..', '..ggggg..'],
  ['....g....', '...ggg...', '..gggg.g.', '..gggggg.', '.gggwggg.', '.ggwwwgg.', '..gwwwg..', '...ggg...'],
  [
    '....g....',
    '....g....',
    '...ggg...',
    '..ggwgg..',
    'gggwwwggg',
    '..ggwgg..',
    '...ggg...',
    '....g....',
    '....g....'
  ],
  [
    '....g....',
    '.g..g..g.',
    '..g.g.g..',
    '...ggg...',
    'ggggwgggg',
    '...ggg...',
    '..g.g.g..',
    '.g..g..g.',
    '....g....'
  ],
  ['...gg....', '..gg.....', '.ggg...g.', '.ggg..ggg', '.ggg...g.', '.gggg....', '..gggggg.', '...gggg..'],
  ['....g....', 'g..ggg..g', 'gg.gwg.gg', 'ggggggggg', '.gggxggg.', '.ggggggg.', '.xxxxxxx.', '.ggggggg.']
]
function pin(index: number) {
  const t = new Tile(25, 30)
  const [deep, mid, pale] = silk[index]
  // Forked tails in alternating folds.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const y = 18 + i,
        base = 12 + sign * (5 + Math.floor(i * 0.35))
      t.span(base - 3, base + 3, y, deep)
      t.span(base - 2, base + 2, y, mid)
      t.pixel(base - sign * 2, y, pale)
      if (i >= 7) t.span(base - 1 - (i - 8), base + 1 + (i - 8), y, 0)
    }
  }
  t.outline()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const x = 12 + Math.round(8 * Math.cos(a)),
      y = 11 + Math.round(7 * Math.sin(a))
    t.oval(x, y, 3.2, 3.2, deep)
    t.oval(x, y - 1, 2.9, 2.35, mid)
    t.span(x - 1, x, y - 2, pale)
  }
  t.oval(12, 11, 9.1, 8.4, deep)
  t.oval(12, 10, 8.1, 7.6, 0xf2a443)
  t.oval(12, 9, 7.65, 6.7, 0xffdc61)
  t.oval(12, 10, 6.85, 6.55, 0xfff4bf)
  t.oval(12, 10, 6.45, 6.1, 0xfffae6)
  const mark = emblems[index]
  const symbol = new Tile(13, 13)
  symbol.stamp(2, 6 - Math.floor(mark.length / 2), mark, { x: ink, w: snow, g: index === 11 ? 0xffbd27 : mid })
  symbol.outline(deep)
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 13; x++) {
      const px = symbol.get(x, y)
      if (px) t.pixel(6 + x, 4 + y, px)
    }
  t.stamp(4, 3, ['..w..', '.www.', '..w..'], { w: snow })
  // Avoid outlining the ribbon tails twice.
  for (let y = 23; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.get(x, y) === ink) t.pixel(x, y, 0)
  return t.outline()
}
export const rosettes = emblems.map((_, i) => pin(i))
