import { polyps } from './coralshape.ts'
import { beds } from './beds.ts'
import { clamp, damp, distanceSq, fromScreen, random, smooth, TAU, viewHeight } from './math.ts'
import type { Tank, Fish } from './tank.ts'
import { DT } from './water.ts'

// Bundles move in world space on the simulation clock. The same drifting
// particles are food to the small planktivores and points in each renderer.
export const bloomLimit = 112
type Bundle = {
  x: number
  y: number
  z: number
  bed: number
  size: number
  phase: number
  age: number
  life: number
  rise: number
  vx: number
  vy: number
  vz: number
}
export class CoralBloom {
  motes: Bundle[] = []
  private rng = random(33983)
  private clock = 0
  private left = 0
  private bed = 0
  fed = 0
  released = 0
  private release(t: Tank, id: number) {
    const colony = t.eco.colonies[id],
      growth = colony.growth
    const tips = polyps(id)
    const [u, v, z, width, kind] = beds[id]
    const origin = fromScreen(u, v, z, t.aspect)
    const scale = width * (0.41 + growth * 0.66)
    const softness = Number(kind === 'soft')
    for (let n = 0; n < 6; n++) {
      const bud = tips[Math.floor(this.rng() * tips.length)]
      if (bud.growth > 0.17 + growth * 0.88) continue
      const p = bud.pos,
        time = t.time,
        h = Math.max(0, p.y)
      const warp = h * h * (0.026 + softness * 0.123)
      const bend = Math.sin(
        time * (1.25 + 0.39 * t.eco.wind) + 0.64 * p.x + 2.6 * p.z + bud.seed * softness * 1.24 - 1.62 * h
      )
      const x = origin.x + scale * clamp(t.aspect / 1.45, 0.48, 1.3) * (p.x + warp * (bend + t.eco.wind * 0.41))
      const y = origin.y + scale * p.y
      const depth = z + 0.022 + scale * (p.z + warp * Math.cos(time * 1.4 + bud.seed * 2))
      if (Math.abs(x) > viewHeight(depth) * t.aspect * 0.487) continue
      this.motes.push({
        x,
        y,
        z: depth,
        bed: id,
        age: 0,
        life: 10 + this.rng() * 8,
        rise: 0.32 + this.rng() * 0.25,
        size: (0.085 + 0.09 * this.rng()) * clamp(0.35 + t.aspect * 0.63, 0.64, 1),
        phase: this.rng() * TAU,
        vx: (this.rng() - 0.5) * 0.19,
        vy: 0.12,
        vz: 0.06
      })
      this.released++
      break
    }
  }
  step(t: Tank) {
    const { bloom, colonies } = t.eco
    if (bloom > 0.02 && this.motes.length < bloomLimit) {
      this.clock += DT * bloom * (0.86 + 0.07 * colonies.length)
      if (this.clock > 0) {
        if (!this.left) {
          this.bed = Math.floor(this.rng() * colonies.length)
          this.left = 1 + Math.floor(this.rng() * 4)
        }
        const growth = colonies[this.bed].growth
        if (growth > 0.3 && this.rng() < 0.46 + 0.55 * growth) this.release(t, this.bed)
        this.left--
        this.clock -= this.left ? 0.061 : 0.15 + this.rng() * 0.38
      }
    }
    for (let j = this.motes.length - 1; j >= 0; j--) {
      const m = this.motes[j]
      m.age += DT
      if (m.age > m.life || m.y > 5.05 || bloom < 0.001) {
        this.motes.splice(j, 1)
        continue
      }
      const flow = t.water.flow(m.x, m.y, m.z)
      const rotation = m.phase + m.age * 1.27
      m.vx = damp(m.vx, 0.12 * Math.sin(rotation) + flow.x * 1.44, 2.1, DT)
      m.vy = damp(m.vy, m.rise + flow.y * 0.61 + 0.034 * Math.cos(rotation * 2), 2.4, DT)
      m.vz = damp(
        m.vz,
        // Some of the bundles enter the offshore stream. Spread them
        // through the deeper feeding lanes as they rise into open water.
        0.084 * Math.cos(rotation) + flow.z * 1.3 - (0.28 + 0.29 * Math.cos(m.phase)) * smooth(0, 1.9, m.age),
        2.2,
        DT
      )
      m.x += DT * m.vx
      m.y += DT * m.vy
      m.z = clamp(m.z + DT * m.vz, -6, 5.42)
    }
  }
  forage(f: Fish) {
    let nearest: Bundle | undefined
    let best = 5.6
    for (const m of this.motes) {
      if (m.y > 3.25 || m.y < -2.9 || m.age < 0.7 || m.z > 4.5) continue
      const d = distanceSq(m, f)
      if (d >= best || (m.x - f.x) * f.heading.x < -0.23) continue
      nearest = m
      best = d
    }
    if (!nearest) return
    const m = nearest
    const mouth = 0.39 * f.length
    const gap = Math.hypot(
      m.x - f.x - mouth * f.heading.x,
      m.y - f.y - mouth * f.heading.y,
      m.z - f.z - mouth * f.heading.z
    )
    if (gap < 0.185 + m.size * 0.5) {
      this.motes.splice(this.motes.indexOf(m), 1)
      f.energy = clamp(f.energy + 0.018)
      f.eating = 1.7
      this.fed++
    }
    return m
  }
}
export function bloomOpacity(m: Bundle, intensity: number) {
  return (
    smooth(0, 0.33, m.age) *
    smooth(0, 1.42, m.life - m.age) *
    smooth(0, 1, 5.05 - m.y) *
    smooth(0.003, 0.63, intensity)
  )
}
