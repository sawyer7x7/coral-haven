import { firstField } from './fieldart.ts'
import { firstHelper, helperTiles, spriteNumber } from './helpart.ts'
import { fromScreen, clamp, viewHeight, smooth, TAU } from './math.ts'
import { helperFloor, snailPosition } from './companions.ts'
import { neighbor } from './comfort.ts'
import type { Friend } from './particles.ts'
import type { Tank } from './tank.ts'

type Badge = (u: number, v: number, z: number, w: number, id: number, opacity?: number, flip?: boolean) => void
export function onReef(t: Tank, markers: Friend[], badge: Badge) {
  const a = t.aspect,
    n = Math.min(1, a / 0.95),
    time = t.frameTime,
    k = t.keeper
  for (const m of markers) m.width = 0
  if (!k.helpers.length || k.editing || k.preview !== null) return
  const crab = neighbor(2, time, a, t.toolbarTop, t.toolbarMargin)
  const floor = helperFloor(t)
  // An arc over the crab and the nest gives the shrimp room to cross
  // even when the viewer narrows the aquarium into a vertical window.
  function lane(u: number) {
    const avoid = (x: number, w: number) => smooth(w, 0.025, (Math.abs(u - x) * a) / n)
    const bump = avoid(crab.u, 0.152) * 0.105
    const egg = k.egg ? avoid(0.609, 0.122) * 0.165 : 0
    const puff = k.helpers.some((h) => h.id === 2 && h.active) ? avoid(0.755, 0.112) * 0.098 : 0
    return floor - n * Math.max(bump, egg, puff)
  }
  for (const h of k.helpers) {
    if (!h.active) continue
    const id = h.id,
      m = markers[id],
      age = h.elapsed
    const tapped = Math.max(0, time - m.last)
    const trip = t.outing?.team?.helper === h ? t.outing : null
    const since = trip?.elapsed ?? -1
    const meeting = since > 1.21 && since < 7.04
    const happy = tapped < 1.1
    const z = [5.3, 5.6, 5.25][id]
    let w = [0.096, 0.103, 0.098][id]
    const wave = Math.sin(TAU * tapped * 1.8) * (1 - clamp(tapped / 1.1))
    let u = 0,
      v = 0,
      flip = false,
      pace = 3
    if (id === 0) {
      const angle = 0.108 * age + 0.35
      const position = snailPosition(age)
      u = position.u
      v = position.v
      flip = meeting ? false : position.flip
      for (let i = 0; i < 4; i++) {
        const f = (time * 0.54 + 0.25 * i) % 1
        const x = 0.083 + 0.026 * Math.sin(angle - 0.405 * f)
        const y = 0.426 + 0.172 * Math.sin((age - f * 4) * 0.084 + 1)
        badge(x, y - 0.02 * f * n, z - 0.1, 0.012 + (1 - f) * 0.012, 15, 0.66 * (1 - f))
      }
    } else if (id === 1) {
      u = t.cleanup.shrimp
      v = lane(u) - n * (0.008 + 0.009 * Math.abs(Math.sin(age * 5)))
      flip = t.cleanup.facing < 0
      pace = 5
      if (time - t.cleanup.nom < 0.85) badge(u, v - 0.079 * n, z, 0.035, 15, clamp(1.35 - time + t.cleanup.nom))
      for (const c of t.cleanup.crumbs) {
        badge(
          c.u,
          lane(c.u) + n * 0.008,
          z - 0.14,
          0.044,
          firstHelper + helperTiles.length,
          clamp(c.expires - time)
        )
      }
      const motion = trip?.team?.shrimp(t, trip.fish, since, u, v)
      badge(u, lane(u) + 0.024 * n, z - 0.02, 0.091, 18, 0.42 - 0.3 * (motion?.lift ?? 0))
      if (motion && trip?.team && motion.lift > 0) {
        u = motion.u
        v = motion.v
        w = motion.size
        flip = trip.team.side < 0
        pace = 7
      }
    } else {
      u = 0.755
      v = floor - 0.012 * n
      pace = 2 + t.eco.wind * 2.8
      badge(u, v + 0.038 * n, z - 0.05, 0.118, 17)
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.45 + 0.33 * i) % 1
        badge(
          u + ((0.024 * (i - 1) + 0.007 * Math.sin(6 * p + i)) * n) / a,
          v - (0.018 + p * 0.113) * n,
          z - 0.1,
          0.016 + 0.014 * p,
          1,
          1 - 0.7 * p
        )
      }
    }
    if (trip && since > 0.01) showRoutine(t, id, trip.fish, u, v, z, n, since, badge)
    if (happy) v -= n * (0.016 + 0.025 * wave)
    const happyPose =
      happy || (id === 1 && time - t.cleanup.nom < 0.79) || (meeting && Math.sin(since * 4.15) > 0.19)
    const frame = happyPose ? 3 : [0, 1, 0, 2][Math.floor(time * pace) % 4]
    const p = fromScreen(u, v, z, a)
    m.x = p.x
    m.y = p.y
    m.z = z
    m.width = w * n * viewHeight(z)
    badge(u, v, z, w, firstHelper + spriteNumber(id, h.coat, frame), 1, flip)
    if (tapped < 1.4) badge(u, v - n * (0.055 + tapped * 0.06), z + 0.1, 0.04, 5, clamp((1.4 - tapped) * 2.25))
  }
}

