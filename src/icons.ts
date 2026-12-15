import { art, cloud, sun } from './art.ts'
import { Tile, ink, hex } from './pixels.ts'

// Pixel symbols used by both the dock and the in-game menus.
const patterns = {
  Camera: [
    '...####...',
    '.########.',
    '###....###',
    '##..##..##',
    '##.####.##',
    '##.####.##',
    '##..##..##',
    '###....###',
    '.########.',
    '..........'
  ],
  Plus: [
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '##########',
    '##########',
    '....##....',
    '....##....',
    '....##....',
    '....##....'
  ],
  Minus: [
    '..........',
    '..........',
    '..........',
    '..........',
    '##########',
    '##########',
    '..........',
    '..........',
    '..........',
    '..........'
  ],
  X: [
    '##......##',
    '###....###',
    '.###..###.',
    '..######..',
    '...####...',
    '...####...',
    '..######..',
    '.###..###.',
    '###....###',
    '##......##'
  ],
  ChevronRight: [
    '..##......',
    '..###.....',
    '...###....',
    '....###...',
    '.....###..',
    '.....###..',
    '....###...',
    '...###....',
    '..###.....',
    '..##......'
  ],
  ArrowLeft: [
    '....##....',
    '...###....',
    '..###.....',
    '.###......',
    '##########',
    '##########',
    '.###......',
    '..###.....',
    '...###....',
    '....##....'
  ],
  Waves: [
    '............',
    '............',
    '.###...###..',
    '##.##.##.##.',
    '#...###...##',
    '............',
    '.###...###..',
    '##.##.##.##.',
    '#...###...##',
    '............'
  ],
  Wind: [
    '......###...',
    '......#.##..',
    '........##..',
    '..#######...',
    '............',
    '###########.',
    '..........##',
    '..######..##',
    '......##....',
    '....###.....'
  ],
  Leaf: [
    '.........###',
    '......######',
    '....########',
    '..#######.##',
    '.######..###',
    '.#####..####',
    '#####..####.',
    '####..#####.',
    '###..#####..',
    '.##.####....',
    '###.........',
    '##..........'
  ],
  Fish: [
    '............',
    '....####.##.',
    '...########.',
    '..#######..#',
    '.#########.#',
    '###..#######',
    '###..#######',
    '.#########.#',
    '..#######..#',
    '...########.',
    '....####.##.',
    '............'
  ],
  Sprout: [
    '............',
    '........####',
    '.......#####',
    '####..#####.',
    '#####.###...',
    '.####.##....',
    '...#####....',
    '.....##.....',
    '.....##.....',
    '.....##.....',
    '..########..',
    '..########..'
  ],
  Droplets: [
    '.....##.....',
    '.....##.....',
    '....####....',
    '...######...',
    '..########..',
    '.###.######.',
    '.##..######.',
    '.##..######.',
    '.###.######.',
    '..########..',
    '...######...',
    '............'
  ],
  Bubbles: [
    '......####..',
    '.....##..##.',
    '.....##..##.',
    '......####..',
    '..###.......',
    '.##.##......',
    '.##.##......',
    '..###...###.',
    '.......##.##',
    '.......##.##',
    '........###.',
    '............'
  ],
  Focus: [
    '####....####',
    '####....####',
    '##........##',
    '##...##...##',
    '....####....',
    '...######...',
    '...######...',
    '....####....',
    '##...##...##',
    '##........##',
    '####....####',
    '####....####'
  ],
  CircleHelp: [
    '...######...',
    '..########..',
    '.###....###.',
    '.##..##..##.',
    '....###..##.',
    '......####..',
    '.....###....',
    '.....##.....',
    '............',
    '.....##.....',
    '.....##.....',
    '............'
  ]
}
function mask(p: string[]) {
  const t = new Tile(p[0].length, p.length)
  t.stamp(0, 0, p, { '#': ink })
  return t
}
function gear() {
  const t = new Tile(16, 16)
  t.stamp(
    0,
    0,
    [
      '......xxxx......',
      '......xwwx......',
      '..xx.xxbbxx.xx..',
      '.xwbxbwwwwxbwwx.',
      '.xwwwbbbbbbwwbx.',
      '..xbwbbxxbbbsx..',
      'xxxwbxx..xxbbxxx',
      'xwwbbx....xbbwbx',
      'xbbbbx....xbbssx',
      'xxxbbxx..xxbsxxx',
      '..xbbbxxxxbsbx..',
      '.xbbbssssssbbsx.',
      '.xbsxsbbbbxsbsx.',
      '..xx.xxssxx.xx..',
      '......xssx......',
      '......xxxx......'
    ],
    { x: ink, w: 0xd5f5ff, b: 0x79a3e9, s: 0x47589f }
  )
  return t
}
function horizon(dusk: boolean) {
  const t = sun()
  t.rect(0, 14, 21, 7, 0)
  if (dusk) {
    for (let i = 0; i < t.color.length; i++) {
      if (t.color[i] === 0xffeb67) t.color[i] = 0xffb055
      if (t.color[i] === 0xffcf36) t.color[i] = 0xff747a
    }
  }
  const water = dusk ? [0x9764dc, 0xff93ac] : [0x5782e8, 0x66edea]
  t.rect(1, 14, 19, 1, ink)
  t.span(4, 16, 15, water[0])
  t.span(6, 14, 16, water[1])
  t.span(7, 13, 18, water[0])
  t.span(9, 11, 19, water[1])
  t.span(1, 3, 17, water[0])
  t.span(17, 19, 17, water[0])
  return t
}
function temp() {
  const t = new Tile(11, 20)
  t.rect(3, 2, 5, 12, 0xfff8e2)
  t.rect(4, 1, 3, 1, 0xfff8e2)
  t.oval(5, 14, 4, 4, 0xfff8e2)
  t.oval(5, 14, 3, 3, 0xdb4065)
  t.oval(5, 13, 2.55, 2.55, 0xff5b55)
  t.rect(4, 6, 3, 8, 0xff6262)
  t.rect(4, 7, 1, 6, 0xffa887)
  t.pixel(4, 13, 0xffffff)
  t.outline()
  return t
}
function audio(on: boolean) {
  const t = new Tile(18, 18)
  t.stamp(
    0,
    0,
    [
      '..................',
      '..................',
      '........xx........',
      '.......xwx........',
      '......xwwx........',
      '.....xwllx........',
      '.xxxxwlllx........',
      '.xwwlxlllx........',
      '.xlllxlllx........',
      '.xlllxlllx........',
      '.xllmxllmx........',
      '.xxxxlmmmx........',
      '.....xlmmx........',
      '......xlmx........',
      '.......xmx........',
      '........xx........'
    ],
    { x: ink, w: 0xe9faff, m: 0x5674c8, l: 0x84bdff }
  )
  t.stamp(
    11,
    6,
    on
      ? ['#..##.', '##..##', '.##.##', '.##.##', '##..##', '#..##.']
      : ['##..##', '######', '.####.', '.####.', '######', '##..##'],
    { '#': ink }
  )
  return t
}
function corners(out: boolean) {
  const t = new Tile(16, 16)
  for (let i = 0; i < 4; i++)
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 6; y++) {
        if (x < 2 || y < 2)
          t.pixel(((i & 1) !== 0) === out ? 14 - x : 1 + x, ((i & 2) !== 0) === out ? 14 - y : 1 + y, ink)
      }
  return t
}
const drawn = {
  Settings: gear(),
  Thermometer: temp(),
  Volume2: audio(true),
  VolumeX: audio(false),
  Maximize: corners(true),
  Minimize: corners(false),
  Sun: sun(),
  Sunrise: horizon(false),
  Sunset: horizon(true),
  Cloudy: cloud(false),
  CloudLightning: cloud(true, true),
  CloudRain: cloud()
}
export type IconName = keyof typeof patterns | keyof typeof drawn | 'Moon'
const cache = new Map<string, string>()
export function icon(name: IconName, size = 20) {
  const key = name + size
  if (!cache.has(key)) {
    const css = 'icon i-' + name
    let result = ''
    if (name === 'Moon')
      result = art('light')
        .replace('item-art art-light', css)
        .replace('viewBox=', 'width="' + size + '" height="' + size + '" viewBox=')
    else if (name in drawn) result = drawn[name as keyof typeof drawn].svg(css, size)
    else
      result = mask(patterns[name as keyof typeof patterns])
        .svg(css, size)
        .replaceAll(hex(ink), 'currentColor')
    cache.set(key, result)
  }
  return cache.get(key)!
}
