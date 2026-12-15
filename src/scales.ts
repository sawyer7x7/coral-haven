import { glowColors, type Sprite } from './anatomy.ts'
import { Tile, tint, ink } from './pixels.ts'
import { eyes } from './pigments.ts'
import { clamp } from './math.ts'

const sprites = new WeakMap<Sprite, Sprite>()
const pearl = 0xfff9dc
const water = 0x494885
const tan = 0xfff5b2
const dark = 0x231c3c

// Draw the large reef fish on a finer grid. The two eyes are the same
// cross section, with a different pigment for the closed eyelid.
function face(t: Tile, blink: boolean, glow: number) {
  const iris = { k: dark, a: 0x42315c, b: 0x724878, l: 0xd9a1c0, p: 0xf9d9cf, w: 0xffffff }
  if (blink) t.stamp(10, 21, ['...kkkk...', '.kkkkkkkk.', 'kkk....kkk', 'kk......kk'], iris)
  else
    t.stamp(
      10,
      18,
      [
        '...kkkk...',
        '..kkkkkk..',
        '.kaaaakkk.',
        'kawwwaakkk',
        'kwwwwkkkkk',
        'kwwwpkkkkk',
        'kappkkkkkk',
        'kkkkkkkbbk',
        'kkakkabbak',
        '.kbaabllk.',
        '.kbblllbk.',
        '..kkkkkk..'
      ],
      iris
    )
  t.stamp(4, 31, ['k.....k', 'kk...kk', '.kkkkk.', '..kkk..'], iris)
  // A soft blush with two dashes of light on the cheek.
  if (!glow)
    t.stamp(16, 30, ['..rrrr..', '.rwrwrro', 'orrrrro.', '.ooooo..'], { r: 0xff858d, w: 0xffd3bf, o: 0xf77878 })
}

export function fineSprite(kind: number, src: Sprite, glow = 0): Sprite {
  const cached = sprites.get(src)
  if (cached) return cached
  const old = src.normal,
    w = old.w * 2,
    h = old.h * 2,
    cy = src.cy * 2 + 0.5
  const normal = new Tile(w, h),
    closed = new Tile(w, h),
    depth = new Float32Array(w * h)
  const get = (x: number, y: number) =>
    x < 0 || y < 0 || x >= old.w || y >= old.h ? 0 : src.depth[x + old.w * y]
  const faceFish = kind < 6
  // Intersect the card markings with the bevels of the silhouette.
  // Corners pick up adjacent matching colors. Single-pixel spots, thin
  // antennae and the tips of fins keep their original width.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = x >> 1,
        j = y >> 1,
        dx = x & 1 ? 1 : -1,
        dy = y & 1 ? 1 : -1
      const index = i + j * old.w,
        n = x + y * w
      let at = index
      const nextX = old.get(i + dx, j),
        nextY = old.get(i, j + dy)
      if (nextX === nextY && nextX !== old.get(i - dx, j) && nextY !== old.get(i, j - dy)) {
        if (nextX) at = index + dx
        else if (old.color[index] === ink && old.get(i - dx, j - dy)) continue
      }
      if (!old.color[at]) continue
      const r = src.depth[at] || 0.55
      const u = get(i + dx, j) || r,
        v = get(i, j + dy) || r,
        a = get(i + dx, j + dy) || r
      const height = clamp((9 * r + 3 * u + 3 * v + a) / 16, 0.42, 14)
      depth[n] = height * 2
      const top = get(i, j - 1) || r,
        below = get(i, j + 1) || r
      const ny = clamp((below - top) * 0.38, -1, 1)
      const band = (y - cy) / (h * 0.37)
      const lit = Math.round((ny * 0.16 - band * 0.12 + height * 0.009 - 0.018) * 12) / 12
      const shade = (c: number) => {
        if (c === ink || c === eyes || c === glowColors[glow] || c === 0xffffff) return c
        let color = lit > 0 ? tint(c, pearl, lit * 0.74) : tint(c, water, -lit)
        // Little arcs on the flank, reflected stripes in the tail and a
        // counterlight on the lower rim. These stay fixed to the skeleton.
        if (r > 3 && x > w * 0.48 && x < w * 0.7 && y > h * 0.32 && y < h * 0.75) {
          const row = Math.floor(y / 5),
            col = (x + (row % 2) * 3) % 6
          if (y % 5 === (col === 2 || col === 3 ? 1 : 0) && col > 0 && col < 5)
            color = tint(color, pearl, band < 0 ? 0.24 : 0.14)
        }
        if (r < 1.6 && x > w * 0.74) {
          const ray = Math.atan2(y - cy, x - w * 0.63)
          if (Math.abs(Math.sin(ray * 15)) < 0.28) color = tint(color, tan, 0.24)
        }
        if (band > 0.58 && below < r - 1) color = tint(color, 0xcdf2ec, 0.26)
        if (band < -0.55 && top < r - 1.1) color = tint(color, pearl, 0.32)
        return color
      }
      if (faceFish && i >= 2 && i <= 11 && j >= 9 && j <= 16) {
        const c = old.color[index]
        let base = src.closed.color[index]
        if (base === eyes) base = old.get(i, 14) === eyes ? old.get(4, 14) : old.get(i, 14)
        if (base === eyes) base = old.get(6, 15)
        if (!base) base = c
        normal.color[n] = closed.color[n] = shade(base)
      } else {
        normal.color[n] = shade(old.color[at])
        closed.color[n] = shade(src.closed.color[at] || old.color[at])
      }
    }
  if (faceFish) {
    face(normal, false, glow)
    face(closed, true, glow)
    for (const t of [normal, closed]) {
      t.span(13, 18, 13, 0xfff7cf)
      t.span(11, 15, 14, 0xffffef)
      t.span(9, 12, 15, 0xfffee0)
      t.pixel(8, 16, pearl)
      t.span(22, 24, 15, 0xfffbe4)
      t.span(6, 8, 21, pearl)
      t.pixel(7, 20, pearl)
      t.pixel(12, 34, 0xffdfce)
    }
  }
  for (let i = 0; i < depth.length; i++) {
    if (!normal.color[i]) depth[i] = 0
    else if (!depth[i]) depth[i] = 1
  }
  const sprite = { normal, closed, cy, depth }
  sprites.set(src, sprite)
  return sprite
}
