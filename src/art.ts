import { Tile, ink, snow } from './pixels.ts'

const glyphs: Record<string, string[]> = {
  C: ['.#####.', '#######', '##...##', '##.....', '##.....', '##...##', '#######', '.#####.'],
  O: ['.#####.', '#######', '##...##', '##...##', '##...##', '##...##', '#######', '.#####.'],
  R: ['######.', '#######', '##...##', '#######', '######.', '##..##.', '##...##', '##...##'],
  A: ['..###..', '.#####.', '##...##', '##...##', '#######', '#######', '##...##', '##...##'],
  L: ['##....', '##....', '##....', '##....', '##....', '##....', '######', '######'],
  H: ['##...##', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##'],
  V: ['##...##', '##...##', '##...##', '##...##', '##...##', '.##.##.', '.#####.', '..###..'],
  E: ['######', '######', '##....', '#####.', '#####.', '##....', '######', '######'],
  N: ['##...##', '###..##', '####.##', '#######', '##.####', '##..###', '##...##', '##...##']
}
function title() {
  const letters = new Tile(85, 13)
  let x = 1
  for (const char of 'CORAL HAVEN') {
    if (char === ' ') {
      x += 3
      continue
    }
    const c = x < 40 ? [0xfffbd3, 0xffec7a, 0xffc13e, 0xf88931] : [0xffffff, 0xfafff2, 0x8ffff3, 0x39cfef]
    const glyph = glyphs[char]
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < glyph[j].length; i++)
        if (glyph[j][i] === '#') {
          letters.pixel(x + i, j + 2, c[j < 1 ? 0 : j < 5 ? 1 : j < 7 ? 2 : 3])
        }
    x += glyph[0].length + 1
  }
  const t = new Tile(x + 1, 13)
  const edge = letters.clone().outline(ink, true)
  t.paste(edge, 0, 1)
  t.paste(edge, 0, 0)
  return t.svg('wordmark')
}

export function mascot(shut = false) {
  const t = new Tile(25, 25)
  const p = {
    d: 0x9c316c,
    s: 0xdd4175,
    m: 0xff6994,
    l: 0xff9db3,
    h: 0xffdae0,
    w: 0xffffff,
    x: ink,
    b: 0xfe486f
  }
  t.stamp(
    1,
    2,
    [
      '.......hllllll.........',
      '.....hhlllllllll.......',
      '....hlllllllllllm......',
      '...hllwwllllllmmmm.....',
      '...llwwlllllmmmmmm.....',
      '..lllwlllmmmmmmmmmm....',
      '..llllllmmmmmmmmmmm....',
      '..llllmmmmmmmmmmmmm....',
      '..lmmmmmmmmmmmmmmmm....',
      '..mmmmmmmmmmmmmmmmm....',
      '..mmmmmmmmmmmmmmmmms...',
      '..mmmmmmmmmmmmmmmmms...',
      '..mmmmmmmmmmmmmmmmmss..',
      '..smmmmmmmmmmmmmmmmsms.',
      '.smmsmmmmmmmmmmmsmmmls.',
      'mmsxsmmsmmmmmmsxsmmsd..',
      'ssd.msmsmmmmmms.smms...',
      '...lmmsxsmmsmms..sd....',
      '...mms..smmsmms........',
      '....s....smsms.........'
    ],
    p
  )
  for (const x of [5, 14]) {
    if (shut) t.stamp(x, 10, ['.x.', 'x.x'], p)
    else t.stamp(x, 9, ['.x.', 'xwx', 'xxx', '.x.'], p)
  }
  t.span(4, 6, 13, p.b)
  t.span(16, 18, 13, p.b)
  t.stamp(9, 13, ['x...x', '.xxx.'], p)
  t.outline(ink)
  // A pair of bubbles makes the mascot readable at small desktop icon sizes.
  t.stamp(18, 0, ['....xx.', '...xwhx', '...xllx', '....xx.', '.xx....', 'xwhx...', 'xssx...', '.xx....'], {
    x: ink,
    w: 0xffffff,
    h: 0xafffff,
    l: 0x6beafb,
    s: 0x33b8fd
  })
  return t
}
export const logo = '<span class="pet">' + mascot().svg('logo') + mascot(true).svg('logo wink') + '</span>'
export const wordmark = title()

