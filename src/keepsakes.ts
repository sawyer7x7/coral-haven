import { souvenirArt } from './bonnets.ts'
import { crafts } from './workshop.ts'
import { Tile, ink, snow } from './pixels.ts'

const w = 0xfffbe6,
  cream = 0xffdc97,
  gold = 0xffc243,
  amber = 0xe57a25,
  coral = 0xff627d,
  cherry = 0xd23962
const mint = 0x52eac4,
  sea = 0x12a2a8,
  blue = 0x4678d3,
  navy = 0x373774,
  sky = 0x89edff
const light = 0xfdb4cf,
  purple = 0x7047ae,
  grape = 0xb48af6
const pal = {
  x: ink,
  k: navy,
  d: purple,
  v: grape,
  s: sky,
  b: blue,
  h: 0xffffff,
  w,
  l: light,
  r: coral,
  p: cherry,
  y: gold,
  a: amber,
  o: cream,
  m: mint,
  t: sea,
  g: 0x77db7c,
  f: 0x26ae79,
  u: 0xdcffa8
}
function grid(rows: string[]) {
  const size = Math.max(...rows.map((r) => r.length), rows.length)
  const t = new Tile(size, size)
  t.stamp(Math.floor((size - rows[0].length) / 2), Math.floor((size - rows.length) / 2), rows, pal)
  return t
}
function scallop() {
  const t = new Tile(19, 19)
  t.stamp(
    1,
    2,
    [
      '.......hhh.......',
      '....hhhwywhhh....',
      '..hhwwywywywwhh..',
      '.hoyyhoyyyohyyoh.',
      '.wyywyooyoooyyyw.',
      'hoyyoyyyyyyyoyyoh',
      'wyyyyyyyyyyyyyyyw',
      'oyyyyyyyyyyyyyyyo',
      'ayyyyyyyyyyyyyyya',
      '.ayyyyyyyyyyyyya.',
      '..aoyyyyyyyyyoa..',
      '...ayoyyyyyoaa...',
      '....aayyyyyaa....',
      '...aoyyyooyyoa...',
      '...aaa.....aaa...'
    ],
    pal
  )
  t.outline()
  t.rect(6, 9, 1, 2, ink)
  t.rect(12, 9, 1, 2, ink)
  t.stamp(8, 10, ['x.x', '.x.'], pal)
  t.span(4, 5, 11, coral)
  t.span(13, 14, 11, coral)
  return t
}
function star() {
  const t = new Tile(19, 19)
  t.poly([9, 1, 12, 6, 17, 7, 17, 8, 13, 12, 14, 17, 9, 15, 4, 17, 5, 12, 1, 8, 1, 7, 6, 6], amber)
  t.poly([9, 1, 12, 6, 17, 7, 13, 11, 13, 15, 9, 13, 5, 15, 6, 11, 1, 7, 7, 6], gold)
  t.path([3, 7, 7, 7, 9, 3], snow)
  t.span(7, 11, 7, 0xffed76)
  t.rect(7, 9, 1, 2, ink)
  t.rect(11, 9, 1, 2, ink)
  t.pixel(9, 11, ink)
  t.outline()
  return t
}
function storefront() {
  const t = new Tile(24, 24)
  t.rect(3, 7, 18, 14, 0xaf4962)
  t.rect(4, 10, 16, 9, cream)
  t.rect(5, 12, 6, 8, ink)
  t.rect(6, 13, 4, 7, 0x945782)
  t.span(6, 9, 13, 0xca8490)
  t.pixel(9, 16, gold)
  t.rect(12, 12, 7, 6, ink)
  t.rect(13, 13, 5, 4, blue)
  t.span(13, 17, 13, sky)
  t.span(13, 16, 14, sky)
  t.span(13, 15, 15, sky)
  t.span(12, 18, 18, amber)
  t.rect(2, 20, 20, 2, 0xff9e47)
  for (let i = 0; i < 5; i++) {
    const x = 2 + i * 4
    t.rect(x, 6, 4, 4, i % 2 ? 0xffc48d : cherry)
    t.span(x + 1, x + 2, 10, i % 2 ? cream : 0xac264b)
    t.poly([x, 7, x + 3, 7, 15 + i * 3 - 9, 3, 4 + i * 3, 3], i % 2 ? w : coral)
    t.span(x, x + 3, 8, i % 2 ? w : 0xff8197)
    t.pixel(x + 3, 9, ink)
  }
  t.span(4, 19, 2, amber)
  t.span(4, 19, 3, cream)
  t.outline()
  return t
}
export function eggTile(cracked = false) {
  const t = new Tile(24, 24)
  t.oval(11.5, 17, 10.55, 3.5, 0x965574)
  t.oval(11.5, 17, 9.7, 2.55, gold)
  const e = new Tile(24, 24)
  e.oval(11.5, 12, 7, 7, 0x6ca1dc)
  e.oval(11.5, 10, 6.5, 7.45, 0x75d9ee)
  e.oval(11.5, 8.5, 5.7, 6.69, 0xf5fef9)
  e.rect(10, 2, 4, 2, 0xf5fef9)
  e.oval(9, 6, 1.5, 1.5, 0x70eaff)
  e.oval(14, 8, 1.6, 1.7, 0xffaca4)
  e.rect(7, 12, 3, 2, 0x35bfb6)
  e.oval(13, 14, 1.7, 1.6, 0x9b7bea)
  e.pixel(11, 4, 0xffffff)
  if (cracked) e.path([9, 2, 11, 6, 9, 8, 13, 10, 11, 13], navy)
  t.paste(e.outline(), 0, 0)
  t.stamp(
    2,
    14,
    [
      'u...............uu..',
      'gu............uug...',
      'fgu..uu.....uuggf...',
      '.fgggggu..uuggff....',
      '..yyffgguugffyyya...',
      '...ooyyyffyyyoaa....',
      '....aayyoyoyyaa.....',
      '......aaaaaaa.......'
    ],
    pal
  )
  t.outline()
  return t
}
function book() {
  const t = new Tile(24, 24)
  t.rect(4, 3, 17, 18, 0x543686)
  t.rect(3, 2, 16, 19, blue)
  t.rect(5, 3, 14, 15, 0x5cb2f1)
  t.rect(4, 2, 2, 18, 0x5a52b9)
  t.rect(7, 3, 1, 14, sky)
  t.rect(5, 18, 14, 2, w)
  t.span(5, 18, 19, 0xf1c1a6)
  t.span(6, 18, 2, 0x88eeff)
  t.rect(14, 18, 3, 5, cherry)
  t.rect(14, 18, 2, 4, coral)
  t.pixel(15, 22, 0)
  t.stamp(
    8,
    6,
    ['..xxxx...x.', '.xyyyyx.xyx', 'xyyyyyyxyyx', 'xyxywyyxyyx', 'xoyyywyyayx', '.xoooax.xax', '..xxxx...x.'],
    pal
  )
  t.outline()
  return t
}
export const motifs = {
  bowl: grid([
    '..xxxxxxxxxxxxxxxxx..',
    '.xwwwwwwwwwwwwwwwwwx.',
    '..xbbbbbbbbbbbbbbbx..',
    '..xsssssshhsssssssx..',
    '..xwhhhssssswhsshsx..',
    '..xhsxxxsssssxxshsx..',
    '..xhxyryxxssxyxshsx..',
    '..xvxoryyyxxyoxvssx..',
    '..xvxxrrrrrxyrxvvgx..',
    '..xvvxxyyxxvxrxvgfx..',
    '..xtvbbxxbbbbxvgfgx..',
    '..xftbbbbwbbbbftgfx..',
    '..xgftyoyoooyybfftx..',
    '..xygyyoyoyoyoyyoyx..',
    '.xxxxxxxxxxxxxxxxxxx.',
    '.xmmmmmmmmmmmmmmmmmx.',
    '.xftttttttttttttttfx.',
    '..xxxxxxxxxxxxxxxxx..'
  ]),
  quilt: grid([
    '.xxxxxxxxxxxxx.',
    'xlwwwxlppxlwwwx',
    'xwwywxlhlxwywwx',
    'xwywwxhlhxwwywx',
    'xxxxxxxxxxxxxxx',
    'xstssxyyyxsstsx',
    'xsstsxyryxstssx',
    'xstssxyyyxsstsx',
    'xxxxxxxxxxxxxxx',
    'xwwywxhlhxwywwx',
    'xwywwxlhlxwwywx',
    'xlwwwxlppxlwwwx',
    'xobbboooobbboox',
    '.xxxxxxxxxxxxx.'
  ]),
  shop: storefront(),
  shell: scallop(),
  level: star(),
  egg: eggTile(),
  crack: eggTile(true),
  album: book(),
  sprig: grid([
    '.....xxx...',
    '....xugfx..',
    '....xgtx...',
    '..xxxfxxxxx',
    '.xuggxfugfx',
    '..xgfxgffx.',
    '...xxxkxx..',
    '.....xk....',
    '...xxkxx...',
    '..xoyyyax..',
    '...xxxxx...'
  ]),
  lock: grid([
    '...xxxxx...',
    '..xwwwssx..',
    '.xwsxxxbsx.',
    '.xwsx.xbsx.',
    '.xbsx.xbbx.',
    'xxxxxxxxxxx',
    'xoyyyyyyyax',
    'xyyyxxxyyax',
    'xyyyxxxyyax',
    'xyyyyxyyyax',
    'xoyyyyyayax',
    'xaaaaaaaaax',
    'xxxxxxxxxxx'
  ]),
  notes: grid([
    '........xxxx.',
    '....xxxxgffx.',
    '...xumgggffx.',
    '...xmfxxxxmx.',
    '...xmx...xmx.',
    '...xmx..xxmx.',
    '...xmx.xuumx.',
    '..xxmx.xmmgx.',
    '.xuumx..xxx..',
    '.xmmgx.......',
    '..xxx........'
  ]),
  post: grid([
    'xxxxxxxxxxxxxxx',
    'xwwwwwwwwwwwwwx',
    'xlywwwwwwwwwylx',
    'xwplywwwwwylpwx',
    'xwwplrxxxrlpwwx',
    'xwwxxrxrxrxxwwx',
    'xwlyxrrrrrxylwx',
    'xlywwxrrrxwwylx',
    'xywwwwxrxwwwwyx',
    'xllllllxllllllx',
    'xxxxxxxxxxxxxxx'
  ]),
  pen: grid([
    '........xxx..',
    '.......xllrx.',
    '......xllrrpx',
    '.....xxrrppx.',
    '....xyxxxxx..',
    '...xywyyax...',
    '..xywyyax....',
    '.xywyyax.....',
    'xowyyax......',
    'xlowax.......',
    'xkoxx........',
    'xxx..........'
  ]),
  dna: grid([
    '.xx......xx.',
    '.xsyyyyyyrx.',
    '..xsyyyyrx..',
    '...xsmmrx...',
    '....xxxx....',
    '....xrsx....',
    '...xr..sx...',
    '..xryyyysx..',
    '.xryyyyyysx.',
    '.xrmmmmmmssx',
    '.xryyyyyysx.',
    '..xryyyysx..',
    '...xr..sx...',
    '....xrsx....',
    '....xxxx....',
    '...xsmmrx...',
    '..xsyyyyrx..',
    '.xsyyyyyyrx.',
    '.xx......xx.'
  ]),
  family: grid([
    '...xxxx...xxxx...',
    '..xyyyax.xrrrpx..',
    '..xywwax.xrlrpx..',
    '...xxxx...xxxx...',
    '.....x.....x.....',
    '.....xxxxxxx.....',
    '........x........',
    '........x........',
    '......xxxxx......',
    '.....xumggfx.....',
    '.....xuggffx.....',
    '......xxxxx......'
  ]),
  heart: grid([
    '.xxx...xxx.',
    'xhlrx.xlrrx',
    'xhrrrxrrrrx',
    'xlrrrrrrrpx',
    'xrrrrrrrppx',
    '.xrrrrrppx.',
    '..xrrrppx..',
    '...xrppx...',
    '....xpx....',
    '.....x.....'
  ]),
  tick: grid([
    '........xx.',
    '.......xumx',
    '......xumfx',
    '.....xumfx.',
    '.xx.xumfx..',
    'xumxumfx...',
    'xgumffx....',
    '.xgffx.....',
    '..xfx......',
    '...x.......'
  ]),
  spark: grid([
    '....x....',
    '...xyx...',
    '...xwx...',
    '.xxywyxx.',
    'xywwwwwyx',
    '.xxywyxx.',
    '...xwx...',
    '...xyx...',
    '....x....'
  ]),
  bag: grid([
    '....xxxxxx....',
    '...xyyyyyax...',
    '...xaxxxxyx...',
    '..xxxxxxxxxx..',
    '.xwwoyyyyyyax.',
    'xoooooyyyyyyax',
    'xyyyrryyrryyax',
    'xyyrrrrrrrryax',
    'xyyyrrrrrryyax',
    'xyyyyrrrryyyax',
    'xayyyyrryyyaxx',
    'xaaaaaaaaaaaax',
    '.xxxxxxxxxxxx.'
  ]),
  pearl: grid([
    '.....xx.....',
    '....xhsx....',
    '...xhhhsx...',
    '..xwhwwmsx..',
    '.xwhwwmmbsx.',
    'xwhwwmmbbbsx',
    'xwwmmmbbbsbx',
    '.xmmbbbsbbx.',
    '..xbbbsbbx..',
    '...xbbsbx...',
    '....xsbx....',
    '.....xx.....'
  ])
}
const icons = new Map<string, string>()
export function motif(key: keyof typeof motifs) {
  let img = icons.get(key)
  if (!img) {
    img = motifs[key].svg('charm c-' + key)
    icons.set(key, img)
  }
  return img
}

