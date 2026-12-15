import { type Coastline, meniscus, step } from './coastline.ts'
import { type RiverBed } from './riverbed.ts'
import { clamp, random, smooth } from './math.ts'
import { tint } from './pixels.ts'

const { min, max, abs, floor, round, sin, cos } = Math

// A view through the surface has both the reflection of the shore and
// light transmitted from the pool. The wave crests interrupt the edge in
// short, horizontal runs. This is painted once, before the water mesh and
// the animated glints move it, including in thumbnails and photographs.
export function meetWater(bed: RiverBed, land: Coastline) {
  const { w, p, home, sunset } = land
  const { pool } = bed
  const r = random(0x3142 + home * 1111 + 3 * w)
  const begin = meniscus - 25,
    end = meniscus + 46
  bed.color.set(land.color.subarray(0, begin * w))
  const surface = (x: number) =>
    meniscus + sin(x * 0.023 + home) * 1.85 + sin(x * 0.071 + home * 0.21) * 0.81 + cos(x * 0.138) * 0.39
  const edges = Float32Array.from({ length: w }, (_, x) => surface(x))
  const glint = tint(p[1], pool[0], 0.39)
  for (let y = begin; y < end; y++) {
    let breaking = 0
    for (let x = 0; x < w; x++) {
      if (r() < 0.148) breaking = (r() - 0.5) * 6
      const deep = y - edges[x]
      const sun = smooth(0, Math.max(58, w * 0.23), abs(x - sunset))
      const ripple = breaking + 2.9 * sin(y * 2.02 + 0.062 * x) + 1.48 * cos(y * 0.88 + x * 0.051)
      const cross = deep + ripple * 0.86
      const sampleY = round(min(land.h - 1, deep <= 0 ? y : meniscus - deep * 0.72))
      const rx = round(clamp(x + ripple * clamp((deep + 2) * 0.19), 0, w - 1))
      const ref = land.get(rx, sampleY)
      const wet = bed.get(x, y)
      const transmission = step(
        0.29 * smooth(-23, 3, cross) + 0.38 * smooth(-2.3, 1.7, cross) + 0.33 * smooth(1, 44, cross),
        38
      )
      let c = tint(ref, wet, transmission)
      const sparkle =
        smooth(10, 0, abs(cross - 0.7)) * clamp(0.32 + 0.56 * sin(2.41 * deep + x * 0.071 + breaking * 0.52))
      c = tint(c, glint, sparkle * (0.14 + 0.22 * (1 - sun)))
      bed.pixel(x, y, c)
    }
  }
  // Uneven lenses of surface water, with a shaded lip on the underside.
  for (let i = 0; i < w * 0.61; i++) {
    const first = floor(r() * w),
      length = floor(4 + r() ** 2 * 31),
      d = r() ** 2 * 39 - 2
    const strength = (0.12 + 0.55 * r() ** 2) * (1 - clamp(d / 47))
    const dark = r() < 0.42
    const tone = dark ? pool[3] : glint
    const incline = r() - 0.5
    for (let x = first; x < first + length && x < w; x++) {
      const u = (x - first) / length
      const y = round(edges[x] + d + sin(u * 3.14) * incline * 1.5)
      const f = strength * min(1, 6 * min(u, 1 - u))
      bed.pixel(x, y, tint(bed.get(x, y), tone, f))
      if (!dark && strength > 0.36) bed.pixel(x, y + 1, tint(bed.get(x, y + 1), pool[3], f * 0.36))
    }
  }
  for (const d of [1, -1]) bankside(bed, land, d, edges, r)
}

