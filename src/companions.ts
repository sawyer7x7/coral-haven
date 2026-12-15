import { clamp, fromScreen, mix, random, smooth, viewHeight } from './math.ts'
import { helpers, specialAt, type Helper } from './helpers.ts'
import type { Fish, Tank } from './tank.ts'

const { sin, cos, min, max } = Math
export const routines = [
  {
    title: 'Leaf picnic',
    action: 'Sharing greens',
    effect: 15,
    motion: 'inspect',
    nature: 0,
    line: 'Button loosens a patch of green algae on the glass. A little nibble gives the fish energy.'
  },
  {
    title: 'Panko’s spa',
    action: 'Getting polished',
    effect: 14,
    motion: 'sway',
    nature: 4,
    line: 'Panko paddles up from the sand to give a friend a gentle polish. The shrimp gets a snack too.'
  },
  {
    title: 'Bubble lift',
    action: 'Riding bubbles',
    effect: 1,
    motion: 'dance',
    nature: 5,
    line: 'Puff filters the water and releases a stream of bubbles. A passing friend catches a ride up.'
  }
] as const

export function snailPosition(age: number) {
  const angle = 0.108 * age + 0.35
  return { u: 0.083 + 0.026 * sin(angle), v: 0.426 + 0.172 * sin(age * 0.084 + 1), flip: cos(angle) < 0 }
}
export function helperFloor(t: Tank) {
  return min(0.816, t.toolbarTop - 0.049 * min(1, t.aspect / 0.95))
}

// Select occasional encounters with helpers that are awake. Skip the
// shrimp while there are real crumbs on the sand, and favor new friends.
export function nextPartners(t: Tank, last: number) {
  let winner: { fish: Fish; helper: Helper } | null = null,
    best = -Infinity
  const dice = random(t.keeper.seed + Math.floor(10 * t.time))
  for (const helper of t.keeper.helpers) {
    const i = helper.id
    if (!helper.active || (i === 1 && t.cleanup.crumbs.length)) continue
    const seen = new Set(helper.friends?.map((row) => row.kind))
    const value = i === 0 ? 2 * t.eco.algae : i === 1 ? 1 - t.eco.night : t.eco.wind + t.eco.rain
    for (const fish of t.fish) {
      if (fish.eating || fish.meal || fish.interest || fish.age < 12) continue
      const likes = fish.profile.genes.nature[0] === routines[i].nature
      const mood = i === 0 ? 1 - fish.energy : i === 1 ? Number(fish.kind === 0) : Number(fish.kind === 3)
      const score =
        dice() * 4 + value + mood + Number(likes) - 5 * Number(i === last) - 3.5 * Number(seen.has(fish.kind))
      if (score > best) {
        winner = { fish, helper }
        best = score
      }
    }
  }
  return winner
}