// The extra shop outfits are small enough to keep their shapes both at
// aquarium scale and in a two-dozen-fish album.
function bakerHat() {
  const t = new Tile(20, 20)
  for (const [x, y, r] of [
    [5, 8, 3.85],
    [10, 6, 4.4],
    [15, 8, 3.74]
  ]) {
    t.oval(x, y, r, r, blue)
    t.oval(x, y - 1, r * 0.93, r * 0.96, sky)
  }
  t.rect(4, 8, 13, 9, blue)
  t.rect(5, 9, 11, 7, sky)
  t.rect(6, 9, 8, 5, snow)
  for (const [x, y] of [
    [5, 7],
    [14, 7],
    [10, 5]
  ])
    t.oval(x, y, 3.1, 3.16, snow)
  t.line(6, 8, 7, 12, sky)
  t.line(11, 9, 11, 12, sky)
  t.rect(4, 14, 13, 3, cherry)
  t.rect(5, 14, 10, 2, coral)
  t.pixel(6, 14, light)
  t.rect(13, 13, 3, 2, gold)
  t.pixel(14, 12, gold)
  t.pixel(14, 15, amber)
  t.pixel(14, 13, w)
  return t.outline()
}
function starBow() {
  const t = new Tile(21, 21)
  for (const d of [-1, 1]) {
    const x = 10
    t.poly([x, 10, x + 4 * d, 10, x + 7 * d, 17, x + 4 * d, 16, x + 3 * d, 18], navy)
    t.poly([x, 11, x + 3 * d, 10, x + 6 * d, 16, x + 4 * d, 14, x + 3 * d, 16], blue)
    t.poly([x + 8 * d, 4, x + 2 * d, 7, x, 9, x + 7 * d, 14, x + 9 * d, 11, x + 9 * d, 5], purple)
    t.poly([x + 7 * d, 4, x + 1 * d, 8, x + 3 * d, 10, x + 7 * d, 12, x + 9 * d, 8, x + 8 * d, 5], grape)
    t.line(x + 3 * d, 7, x + 7 * d, 5, light)
    t.line(x + 3 * d, 9, x + 7 * d, 9, purple)
    t.pixel(x + 8 * d, 6, snow)
  }
  t.stamp(
    5,
    3,
    [
      '.....x.....',
      '....xyx....',
      '....xox....',
      '...xowyx...',
      'xxxyyoyyxxx',
      'xyyyyyyyyyx',
      '.xayywyyax.',
      '..xayyyax..',
      '..xyoaoyx..',
      '..xyxxxax..',
      '..xx...xx..'
    ],
    pal
  )
  return t.outline()
}
function frogHat() {
  const t = new Tile(22, 22)
  t.oval(10.5, 13, 9, 4.6, sea)
  t.oval(10.5, 11.5, 9, 5.5, 0x59c468)
  t.oval(10, 11, 7.5, 5.1, 0x92ec69)
  for (const x of [5, 16]) {
    t.oval(x, 7, 3.58, 4.13, 0x92ec69)
    t.oval(x, 6, 2.46, 2.5, 0xe9ffb7)
    t.oval(x, 6, 1.53, 1.86, ink)
    t.pixel(x, 5, w)
  }
  t.span(7, 12, 8, 0xcafa83)
  t.span(4, 6, 12, coral)
  t.span(14, 16, 12, coral)
  t.stamp(7, 11, ['x......x', '.xxxxxx.'], pal)
  t.oval(10.5, 16, 7.4, 1.57, 0x278d8a)
  t.span(5, 16, 15, mint)
  return t.outline()
}
function jellyBeret() {
  const t = new Tile(21, 21)
  for (let i = -2; i <= 2; i++) {
    const x = 10 + 3 * i
    t.stamp(x - 1, 14, ['xp.', '.xl', 'xr.', i % 2 ? 'xx.' : '...'], pal)
  }
  t.oval(10, 10.5, 8.1, 6.42, cherry)
  t.oval(10, 9, 8.3, 6, coral)
  t.oval(9, 8, 7, 5.6, light)
  t.span(3, 16, 13, coral)
  for (let i = 4; i < 18; i += 4) t.oval(i, 14, 2, 1.35, coral)
  t.rect(7, 8, 1, 2, ink)
  t.rect(13, 8, 1, 2, ink)
  t.span(4, 6, 10, coral)
  t.span(14, 16, 10, coral)
  t.stamp(9, 10, ['x.x', '.x.'], pal)
  t.span(6, 9, 4, w)
  t.pixel(5, 5, w)
  t.pixel(11, 4, w)
  return t.outline()
}
function wizard() {
  const t = new Tile(23, 23)
  t.poly([4, 15, 10, 3, 17, 1, 15, 6, 18, 15], navy)
  t.poly([5, 14, 11, 3, 16, 2, 13, 6, 15, 13], purple)
  t.path([6, 13, 11, 4, 14, 3], grape)
  t.oval(11, 16, 9.9, 3.6, navy)
  t.oval(11, 15, 9.9, 3.4, purple)
  t.oval(10, 15, 8.9, 2.4, grape)
  t.span(4, 17, 14, navy)
  t.span(6, 16, 12, amber)
  t.span(5, 16, 13, gold)
  t.span(6, 10, 12, w)
  t.stamp(13, 9, ['...yy.', '..xy..', '..xy..', '..xy.x', '..xyyy', '...xxx'], pal)
  t.stamp(16, 1, ['..y..', '.yyy.', 'yywyy', '.yyy.', '..y..'], pal)
  t.pixel(10, 8, cream)
  t.pixel(13, 5, w)
  return t.outline()
}
function halo() {
  const t = new Tile(22, 22)
  for (const d of [-1, 1]) {
    const a = d < 0 ? 1 : 20
    t.poly([a, 10, a, 14, a - d * 2, 17, a - d * 7, 18, a - d * 7, 15, a - d * 4, 12], blue)
    t.poly([a, 10, a, 13, a - d * 2, 16, a - d * 7, 17, a - d * 6, 14, a - d * 4, 13], sky)
    t.path([a, 10, a - d, 12, a - d * 4, 13, a - d * 6, 15], w, 1)
    t.line(a - d, 15, a - d * 4, 15, snow)
  }
  t.oval(10.5, 6, 9.3, 3.6, amber)
  t.oval(10.5, 5, 9.3, 3.1, gold)
  t.oval(10.5, 5.3, 6.65, 1.52, ink)
  t.oval(10.5, 5.5, 5.7, 0.89, 0)
  t.span(5, 11, 3, snow)
  t.span(4, 9, 7, w)
  t.stamp(12, 4, ['..y..', '.ywy.', 'ywwwy', '.ywy.', '..y..'], pal)
  t.oval(10.5, 15, 2.33, 2.55, amber)
  t.oval(10.3, 14, 2.31, 2.3, gold)
  t.pixel(10, 13, w)
  return t.outline()
}

