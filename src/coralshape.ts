import { Vector3 } from 'three'
import { beds } from './beds.ts'
import { TAU, random } from './math.ts'

type V = Vector3
export type Ring = [V, number, number, number]
const { sin, cos, sqrt } = Math
export function stalks(id: number, emit: (rings: Ring[], seed: number) => void) {
  const rng = random(84 + id * 7),
    mode = beds[id][4]
  let seed = rng()
  const vec = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const jitter = (a: number) => a * (rng() * 2 - 1)
  const stem = (rings: Ring[]) => emit(rings, seed)
  if (mode === 'soft') {
    // Anemone-like colonies consist of independently flexible tapered polyps.
    for (let j = 0; j < 23; j++) {
      seed = rng()
      const angle = j * 2.39996,
        radius = sqrt(j / 23)
      const dx = radius * cos(angle),
        dz = radius * sin(angle)
      const length = (0.58 + 0.55 * rng()) * (1 - radius * radius * 0.57)
      const r = 0.035 + rng() * 0.03
      const root = vec(dx * 0.59, jitter(0.094) - 0.106, dz * 0.42)
      const rings: Ring[] = [[root, r * 1.13, 0, 0]]
      const s = jitter(0.22),
        sway = jitter(0.27)
      for (let k = 1; k <= 6; k++) {
        const t = k / 6
        const v = root
          .clone()
          .add(vec(dx * 0.23 * t + s * t + 0.079 * sin(4.2 * t), length * t, dz * 0.17 * t + sway * t))
        const rr = r * (1.05 - 0.37 * t)
        const hi = (0.26 + seed * 0.18) * t
        rings.push([v, rr, hi, 0.6 * t])
      }
      const [tip, , hi] = rings.at(-1)!
      const tangent = tip.clone().sub(rings[5][0]).normalize()
      rings.push(
        [tip.clone().addScaledVector(tangent, r * 0.91), r * 1.28, hi + 0.01, 0.83],
        [tip.clone().addScaledVector(tangent, r * 1.69), r * 0.93, hi + 0.02, 1],
        [tip.clone().addScaledVector(tangent, r * 2.06), 0, hi + 0.03, 1]
      )
      stem(rings)
    }
  } else {
    const bush = mode === 'bush'
    function branch(origin: V, dir: V, length: number, radius: number, level: number, lo: number, hi: number) {
      seed = rng()
      const mid = origin.clone().addScaledVector(dir, length * 0.51)
      const top = mid.clone().addScaledVector(dir, length * 0.49)
      top.x += jitter(0.12) * length
      top.y += 0.068 * length
      top.z += jitter(0.1) * length
      const start = origin.clone().addScaledVector(dir, -radius * 0.31)
      const width = radius * (level <= 0 ? 0.72 : 0.82)
      const rings: Ring[] = [
        [start, radius, lo, 0],
        [mid, radius * 0.92, (lo + hi) * 0.5, level === 0 ? 0.28 : 0.04],
        [top, width, hi, level === 0 ? 0.57 : 0.13]
      ]
      if (level === 0)
        rings.push([top.clone().addScaledVector(dir, width * 0.72), width * 0.73, hi + 0.013, 0.87])
      rings.push([
        top.clone().addScaledVector(dir, width * (level === 0 ? 1.03 : 0.53)),
        0,
        hi + 0.022,
        level === 0 ? 1 : 0.14
      ])
      stem(rings)
      if (level === 0) {
        return
      }
      const count = level > 2 ? 3 : 2 + Number(rng() < 0.21)
      for (let i = 0; i < count; i++) {
        const axis = dir.clone()
        const a = TAU * (i / count + rng() * 0.19) + origin.x * 4.1 + origin.z * 7
        axis.x += i === 0 ? jitter(0.24) : cos(a) * 0.97
        axis.z += i === 0 ? jitter(0.24) : sin(a) * 0.97
        axis.y = Math.max(0.23, axis.y * (i === 0 ? 1.34 : 0.88) + 0.14 + jitter(0.15))
        axis.normalize()
        const from = i === 2 ? mid : top
        const at = i === 2 ? (lo + hi) * 0.5 : hi
        branch(
          from,
          axis,
          length * (0.59 + 0.31 * rng()),
          radius * (0.72 + rng() * 0.13),
          level - 1,
          at,
          at + (bush ? 0.178 : 0.135) * (0.8 + rng() * 0.75)
        )
      }
    }
    const count = bush ? 8 : 5
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996,
        r = sqrt(i / count)
      const x = r * cos(angle),
        z = r * sin(angle)
      const dir = vec(x * (bush ? 0.65 : 1.48), 1 - r * 0.43, z * (bush ? 0.61 : 1.36)).normalize()
      const root = vec(x * (bush ? 0.49 : 0.24), -0.115 + jitter(0.047), z * (bush ? 0.45 : 0.22))
      branch(
        root,
        dir,
        (bush ? 0.39 : 0.48) * (0.8 + rng() * 0.44),
        bush ? 0.094 : 0.099,
        2,
        0,
        0.12 + 0.062 * rng()
      )
    }
  }
}
// Bloom particles emerge from the same tips as the visible coral mesh.
export type Polyp = { pos: Vector3; growth: number; seed: number }
const tips = new Map<number, Polyp[]>()
export function polyps(id: number) {
  const known = tips.get(id)
  if (known) return known
  const list: Polyp[] = []
  stalks(id, (rings, seed) => {
    const [pos, , growth, tip] = rings.at(-1)!
    if (tip === 1) list.push({ pos, growth, seed })
  })
  tips.set(id, list)
  return list
}
