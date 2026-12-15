import type { Tank } from './tank.ts'
import { fromScreen, viewHeight, clamp, TAU, random, smooth } from './math.ts'
import { sight, visibility } from './passage.ts'
import { firstWild } from './wildtiles.ts'

type Paint = (u: number, v: number, z: number, w: number, id: number, opacity: number, flip?: boolean) => void
const rng = random(900311)
const seeds = Array.from({ length: 144 }, (_, i) => ({
  // A low discrepancy start spreads the larger animals across the tank.
  u: (0.193 + i * 0.6179 + rng() * 0.033) % 1,
  v: rng(),
  p: rng() * TAU,
  w: 0.69 + rng() * 0.55,
  z: -7.8 + rng() * 2.9
}))
const fract = (x: number) => x - Math.floor(x)
const { sin, cos } = Math
// Accelerate the swimmers on their power stroke. Dampen the small
// surface displacements at depth and let the background current carry
// the pod laterally. They pass behind the residents and the rock shelves.
function travelers(tank: Tank, paint: Paint, t: number, opacity: number, angels: boolean) {
  const a = tank.aspect,
    spread = clamp(a / 1.6, 0.43, 1.88)
  const total = Math.round((angels ? 11 : 13) * spread)
  const sky = tank.eco
  for (let i = 0; i < total; i++) {
    const d = seeds[i]
    const beat = t * d.w * (angels ? 4.1 : 2.18) + d.p
    const age = fract(d.v + t * d.w * (angels ? 0.024 : 0.016))
    const y = 0.833 - age * 0.785 + (angels ? 0.006 : 0.012) * sin(beat)
    const x = d.u + (0.066 * sin(t * 0.23 + d.p) + 0.022 * cos(t * 0.69 + d.p * 3)) / Math.max(0.8, a)
    const f = fromScreen(x, y, d.z, a)
    const flow = tank.water.flow(f.x, f.y, d.z)
    const u = x + (0.56 * flow.x) / (a * viewHeight(d.z)),
      v = y - flow.y * 0.015
    const fade = opacity * smooth(0.06, 0.2, v) * smooth(0.84, 0.69, v)
    if (fade < 0.014 || u < -0.1 || u > 1.1) continue
    const pose = Math.floor((beat * 8) / TAU) % 8
    const w = d.w * (angels ? 0.089 : 0.102)
    const id = firstWild + (angels ? 16 : i % 3 === 1 ? 8 : 0) + pose
    paint(u, v, d.z, w, id, fade * (0.59 + 0.22 * sky.night))
    if (!angels) {
      const pulse = clamp(-cos(beat))
      if (pulse > 0.04)
        paint(
          u - (0.015 * d.w) / a,
          v - 0.025 * d.w,
          d.z + 0.04,
          0.03 * pulse,
          firstWild + 34,
          pulse * fade * 0.63
        )
    }
  }
}

// Several streams of small silver fish braid together. A moving pressure
// wave runs from leader to tail. The two groups split to skirt a new ripple.
function current(tank: Tank, paint: Paint, t: number, opacity: number) {
  const a = tank.aspect
  const rows = Math.round(clamp(3.55 * a, 3, 9))
  const count = 7
  for (let group = 0; group < 2; group++) {
    const speed = 0.046 * clamp(1.5 / a, 0.55, 1.8)
    const l = t * speed + group * 0.98 + 0.79
    const head = (l % 1.96) - 0.32
    const back = (Math.floor(l / 1.96) + group) % 2 === 1
    const z = -6.05 - group
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < count; i++) {
        const d = seeds[row * count + i + group * 72]
        const column = (row - (rows - 1) * 0.5) / (rows - 1)
        const shift =
          (i * 0.059 + 0.132 * Math.abs(column) + 0.012 * sin(d.p + t * 0.61) + 0.012 * d.v) / Math.max(0.9, a)
        const x = head - shift
        const u = back ? 1 - x : x
        if (u < -0.035 || u > 1.035) continue
        const turn = t * 0.59 - shift * 8 + group * 2.7
        let v =
          0.34 +
          0.093 * cos(turn) +
          0.069 * sin(turn * 0.36 + 3 * x + group) +
          column * (0.173 + 0.048 * cos(turn * 1.24)) +
          0.0075 * sin(d.p + t * 0.73)
        for (const pulse of tank.disturbances)
          if (pulse.size === 1) {
            const h = viewHeight(pulse.z)
            const dx = (u - 0.5) * a - pulse.x / h,
              dy = v - 0.5 + pulse.y / h
            const mag = smooth(0.26, 0, Math.abs(dx)) * smooth(0.183, 0, Math.abs(dy))
            v += (dy < 0 ? -1 : 1) * 0.114 * mag * sin((Math.PI * pulse.age) / 1.5)
          }
        const flash = clamp(0.52 + 0.63 * sin(2.5 * turn + column * 1.3))
        const stroke = Math.floor(t * 5.4 + d.p * 3) % 3
        paint(
          u,
          v,
          z - 0.37 * d.w,
          0.044 * d.w,
          firstWild + 24 + stroke + (flash > 0.67 ? 0 : 3),
          opacity * (0.49 + 0.39 * flash),
          back
        )
      }
  }
}

function bloom(tank: Tank, paint: Paint, t: number, opacity: number) {
  const a = tank.aspect
  const count = Math.round(clamp((39 + 56 * tank.eco.plankton) * a, 32, seeds.length))
  for (let i = 0; i < count; i++) {
    const d = seeds[i]
    const h = t * d.w
    const pulse = smooth(0.12, 1, sin(h * 1.51 + d.p) + 0.2 * sin(h * 0.426))
    if (pulse < 0.02) continue
    const u = d.u + 0.044 * sin(h * 0.22 + d.p)
    const v = 0.17 + 0.52 * d.v + 0.074 * sin(u * TAU + 0.26 * t) + 0.047 * cos(h * 0.4)
    const flow = tank.water.flow((u - 0.5) * a * 12, (0.5 - v) * 12, d.z)
    paint(
      u + flow.x * 0.025,
      v - flow.y * 0.042,
      d.z,
      0.012 + 0.032 * pulse * d.w,
      firstWild + 30 + Math.floor(pulse * 5),
      opacity * pulse * 0.9
    )
  }
  // Dinoflagellates briefly light the turbulent wake when the glass is
  // tapped. World-space coordinates keep their centre fixed during a tour.
  for (const d of tank.disturbances.slice(-6)) {
    if (d.size !== 1) continue
    const age = d.age / 1.5
    const h = viewHeight(d.z)
    for (let i = 0; i < 18; i++) {
      const seed = seeds[i]
      const theta = seed.p + i * 0.41 + age * 0.63
      const r = (0.024 + 0.175 * age) * seed.w
      paint(
        0.5 + (d.x / h + r * cos(theta)) / a,
        0.5 - d.y / h + r * sin(theta),
        d.z + 0.02,
        0.037 * seed.w,
        firstWild + 31 + (i % 5),
        opacity * (1 - age) ** 0.7
      )
    }
  }
}

export function openWater(tank: Tank, paint: Paint) {
  const k = tank.keeper,
    s = k.ocean
  const name = sight(s, k.time)
  if (!name || k.preview !== null || k.editing) return
  const opacity = visibility(s, k.time)
  const t = Math.max(0, k.time - s.start + (tank.frameTime - tank.time))
  if (name === 'Sea sparkle') bloom(tank, paint, t, opacity)
  else if (name === 'Sunbeam shoal') current(tank, paint, t, opacity)
  else travelers(tank, paint, t, opacity, name === 'Sea angels')
}