// Each hat is drawn once for both the wardrobe and the fish it follows.
export const hats = [
  grid([
    '.............xxxx..',
    '..........xxuggffx.',
    '..........xugggffx.',
    '..xxxx...xugggffx..',
    '.xugggxx.xggffxx...',
    '.xgggggfx.ffxx.....',
    '..xxggffxxfx.......',
    '....xxxxxfxx.......',
    '........xgx........',
    '........xgx........',
    '........xxx........'
  ]),
  grid([
    '.......xxx.......',
    '......xhwhx......',
    '..xxx.xwwwx.xxx..',
    '.xwwwxwwoowxwwwx.',
    '.xhhwwyyyywwhhwx.',
    '..xwwyooaaywwwx..',
    '...xwyooyayowx...',
    '..xwwyaaaayowwx..',
    '.xhwowyyyywwwhwx.',
    '.xwwoxwwwowxowwx.',
    '..xxx.xwowx.xxx..',
    '......xwwox......',
    '.......xxx.......'
  ]),
  grid([
    '...xxxx......xxxx...',
    '..xhllrxx..xxlllhx..',
    '.xllrrrlrxxrrrrrllx.',
    '.xlrrrrxllllxrrrrrx.',
    '.xrrpppxlrrpxppprrx.',
    '.xrrrpprlrrprpprrrx.',
    '.xrrrpxxrrrpxxprrrx.',
    '.xrrpx.xppppx.xprrx.',
    '..xpx...xxxx...xpx..',
    '...x............x...'
  ]),
  grid([
    '.........x.........',
    '........xyx........',
    '.x.....xyoyx.....x.',
    'xyx....xyyyx....xyx',
    'xyyx..xyyyyyx..xyyx',
    '.xyyxxyyyyyyyxxyyx.',
    '.xoyyyyoowoyyyyoyx.',
    '.xoyyyylrrlyyyyoyx.',
    '..xoyyyylllyyyoyx..',
    '..xaaaaaaaaaaaaax..',
    '..xowwyoyyyoyyyax..',
    '...xxxxxxxxxxxxx...'
  ]),
  grid([
    '......xxxxxx......',
    '...xxxhhhhhxxxx...',
    '..xhhwwwwwwwsssx..',
    '.xhwwwxxwwwwsssbx.',
    '.xwwwwbybwwssbbbx.',
    '..xssssbbssssbbx..',
    '..xxxxxxxxxxxxxx..',
    '..xbbbbbbbbbbbbx..',
    '...xkkkkkkkkkkx...',
    '....xhhhhhhhhssx..',
    '.....xxxxxxxxxx...'
  ]),
  grid([
    '......xx..xx.....',
    '.....xggxxggx....',
    '..xxxxuggugffxx..',
    '.xggguugggggfffx.',
    '..xffgffggffffx..',
    '..xlxffrxffxrrx..',
    '.xhlrrrrrrrrrrpx.',
    '.xlryrrryrrryrpx.',
    '.xrrrrrrrrrrrppx.',
    '..xrrryrrryrppx..',
    '...xrrrrrrrppx...',
    '....xrrryrppx....',
    '.....xrppppx.....',
    '......xxxxx......'
  ]),
  bakerHat(),
  starBow(),
  frogHat(),
  jellyBeret(),
  wizard(),
  halo(),
  ...souvenirArt
]
const candy = grid([
  '.......xxx.xxxx....',
  '......xugfxugffx...',
  '....xxxggxggffx....',
  '...xlrlxggfxxx.....',
  '..xhhrrrxxrlrrx....',
  '..xhlrrrxhhlrrpx...',
  '..xrrrrrxhlrrrpx...',
  '...xrrppxrryrppx...',
  '....xxxpxrrpppx....',
  '......xrpxxxxx.....',
  '......xlrlrrx......',
  '.....xhhrrrppx.....',
  '.....xhlryrrpx.....',
  '......xrrrppx......',
  '.......xxxxx.......'
])
const charm = grid([
  '.......xxxxx.......',
  '......xooooax......',
  '......xayyyax......',
  '.....xxxxxxxxx.....',
  '......xhhwsbx......',
  '.....xhhwwssbx.....',
  '....xhhwwwsssbx....',
  '...xhwwwwywsssbx...',
  '..xhwwwwyyywsssbx..',
  '..xwwvyyyyyyyvsbx..',
  '..xsdvvyywyvvvdbx..',
  '..xsvvyyyyyyvvdbx..',
  '..xsvyvyyyyvyvdbx..',
  '..xbvdvyyvyvvdvbx..',
  '...xbvvdvvvvdvbx...',
  '....xbbbvvvbbbx....',
  '.....xxxxxxxxx.....'
])
const cocoa = grid([
  '......xx..xx......',
  '.....xwx.xwx......',
  '......xwx.xwx.....',
  '......xx..xx......',
  '...xxxxxxxxxxxx...',
  '..xoooowwwooooxx..',
  '.xlaaaowwwaoaaapx.',
  '.xlppppaapppprppxx',
  '.xlllrrrrrrrppxrrx',
  '.xlrrrrwrrwrppx.xrx',
  '.xlrrrrwwwwrppx.xrx',
  '.xlrrrrrwwrrppxxpx.',
  '..xlrrrrrrrppxppx..',
  '...xrrrrrrppx.xx...',
  '....xxxxxxxx.......',
  '..xxxxaaaaaxxxx....',
  '...xxxxxxxxxxx.....'
])
export const supplyTiles = [candy, charm, cocoa]