export function heart() {
  const t = new Tile(13, 12)
  t.stamp(
    1,
    1,
    [
      '.mmm...mmm.',
      'mhhmm.mhlmm',
      'mwhmmmmmlmm',
      'mmmmmmlmmms',
      'mmmmmmmmmls',
      '.mmmmmmmls.',
      '..mmmmmms..',
      '...mmmms...',
      '....mms....',
      '.....s.....'
    ],
    { m: 0xff4566, l: 0xff7487, h: 0xffc5c4, w: 0xffffe7, s: 0xd22959 }
  )
  return t.outline()
}
function feed() {
  const t = new Tile(20, 21)
  t.stamp(
    3,
    2,
    [
      '.pppppppppppp.',
      '.plwlwlwlwlwp.',
      '.pspppspppspp.',
      '..xxxxxxxxxx..',
      '..wwwwwwwwmm..',
      '.wmmmmmmmmlls.',
      'wllwwmllllllss',
      'olwwwwmmmmmlss',
      'owwwrwwwrwwwos',
      'owwrrrwrrrwwos',
      'owwrrrrrrrwwos',
      'owwwrrrrrwwwos',
      'omwwwrrrwwwmls',
      'olmmwwrwwmmlss',
      'olllllllllllss',
      '.ossllsssssss.'
    ],
    { p: 0xff4979, l: 0xffb340, w: 0xfffbd5, x: ink, m: 0xffe273, s: 0xed6931, r: 0xf34758, o: 0xff9129 }
  )
  t.outline()
  t.line(5, 2, 13, 2, 0xffa694)
  t.span(7, 9, 3, 0xffdda8)
  return t
}
export function sun() {
  const t = new Tile(21, 21)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = Math.round(Math.cos(a) * 9.5),
      c = Math.round(Math.sin(a) * 9.5)
    t.line(10 + b, 10 + c, 10 + 0.8 * b, 10 + 0.8 * c, 0xffa22c, 0.85)
  }
  t.oval(10, 10, 6.5, 6.5, 0xf67a2b)
  t.oval(10, 9, 6, 5.5, 0xffcf36)
  t.oval(10, 8, 5.5, 4.5, 0xffeb67)
  t.span(8, 10, 5, snow)
  t.span(6, 7, 6, snow)
  t.rect(7, 9, 1, 2, ink)
  t.rect(13, 9, 1, 2, ink)
  t.stamp(9, 11, ['x.x', '.x.'], { x: ink })
  t.span(5, 6, 11, 0xff8055)
  t.span(14, 15, 11, 0xff8055)
  t.outline()
  return t
}
function light() {
  const t = new Tile(21, 21)
  t.oval(9.5, 11, 8.4, 8.15, 0xfc8e31)
  t.oval(9.5, 10, 8.4, 7.31, 0xffd749)
  t.oval(9.5, 9, 8.1, 6.2, 0xffef83)
  t.oval(14, 7, 7.6, 7, 0)
  t.span(4, 5, 6, 0xffffff)
  t.pixel(3, 7, 0xffffff)
  t.outline()
  t.stamp(
    10,
    1,
    [
      '....x....',
      '...xyx...',
      '..xywyx..',
      '.xywwwyx.',
      'xwwwywwwx',
      '.xywwwyx.',
      '..xywyx..',
      '...xyx...',
      '....x....'
    ],
    { x: ink, y: 0xffbe39, w: 0xfff575 }
  )
  t.pixel(9, 11, ink)
  t.span(7, 8, 12, ink)
  t.pixel(5, 11, ink)
  t.span(6, 7, 13, 0xff8a58)
  t.stamp(16, 10, ['.x.', 'xwx', '.x.'], { x: ink, w: 0xffffff })
  return t
}
export function cloud(rain = true, storm = false) {
  const t = new Tile(22, 21)
  t.oval(5.5, 10, 4.55, 3.8, 0x96bbff)
  t.oval(10, 7.4, 5.6, 5.7, 0xbfdaff)
  t.oval(15.7, 9.5, 4.32, 4.6, 0xb9dbff)
  t.rect(4, 9, 15, 5, 0x90b7f1)
  t.oval(5.6, 9.2, 4.3, 3.21, 0xfaf9fc)
  t.oval(10.2, 7.1, 4.95, 5.2, 0xffffef)
  t.oval(16, 9, 3.62, 3.4, 0xf2f9ff)
  t.rect(4, 9, 14, 3, 0xfafffc)
  t.rect(7, 8, 1, 2, ink)
  t.rect(13, 8, 1, 2, ink)
  t.span(9, 11, 10, ink)
  t.span(4, 6, 10, 0xff919a)
  t.span(14, 16, 10, 0xff919a)
  if (rain)
    for (let x = 5; x <= 17; x += 6)
      t.stamp(x - 1, x === 11 ? 17 : 16, ['.d', 'dl', 'b.'], { d: 0x3bbffd, l: 0x8eeafc, b: 0x4c7ef2 })
  t.outline()
  if (storm)
    t.stamp(
      7,
      10,
      ['...xxxx.', '..xwwx..', '.xwwx...', 'xyyyyxx.', 'xxxxwx..', '..xyx...', '.xyx....', 'xx......'],
      { x: ink, y: 0xff971d, w: 0xfff87a }
    )
  return t
}
function life() {
  const t = new Tile(22, 21)
  t.stamp(
    1,
    1,
    [
      '..........h.........',
      '.........hls........',
      '....hh...lms........',
      '....ls...lms....hh..',
      '....ls...lms....ls..',
      '....lls..lms...lls..',
      '.....lllhlls...lms..',
      '.hh...slllms...lms..',
      '.ls....sslms..llms..',
      '.lls.....lmsllmss...',
      '..llh....lmllss.....',
      '...llls..lms........',
      '....slllllms........',
      '.....ssmmlmms.......',
      '........sllmms......',
      '........ssmmms......',
      '.......ssmmmss......'
    ],
    { h: 0xffebc4, l: 0xff94a5, m: 0xff4e77, s: 0xd8245c }
  )
  t.outline()
  t.stamp(
    1,
    11,
    [
      '.xx.............xx..',
      'xwlx...........xwlx.',
      'xlwlx.........xwlx..',
      '.xwlxx.......xlllx..',
      '.xllllx..xxx.xllx...',
      '..xllxlxxwtlxttx....',
      '...xxtllltltttx.....',
      '.....xxttttxxx......',
      '.......xxxx.........'
    ],
    { x: ink, w: 0xc7fc73, l: 0x42d674, t: 0x14a676 }
  )
  return t
}

const items = { feed: feed(), light: light(), weather: cloud(), life: life(), sun: sun(), heart: heart() }
const icons = new Map<keyof typeof items, string>()
export function art(key: keyof typeof items) {
  if (!icons.has(key)) icons.set(key, items[key].svg('item-art art-' + key))
  return icons.get(key)!
}
