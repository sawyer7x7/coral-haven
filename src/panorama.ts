import { Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
import type { Life, Seat } from './sunroom.ts'

export type Shore = Pick<Seat, 'width' | 'height' | 'desk'> & { water: Pick<Seat['water'], 'x' | 'y'> }
export type Vista = {
  width: number
  edge: number
  line: number
  bottom: number
  slim: boolean
  at: number
  season: number
  shade: number
  night: number
  cloud: number
  rain: number
}
export function outside(s: Shore, m: Life, horizon: number, dim: number): Vista {
  const slim = s.water.x < 48
  return {
    width: s.width,
    edge: slim ? Math.round(s.width * 0.25) : s.water.x,
    line: horizon,
    bottom: s.desk - 22,
    slim,
    at: m.time,
    shade: dim,
    night: m.night,
    season: m.season,
    cloud: m.ambient,
    rain: m.rain
  }
}

// Reflect the shoreline into the painted water. Sample only above the
// surface so a moving reflection never becomes its own input.
export function reflection(b: Tile, v: Vista, water: number = 0x558df1) {
  const { width: w, line, shade, at, bottom, slim } = v
  if (slim) return
  const d0 = line + 1,
    h = Math.min(bottom - d0, line, 66)
  const r = random(5243)
  for (let y = 0; y < h; y++) {
    if (r() < 0.15 + (0.41 * y) / h) continue
    const strength = 0.76 * (1 - y / h) ** 1.35
    const offset = Math.round(Math.sin(at * 1.36 + 0.62 * y) * 1.5 + (r() - 0.5) * (3 + (5 * y) / h))
    const skyline = line - Math.floor(y * 1.44)
    if (skyline < 0) break
    for (let x = 0; x < w; x++) {
      const a = b.get(x + offset, skyline)
      if (!a) continue
      const blend = tint(a, water, 0.17 + 0.14 * shade)
      b.pixel(x, d0 + y, tint(b.get(x, d0 + y), blend, strength))
    }
  }
}
export function lightOnWater(b: Tile, v: Vista, x: number, y: number, c: number) {
  if (v.slim) return
  const n = random(x * 29 + y)
  for (let i = 1; i < 32 && i + y < v.bottom; i++) {
    if (n() > 0.67) continue
    const dx = Math.round(x + (n() - 0.5) * 5 + Math.cos(i * 2.4 + v.at * 1.3))
    const color = tint(b.get(dx, i + y), c, clamp((1 - i / 32) * (0.36 + 0.42 * v.night)) * (n() * 0.53 + 0.46))
    b.span(dx - 1, dx + n() * 4, y + i, color)
  }
}
export function halo(t: Tile, x: number, y: number, r: number, c: number, v: number) {
  x = Math.round(x)
  y = Math.round(y)
  if (v < 0.02) return
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const d = i * i + j * j
      if (d >= r * r) continue
      const a = t.get(x + i, y + j)
      if (a) t.pixel(x + i, y + j, tint(a, c, v * (1 - d / (r * r)) ** 2))
    }
}