function plant(t: Tile, x: number, y: number, h: number) {
  for (const sign of [-1, 1]) {
    t.line(x, y, x + sign * 3, y - h, ink, 1.55)
    t.line(x, y, x + sign * 3, y - h, sea, 1)
    t.line(x, y - 1, x + sign * 3, y - h, 0xbaf37c)
  }
}
function sand(t: Tile) {
  t.oval(15.5, 27, 14.5, 3.32, ink)
  t.oval(15.5, 26, 14, 3, 0xcc6b62)
  t.oval(15.5, 25, 13.4, 2.6, cream)
  t.oval(15.5, 24.5, 11.4, 2, w)
  t.span(11, 16, 27, amber)
  t.pixel(21, 26, w)
}
function cottage(lit: boolean) {
  const t = new Tile(32, 32)
  sand(t)
  t.rect(6, 13, 19, 13, ink)
  t.rect(7, 13, 17, 12, 0xd47166)
  t.rect(8, 13, 15, 11, cream)
  t.rect(9, 14, 12, 9, w)
  for (const x of [8, 20]) {
    t.rect(x, 15, 4, 6, ink)
    t.rect(x + 1, 16, 2, 4, lit ? gold : blue)
    t.span(x + 1, x + 2, 16, lit ? w : sky)
    t.span(x, x + 3, 18, navy)
  }
  t.oval(15.5, 18, 3.6, 3.6, ink)
  t.rect(12, 18, 8, 8, ink)
  t.oval(15.5, 18, 2.66, 2.65, sea)
  t.rect(13, 18, 6, 7, sea)
  t.rect(14, 16, 2, 8, mint)
  t.pixel(17, 21, cream)
  t.rect(20, 5, 5, 7, ink)
  t.rect(21, 6, 3, 4, amber)
  t.poly([3, 14, 5, 9, 13, 3, 17, 2, 24, 8, 28, 13, 28, 15, 22, 15, 16, 13, 10, 15, 3, 15], ink)
  t.poly([4, 14, 6, 10, 13, 4, 17, 3, 23, 8, 27, 14, 21, 14, 16, 12, 10, 14], cherry)
  t.poly([5, 12, 7, 9, 14, 4, 17, 4, 20, 7, 24, 12, 16, 10], coral)
  t.path([7, 10, 13, 5, 16, 4], light, 1)
  t.span(10, 12, 7, w)
  t.oval(16, 8, 3, 3, ink)
  t.oval(16, 8, 2, 2, lit ? gold : blue)
  t.pixel(15, 7, w)
  t.pixel(16, 7, w)
  t.pixel(16, 8, lit ? cream : sky)
  plant(t, 5, 25, 4)
  plant(t, 26, 25, 5)
  t.span(12, 19, 26, 0xb67074)
  return t
}
function treasure(lit: boolean) {
  const t = new Tile(32, 32)
  sand(t)
  t.oval(15, 10, 11.4, 7, ink)
  t.rect(4, 10, 23, 14, ink)
  t.oval(15, 10, 10.5, 5.98, 0x994562)
  t.rect(5, 10, 21, 4, 0x813551)
  t.oval(15, 10, 8.5, 4.45, 0x582454)
  t.span(9, 21, 5, cream)
  for (let i = 0; i < 10; i++) {
    const x = 7 + Math.round((i % 5) * 4)
    const y = 11 + (i % 3) + Math.floor(i / 5) * 3
    t.oval(x, y, 2.61, 1.96, amber)
    t.oval(x, y - 1, 2.55, 1.53, gold)
    t.pixel(x - 1, y - 2, w)
  }
  t.rect(5, 15, 21, 9, ink)
  t.rect(6, 16, 19, 7, 0xa33847)
  t.rect(6, 17, 19, 3, 0xe4693a)
  t.span(5, 25, 16, cream)
  t.span(6, 24, 22, amber)
  for (const x of [7, 22]) {
    t.rect(x, 17, 2, 6, gold)
    t.pixel(x, 18, w)
    t.pixel(x, 21, amber)
  }
  t.rect(12, 16, 7, 6, ink)
  t.rect(13, 16, 5, 5, gold)
  t.span(13, 17, 16, snow)
  t.rect(15, 18, 1, 2, ink)
  t.stamp(17, lit ? 3 : 4, ['..w..', '.wyw.', 'wwwww', '.wyw.', '..w..'], pal)
  t.stamp(6, 7, ['.w.', 'wyw', '.w.'], pal)
  return t
}
function jelly(lit: boolean) {
  const t = new Tile(32, 32)
  for (let i = 0; i < 4; i++) {
    const x = 7 + i * 6,
      dx = i % 2 ? (lit ? 2 : -2) : lit ? -2 : 2
    t.path([x, 13, x, 19, x + dx, 22, x - dx, 26, x, 29 - (i % 2) * 3], purple, 1.2)
    t.path([x, 13, x, 19, x + dx, 22, x - dx, 26, x, 29 - (i % 2) * 3], light)
  }
  const b = new Tile(32, 32)
  b.oval(16, 13, 12, 10.5, purple)
  b.oval(16, 12, 11.7, 9.3, coral)
  b.oval(16, 11, 10.7, 8.4, 0xff92c7)
  b.oval(16, 10, 9.3, 6.5, 0xffb9d9)
  for (let i = 0; i < 5; i++) {
    const x = 6 + 5 * i
    b.oval(x, 16, 2.9, 3.7, cherry)
    b.oval(x, 15, 2.9, 3.4, 0xff88b5)
    b.span(x - 1, x + 1, 16, light)
  }
  b.rect(10, 11, 2, 3, ink)
  b.rect(20, 11, 2, 3, ink)
  b.span(8, 10, 14, light)
  b.span(21, 23, 14, light)
  b.stamp(14, 13, ['x..x', '.xx.'], pal)
  b.span(10, 13, 6, w)
  b.rect(8, 7, 2, 2, w)
  t.paste(b.outline(), 0, 0)
  return t
}