// Water lilies and rushes straddle the surface. Their stems continue
// under water with an offset at the meniscus from refraction.
function bankside(bed: RiverBed, land: Coastline, d: number, edges: Float32Array, r: () => number) {
  const { w, p, home } = land
  const { pool, leaf } = bed
  const span = min(w * (d === 1 ? 0.171 : 0.151), d === 1 ? 161 : 141)
  const scale = clamp(w / 730, 0.53, 1)
  const side = d === 1 ? 0 : w - 1
  const reflect = (x: number, y: number, col: number, k: number) => {
    const a = round(x),
      b = round(y)
    if (a >= 0 && a < w) bed.pixel(a, b, tint(bed.get(a, b), col, clamp(k)))
  }
  const seed = tint(p[10], 0xf2d488, 0.43),
    stalk = tint(leaf[4], p[8], 0.33)
  // A few long, gently curved stems run into the vegetation at the sides.
  for (let i = 0; i < span * 0.14; i++) {
    const base = round(side + d * (4 + r() ** 1.6 * span * 0.79))
    const top = round(edges[base])
    const height = round((52 + r() * 132) * scale)
    const sway = r() * 7,
      drift = d * (0.25 - r() * 0.64),
      a = r() * 8
    for (let j = 0; j < height; j++) {
      const x = base + d * 1.6 + drift * j + sway * sin(j * 0.04 + a) * sin(j * 0.026)
      const opacity = (0.78 - (0.35 * j) / height) * smooth(height, height * 0.64, j)
      reflect(x, top + j, leaf[1], opacity)
      if (i % 3 === 0) reflect(x + d, top + j, leaf[3], opacity * 0.74)
      if (r() < 0.065)
        for (let k = 1; k < 6; k++) reflect(x - k * d, top + j + k * 1.4, leaf[2], opacity * (1 - k / 6))
    }
  }
  // A fringe of rushes with split tips and a warm edge of reflected light.
  for (let i = 0; i < span * 0.48; i++) {
    const x = round(side + d * (2 + r() ** 1.4 * span * 0.51)),
      root = round(edges[x] + r() * 3 - 5)
    const h = round((10 + 52 * r() ** 2) * scale * (1 - (0.64 * abs(x - side)) / span))
    const lean = (r() - 0.32) * d * 0.76,
      bend = (r() - 0.5) * 14
    const light = r(),
      c = tint(leaf[0], stalk, 0.16 + 0.58 * light)
    const reed = i % 11 === 3 && h > 19
    const at = (k: number) => x + lean * k + sin((k / h) * 2.1) * bend
    for (let j = 0; j < h; j++) {
      const a = at(j)
      const y = root - j
      bed.pixel(a, y, c)
      if (j < h * 0.74) bed.pixel(a + d, y, tint(c, seed, 0.14 + 0.27 * light))
      if (j < h * 0.32) bed.pixel(a - d, y, leaf[0])
      if (j < 22) reflect(a + 0.93 * sin(j * 4 + i), root + j, leaf[1], 0.75 * (1 - j / 22))
    }
    if (reed) {
      for (let j = 0; j < 9; j++) {
        const a = at(h - 1) + j * lean * 0.5,
          y = root - h - j
        bed.pixel(a, y, p[9])
        if (j > 0 && j < 8) {
          bed.pixel(a - d, y, leaf[0])
          bed.pixel(a + d, y, tint(seed, p[9], 0.43))
        }
        if (j === 7) bed.pixel(a, y, seed)
      }
    }
  }
  const count = round(span / 8)
  const lily = home === 4 ? 0xf0fbfc : home === 3 ? 0xffb875 : home === 1 ? 0xffeaaa : 0xffe8db
  for (let i = 0; i < count; i++) {
    const mark = i === count - 3 && span > 49
    const x = round(side + d * span * (mark ? 0.63 : 0.07 + 0.88 * r()))
    const y = round(edges[x] - 9 + (12 * i) / count)
    const size = round(max(4, scale * (mark ? 21 : 6 + r() * 14)))
    const green = tint(leaf[3], leaf[5], 0.13 + r() * 0.58)
    const highlight = tint(leaf[5], p[1], 0.29)
    for (let k = -size; k <= size; k++) {
      const len = Math.sqrt(max(0, 1 - (k / size) ** 2))
      const h = round(len * size * 0.17)
      const a = x + d * k
      for (let j = 1; j < 12; j++)
        reflect(a + 2.2 * sin(j * 1.4 + i), y + j, leaf[0], len * 0.58 * (1 - j / 12))
      bed.pixel(a, y + h + 1, leaf[0])
      for (let j = -h; j <= h; j++) {
        const notch = k > 0 && j === 0
        const shade = j === h ? leaf[1] : j === -h ? highlight : green
        bed.pixel(a, y + j, notch ? leaf[2] : shade)
      }
      if (k < 0 && k > -size * 0.73) bed.pixel(a, y - 1, tint(green, highlight, 0.39))
      if (r() < 0.14) bed.pixel(a, y + h + 2, tint(pool[0], p[2], 0.47))
    }
    // One blossom catches the sky. Smaller pink buds sit on the other pad.
    if (mark) {
      const h = round((d === 1 ? 7 : 5) * scale)
      bed.oval(x, y - 1, round(h * 1.18), 2, tint(leaf[1], p[9], 0.38))
      for (let k = -2; k <= 2; k++) {
        const tip = x + round(k * h * 0.69),
          v = y - h - 1 + round(k * k * 0.69)
        const col = tint(lily, home === 1 ? 0xad7634 : 0xb75d67, 0.21 + 0.11 * abs(k))
        bed.line(x, y - 1, tip, v, col)
        bed.line(x, y - 2, tip, v - 1, lily)
        bed.line(x + Math.sign(k), y - 2, tip + Math.sign(k), v, col)
      }
      bed.oval(x, y - 3, 2, 1, 0xffbe5d)
      bed.span(x - 1, x + 1, y - 4, 0xfff3bf)
    }
  }
}
