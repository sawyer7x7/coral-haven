export const PI = Math.PI
export const TAU = 2 * PI
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const damp = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt))
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const random = (seed: number) => () => {
  let n = (seed += 0x6d2b79f5)
  n = Math.imul(n ^ (n >>> 15), n | 1)
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296
}

export interface XYZ {
  x: number
  y: number
  z: number
}
export const distanceSq = (a: XYZ, b: XYZ) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2
// One world unit spans a tenth of the glass height at the centre of the tank.
export const EYE_Z = 14
export const RATIO = 16 / 9
export const viewHeight = (z: number) => ((EYE_Z - z) * 10) / EYE_Z
export function fromScreen(u: number, v: number, z: number, aspect = RATIO) {
  const h = viewHeight(z)
  return { x: (u - 0.5) * h * aspect, y: (0.5 - v) * h, z }
}