export class Partnership {
  readonly helper: Helper
  readonly side: number
  readonly act: (typeof routines)[number]
  point = { x: 0, y: 0, z: 0 }
  goal = { u: 0, v: 0, width: 0 }
  pitch = 0
  private manual: boolean
  private origin: number
  private beat = -1
  private signed = false
  constructor(t: Tank, f: Fish, h: Helper, manual: boolean) {
    this.manual = manual
    this.helper = h
    this.act = routines[h.id]
    this.origin = h.id === 0 ? 0.085 : h.id === 1 ? clamp(t.cleanup.shrimp, 0.28, 0.72) : 0.755
    this.side = this.origin < 0.5 ? 1 : -1
    this.update(t, f, -1)
  }
  update(t: Tank, f: Fish, elapsed: number) {
    const a = t.aspect,
      n = min(1, a / 0.95),
      id = this.helper.id
    const z = this.manual ? 4.05 : 2.84,
      w = f.length / viewHeight(z)
    const start = smooth(0, 1.24, elapsed),
      end = smooth(8.36, 6.48, elapsed),
      focus = start * end
    const s = max(elapsed, 0)
    const station =
      id === 0
        ? snailPosition(this.helper.elapsed)
        : id === 1
          ? { u: this.origin, v: 0.56 }
          : { u: 0.755, v: helperFloor(t) - 0.012 * n }
    const side = this.side
    this.goal = { ...station, width: 0.103 * n }
    let dx = 0.052 * n + 0.56 * w,
      dy = 0
    if (id === 0) {
      dx += 0.018 * n * cos(3.5 * s) * focus
      dy = 0.012 * n * sin(2.2 * s) * focus
      this.pitch = 0.132 * sin(3.5 * s) * focus
    } else if (id === 1) {
      dx = 0.048 * n + 0.39 * w
      dy = -0.04 * w + 0.016 * n * sin(1.52 * s) * focus
      this.pitch = focus * (0.078 * sin(2.55 * s) + 0.044)
    } else {
      const lift = 1 - cos(s * 2.45)
      dx = 0.21 * w + 0.019 * n * sin(2.45 * s) * focus
      dy = -0.082 * n - 0.29 * w - 0.071 * lift * focus * n
      this.pitch = 0.212 * sin(2.45 * s) * focus
    }
    const x = clamp(
      (station.u - 0.5) * a + side * dx,
      min(0, -0.46 * a + w * 0.57),
      max(0, 0.46 * a - w * 0.57)
    )
    const y = clamp(station.v + dy, 0.17 + 0.25 * w, min(0.774, t.toolbarTop - 0.043) - w * 0.34)
    this.point = fromScreen(0.5 + x / a, y, z, a)
    if (elapsed < 0) return
    // Credit only after both animals meet. A canceled approach never
    // collects a discovery, changes the water or draws a fresh reward.
    const beat = Math.floor((s - 1.35) / 2.46)
    if (beat > this.beat && beat < 3) {
      this.beat = beat
      this.feed(t, f, id)
    }
    if (s >= 2.5 && !this.signed) {
      this.signed = true
      this.remember(t, f)
    }
  }
  private feed(t: Tank, f: Fish, id: number) {
    const e = t.eco
    if (id === 0) {
      const bite = min(0.004, max(0, e.algae - 0.215))
      e.algae -= bite
      this.helper.work += bite * 100
      f.energy = clamp(f.energy + 2.6 * bite)
    } else if (id === 1) {
      const clean = min(0.002, e.waste)
      e.waste -= clean
      if (this.beat === 2) f.happy = max(f.happy, 0.81)
    } else {
      const amount = min(0.0028, e.waste)
      e.waste -= amount
      this.helper.work += amount * 100
      e.plankton = clamp(e.plankton + 0.36 * amount, 0, 0.93)
      e.oxygen = min(8.85, e.oxygen + 0.014)
      t.water.impulse(f.x, f.z, 0.034)
    }
  }
  private remember(t: Tank, f: Fish) {
    const h = this.helper,
      k = t.keeper
    const list = (h.friends ??= [])
    const found = list.find((log) => log.kind === f.kind)
    if (found) {
      found.count++
      k.version++
    } else {
      list.push({ fish: f.id, kind: f.kind, day: t.eco.day, count: 1 })
      const info = helpers[h.id]
      if (list.length === specialAt)
        k.lastEvent = { title: info.name + ' · ' + info.coats[2] + ' color unlocked!', rare: true }
      else if (this.manual)
        k.lastEvent = { title: f.profile.name + ' + ' + info.name + ' · New friends · +3 XP', rare: false }
      k.reward(0, 3)
    }
    f.happy = max(1.17, f.happy)
  }
  // The shrimp's route connects its current point on the sand with the
  // near cheek. Match projected coordinates so it follows a turning fin.
  shrimp(t: Tank, f: Fish, elapsed: number, groundU: number, groundV: number) {
    const s = max(0, elapsed)
    const u = smooth(0, 1.35, s) * smooth(7.99, 6.24, s)
    const a = t.aspect,
      h = viewHeight(f.z),
      w = f.length / h,
      n = min(1, a / 0.95)
    const x = 0.5 + f.x / (a * h)
    const y = 0.5 - f.y / h
    const b = 0.5 - 0.5 * cos(s * 6.2)
    const span = clamp(w * 0.62, 0.067 * n, 0.103 * n)
    const reach = (0.298 + 0.082 * b) * w + 0.26 * span
    const cheek = clamp(x - (this.side * reach) / a, (0.057 * n) / a, 1 - (0.057 * n) / a)
    const target = y + 0.235 * w + span * (0.217 + 0.108 * sin(3.4 * s))
    return {
      u: mix(groundU, cheek, u) - (this.side * 0.032 * n * sin(Math.PI * u)) / a,
      v: mix(groundV, target, u) - 0.041 * n * sin(Math.PI * u),
      lift: u,
      size: mix(0.103, span / n, u)
    }
  }
}