function showRoutine(
  t: Tank,
  id: number,
  f: Tank['fish'][number],
  u: number,
  v: number,
  z: number,
  n: number,
  s: number,
  badge: Badge
) {
  const h = viewHeight(f.z),
    a = t.aspect
  const x = 0.5 + (f.x + f.length * Math.cos(f.yaw) * 0.39) / (a * h)
  const y = 0.5 - f.y / h
  const fade = smooth(0.2, 1.28, s) * smooth(7.84, 6.72, s)
  if (!fade) return
  if (id === 0) {
    // The snail grazes a little bank of green dots. Flecks of weed
    // detach in small clumps and the swimmer takes them from the water.
    for (let i = 0; i < 7; i++) {
      const p = (s * 0.74 + i / 7) % 1
      const xx = u + (x - u) * p + (0.008 * Math.sin(i * 4 + p * 6) * n) / a
      const yy = v - 0.009 * n + (y - v) * p - 0.026 * Math.sin(p * Math.PI) * n
      const size = 0.012 + 0.007 * Math.cos(i * 3) ** 2
      badge(xx, yy, z + 0.1, size, i % 2 ? firstField + 8 : firstField + 9, fade * Math.sin(p * Math.PI))
    }
  } else if (id === 1) {
    for (let i = 0; i < 4; i++) {
      const p = (s * 0.97 + i * 0.25) % 1
      const side = Math.cos(f.yaw)
      badge(
        u + ((0.008 * Math.cos(i * 5 + p * 5) + side * 0.034) * n) / a,
        v - (0.014 + 0.079 * p) * n,
        z + 0.06,
        0.014 + 0.012 * Math.sin(Math.PI * p),
        i % 2 ? 15 : 14,
        fade * Math.sin(p * Math.PI)
      )
    }
  } else {
    for (let i = 0; i < 17; i++) {
      const p = (s * 0.54 + i * 0.286) % 1
      const dx = 0.025 * Math.cos(i * 4.14) + 0.012 * Math.sin(1.8 * i + p * 9)
      const xx = u + (x - u) * 0.5 * p + (dx * n) / a
      badge(
        xx,
        v - (0.036 + p * 0.395) * n,
        z - 0.06,
        0.014 + 0.019 * Math.sin(i * 4) ** 2,
        1,
        fade * Math.sin(p * Math.PI)
      )
    }
  }
  if (s > 2.5 && s < 4.4) {
    const p = (s - 2.5) / 1.9
    const shift = id === 1 ? (Math.sign(Math.cos(f.yaw)) * 0.041 * n) / a : 0
    badge(u + shift, v - (0.057 + 0.066 * p) * n, z + 0.16, 0.041, 5, Math.sin(p * Math.PI))
  }
}
