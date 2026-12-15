import { Tile, tint, ink } from './pixels.ts'
import { TAU } from './math.ts'

// Project a small cratered sphere facing the camera. Move a light around
// the sphere so a crescent stays on the correct side through each phase.
export function lunarDisk(t: Tile, cx: number, cy: number, r: number, turns: number, sky = 0x363d89) {
  const angle = TAU * turns
  const lx = Math.sin(angle) * 0.951,
    ly = -Math.sin(angle) * 0.308,
    lz = -Math.cos(angle)
  const dim = tint(sky, 0x8374c1, 0.25)
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const x = i / r,
        y = j / r,
        q = x * x + y * y
      if (q > 1.03) continue
      const z = Math.sqrt(Math.max(0, 1 - q))
      const light = lx * x + ly * y + lz * z
      const crater =
        (x + 0.43) ** 2 + (y - 0.31) ** 2 < 0.043 ||
        (x - 0.35) ** 2 + (y + 0.34) ** 2 < 0.024 ||
        (x + 0.16) ** 2 + (y - 0.56) ** 2 < 0.009
      const edge = q > 0.76
      const material = crater ? 0xffd091 : edge ? 0xffe3a5 : 0xfffacf
      const dark = crater ? tint(dim, 0x222466, 0.22) : edge ? tint(dim, 0xbbd7ff, 0.26) : dim
      const color = light < -0.034 ? dark : light < 0.05 ? tint(dark, material, 0.63) : material
      t.pixel(cx + i, cy + j, color)
    }
}
const frames = new Map<number, string>()
export function lunarIcon(index: number) {
  if (!frames.has(index)) {
    const t = new Tile(23, 23)
    t.oval(11, 11, 11, 11, ink)
    lunarDisk(t, 11, 11, 10, index / 8)
    frames.set(index, t.svg('phase-icon'))
  }
  return frames.get(index)!
}