function castle(lit: boolean) {
  const t = new Tile(32, 32)
  sand(t)
  const tower = (x: number, y: number) => {
    t.rect(x - 4, y, 9, 26 - y, ink)
    t.rect(x - 3, y, 7, 25 - y, 0xc599db)
    t.rect(x - 2, y, 5, 25 - y, w)
    t.rect(x + 1, y, 2, 24 - y, 0xffb8b8)
    t.rect(x - 1, y + 2, 3, 5, navy)
    t.rect(x, y + 3, 1, 3, lit ? gold : sky)
    t.span(x - 3, x - 1, y + 9, 0xf6beaa)
    t.poly([x - 5, y - 1, x, y - 9, x + 5, y - 1, x + 5, y, x - 5, y], ink)
    t.poly([x - 4, y - 1, x, y - 7, x + 4, y - 1], cherry)
    t.poly([x - 4, y - 1, x, y - 7, x + 1, y - 1], coral)
    t.line(x - 3, y - 2, x - 1, y - 5, light)
  }
  tower(15, 11)
  t.rect(15, 0, 1, 4, ink)
  t.rect(16, 0, 5, 3, ink)
  t.rect(16, 1, 4, 1, gold)
  tower(7, 15)
  tower(24, 15)
  t.rect(10, 17, 11, 10, ink)
  t.rect(11, 18, 9, 8, cream)
  for (let i = 0; i < 3; i++) t.rect(10 + i * 4, 16, 3, 3, cream)
  t.oval(15, 22, 3, 3, navy)
  t.rect(12, 22, 7, 4, navy)
  t.oval(15, 22, 2, 2, sea)
  t.rect(13, 22, 5, 4, sea)
  t.line(14, 21, 14, 25, mint)
  t.pixel(16, 23, w)
  return t
}
function tea(lit: boolean) {
  const t = new Tile(32, 32)
  sand(t)
  t.oval(24, 19, 6, 6, ink)
  t.oval(24, 19, 5, 5, light)
  t.oval(24, 19, 3, 3, ink)
  t.oval(24, 19, 2, 2, 0)
  t.oval(13, 16, 11, 11, ink)
  t.oval(13, 16, 10.1, 9.5, coral)
  t.oval(13, 15, 9.7, 9, 0xffb4c4)
  t.oval(12, 15, 8, 8, w)
  t.rect(2, 5, 23, 9, 0)
  t.oval(13, 15, 11, 3, ink)
  t.oval(13, 15, 10, 2, 0x40ba96)
  t.stamp(10, 19, ['.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal)
  const cap = (x: number, y: number, r: number, color: number) => {
    t.rect(x - 2, y, 5, 16 - y, ink)
    t.rect(x - 1, y, 3, 15 - y, w)
    t.oval(x, y, r + 1, r * 0.7 + 1, ink)
    t.oval(x, y, r, r * 0.7, cherry)
    t.oval(x, y - 1, r - 0.3, r * 0.64, color)
    t.rect(x - 2, y - 2, 2, 2, w)
    t.pixel(x + 2, y, w)
  }
  cap(11, 7, 6, lit ? grape : coral)
  cap(19, 11, 4, gold)
  return t
}
function moon(lit: boolean) {
  const t = new Tile(32, 32)
  t.oval(14, 13, 11.9, 12, amber)
  t.oval(14, 12, 11.5, 11.1, gold)
  t.oval(14, 11, 10.72, 10.3, 0xffed87)
  t.oval(20, 9, 10, 10, 0)
  t.span(8, 10, 5, w)
  t.pixel(7, 6, w)
  t.stamp(5, 14, ['x.x..x.x', '.x....x.', '...xx...'], pal)
  t.span(5, 7, 17, coral)
  t.span(12, 14, 17, coral)
  t.line(23, 18, 23, 24, gold)
  t.outline()
  t.stamp(
    19,
    22,
    ['....x....', '...xyx...', '...xyx...', 'xxxywyxxx', '.xywwwyx.', '..xyyyx..', '..xyxyx..', '..xx.xx..'],
    pal
  )
  t.stamp(lit ? 19 : 20, 6, ['..x..', '.xyx.', 'xywyx', '.xyx.', '..x..'], pal)
  return t
}
const designs = [cottage, treasure, jelly, castle, tea, moon, ...crafts]
export const decorSprites = designs.map((draw) => [draw(false), draw(true)])
export function flame(color: number) {
  const t = new Tile(11, 11)
  t.stamp(
    0,
    0,
    [
      '.....c.....',
      '.....c.....',
      '....ccc....',
      '....cwc....',
      '..ccwwwcc..',
      'cccwwwwwccc',
      '..ccwwwcc..',
      '....cwc....',
      '....ccc....',
      '.....c.....',
      '.....c.....'
    ],
    { w, c: color }
  )
  return t
}
// A friendly pink axolotl keeps the shop counter.
function merchant() {
  const t = new Tile(43, 33)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 21 + (18 + (i === 1 ? 1 : 0)) * s
      const y = 14 + i * 6
      t.line(21 + 11 * s, 17 + i * 3, x, y, 0xb32d72, 2)
      t.line(21 + 12 * s, 16 + i * 3, x, y, coral, 1.5)
      t.pixel(x, y - 1, light)
    }
  }
  t.oval(21, 22, 15.6, 10, 0xe74b87)
  t.oval(21, 20, 15.6, 9.5, 0xff93b5)
  t.oval(21, 19, 14, 8.9, 0xffb5c7)
  for (const x of [13, 27]) {
    t.stamp(x, 18, ['.xx.', 'xwhx', 'xxxx', 'xxxx', '.kk.'], pal)
    t.rect(x - 1, 23, 6, 1, 0xfe6389)
    t.span(x, x + 1, 24, coral)
  }
  t.stamp(18, 23, ['x..x..x', '.xx.xx.'], pal)
  t.oval(21, 12, 15, 2.8, amber)
  t.oval(21, 11, 15, 2.3, gold)
  t.rect(12, 6, 19, 5, gold)
  t.oval(21, 7, 9, 5, cream)
  t.rect(12, 8, 19, 3, sea)
  t.rect(12, 8, 16, 2, mint)
  t.span(15, 19, 5, w)
  t.oval(28, 9, 3, 3, coral)
  t.oval(28, 9, 2, 2, gold)
  for (const x of [12, 30]) {
    t.oval(x, 29, 4, 2.55, ink)
    t.oval(x, 29, 3, 2, light)
    t.span(x - 1, x + 1, 28, 0xffd4da)
  }
  return t.outline()
}
export const vendor = merchant()
