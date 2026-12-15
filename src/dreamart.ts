import { ink, snow, Tile, tint } from './pixels.ts'
import { random } from './math.ts'

export function moon() {
  const t = new Tile(20, 19)
  t.stamp(
    1,
    1,
    [
      '......kkk.........',
      '....kkwwk.....k...',
      '...kwwyk.....kyk..',
      '..kwyyk....kkwwykk',
      '.kwyyyk.....kyyyk.',
      '.kwyyok....koyyyok',
      'kwyyyok.....kkokk.',
      'kwyyyok.......k...',
      'kwyyyook..........',
      'kwykyyook....k....',
      'kwykkyyyokkkkykk..',
      '.kyppyykyyywwyok..',
      '.kyyyyyyppyyyok...',
      '..koyyyyyyyyook...',
      '...kooyyyyook.....',
      '....kkoooookk.....',
      '......kkkkk.......'
    ],
    { k: ink, w: snow, y: 0xffdf58, o: 0xff963c, p: 0xff7b89 }
  )
  return t
}
export const moonTile = moon()
export const moonMark = moonTile.svg('charm')
function clouds(t: Tile, y: number, colors: number[], seed: number) {
  const roll = random(seed)
  for (let x = -4; x < t.w + 15; ) {
    const w = 4 + Math.floor(roll() * 8)
    const h = 3 + Math.floor(roll() * w * 0.65) + Math.round(Math.abs(x / t.w - 0.5) * 14)
    t.oval(x, y, w, h, colors[0])
    t.oval(x, y + 2, w, h, colors[1])
    t.oval(x, y + 5, w, h, colors[2])
    t.rect(x - w, y, 2 * w, t.h - y, colors[2])
    x += w + 1
  }
}
function sky() {
  const t = new Tile(116, 78),
    roll = random(4659)
  for (let y = 0; y < t.h; y++) {
    const band = Math.floor(y / 4) / 16
    t.span(
      0,
      t.w,
      y,
      band < 0.5 ? tint(0x312682, 0x7660d9, band * 2) : tint(0x7660d9, 0xffaddd, (band - 0.5) * 2)
    )
  }
  for (let n = 0; n < 94; n++) {
    const x = roll() * 115,
      y = roll() * 58
    t.pixel(x, y, [snow, 0x90ddff, 0xffc9ea, 0xc090ff][n % 4])
  }
  t.line(73, 14, 105, 2, 0x9680f2)
  t.line(73, 14, 91, 7, 0x9bcefc)
  t.line(73, 14, 80, 11, snow)
  t.paste(moonTile, 8, 6)
  for (const [x, y, r] of [
    [7, 35, 2],
    [31, 26, 3],
    [40, 8, 2],
    [73, 14, 2],
    [98, 37, 3],
    [107, 12, 2],
    [84, 50, 2],
    [24, 45, 2],
    [60, 56, 2]
  ]) {
    t.line(x - r + 1, y, x + r - 1, y, snow)
    t.line(x, y - r, x, y + r, snow)
    t.pixel(x + 1, y + 1, 0xffdd6a)
  }
  clouds(t, 67, [0xffdfdb, 0xffadd4, 0xb789e8], 37)
  clouds(t, 77, [0xfff6c9, 0xfbd2de, 0xe898ca], 28)
  return t
}
export const dreamSky = sky()
export const starry = dreamSky.svg('dream-sky').replace('<svg ', '<svg preserveAspectRatio="none" ')
