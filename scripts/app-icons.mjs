// Render the launcher icon directly from the game's pixel artists.
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { Tile, tint } from '../src/pixels.ts'
import { naturalFish } from '../src/naturalist.ts'
import { random } from '../src/math.ts'
const root = new URL('../assets/', import.meta.url)
function icon(mask = false) {
  const g = new Tile(96, 96)
  const rng = random(806)
  const band = (y, c) => g.span(0, 95, y, c)
  for (let y = 0; y < 25; y++) band(y, tint(0x7493a5, 0xffdea9, Math.floor(y / 4) / 6))
  g.oval(57, 16, 8, 8, 0xffecbd)
  // Alpine lake at sunrise.
  for (let x = 0; x < 96; x++) {
    const h =
      16 + Math.round(4 * Math.sin(x * 0.165) + 3 * Math.cos(x * 0.099) + Math.abs(x - 33) * 0.082 + rng())
    g.rect(x, h, 1, 26 - h, 0x748286)
    const p = Math.round(19 + 3 * Math.sin(x * 0.17 + 3) + rng() * 2)
    g.rect(x, p, 1, 26 - p, 0x415a5c)
  }
  const tree = (x, h, ink) => {
    for (let j = 0; j < h; j++) {
      const r = Math.floor((0.5 + Math.floor(j * 0.245)) * (j % 4 === 0 ? 0.54 : 1))
      g.span(x - r, x + r, 26 - h + j, ink)
    }
  }
  for (let i = 0; i < 16; i++) tree(i * 6, 3 + rng() * 5, 0x304d52)
  for (const x of [2, 7, 13, 18, 22, 26, 75, 80, 87, 94])
    tree(x, 8 + Math.round(Math.abs(x - 48) * 0.156 + rng() * 8), 0x18353c)
  for (let y = 26; y < 96; y++) {
    const deep = Math.min(1, Math.floor((y - 26) / 5) / 13)
    band(y, tint(0x679997, 0x102f3e, Math.sqrt(deep)))
    if (y < 37) {
      for (let j = 0; j < 11; j++) {
        const x = Math.floor(rng() * 95)
        g.span(x, x + rng() * 7, y, Math.abs(x - 54) < 11 ? 0xefddb6 : j % 2 ? 0x3c706e : 0x8eb3ac)
      }
    }
  }
  for (let j = 0; j < 54; j++) g.pixel(Math.floor(rng() * 96), 38 + rng() * 55, 0x427374)
  const plant = (x, height, side, c) => {
    const y = 96 - height
    for (let j = 0; j < height; j++) {
      const t = j / height,
        half = Math.round(Math.sin(t * 3.15) * 2.5)
      const a = x + (1 - t) ** 2 * side
      g.span(a - half, a + half, y + j, c)
    }
  }
  for (const x of [1, 4, 9, 10, 14, 23, 27, 36, 47, 58, 66, 73, 77, 82, 85, 89, 93]) {
    const d = Math.abs(x - 47) / 47
    plant(x, Math.round(5 + (10 + rng() * 25) * d ** 2), Math.round(10 * rng()) - 8, 0x21474c)
    plant(
      x,
      Math.round(5 + (12 + rng() * 17) * d ** 2),
      Math.round(17 * rng()) - 7,
      x % 2 ? 0x568171 : 0x3b695e
    )
  }
  for (const [x, y] of [
    [19, 39],
    [11, 46],
    [32, 77],
    [74, 40],
    [75, 76],
    [52, 34]
  ]) {
    g.line(x - 2, y, x + 2, y, 0xffe6a8)
    g.line(x, y - 3, x, y + 3, 0xffe6a8)
    g.oval(x, y, 1, 1, 0xfff6d0)
  }
  const fish = naturalFish(14).normal
  const scale = mask ? 0.746 : 0.844
  const swatch = new Tile(96, 96)
  for (let y = 29; y < 88; y++)
    for (let x = 0; x < 96; x++) {
      const j = (x - 48) / scale
      const v = fish.get(46 + Math.round(j), 39 + Math.round((y - 56) / (scale * 1.19) - j * 0.19))
      if (v) swatch.pixel(x, y, v)
    }
  swatch.outline(0x102331)
  g.paste(swatch, 0, 0)
  if (!mask)
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) {
        const edge = Math.min(x, 95 - x),
          height = Math.min(y, 95 - y)
        const d = 20 - Math.hypot(Math.max(0, 20 - edge), Math.max(0, 20 - height))
        if (d < 0) g.pixel(x, y, 0)
        else if (d < 2.6) g.pixel(x, y, 0x132c34)
        else if (d < 3.8) g.pixel(x, y, y < 50 ? 0xffe7b4 : 0x52706d)
      }
  return g
}
const clear = icon(),
  masked = icon(true)
await writeFile(new URL('emblem.svg', root), clear.svg())
for (const [grid, size, name] of [
  [clear, 192, 'icon192'],
  [clear, 512, 'icon512'],
  [masked, 512, 'mask512']
]) {
  await sharp(Buffer.from(grid.rgba()), { raw: { width: 96, height: 96, channels: 4 } })
    .resize(size, size, { kernel: 'nearest' })
    .png({ palette: true })
    .toFile(fileURLToPath(new URL(name + '.png', root)))
}
