import { Partnership } from './companions.ts'
import type { Helper } from './helpers.ts'
import { Habitat } from './fishwatch.ts'
import { isTiny } from './species.ts'
import { decorations } from './catalog.ts'
import { diameter } from './layout.ts'
import { clamp, fromScreen, random, smooth, viewHeight } from './math.ts'
import type { Fish, Tank } from './tank.ts'

// Our three permanent neighbors are always here, even on a brand new reef.
// The other visits take place around the decorations in the active layout.
export type Moment = { season?: number; spot: number; fish: number; day: number; place: number }
const neighborNames = ['Starfish', 'Pearl clam', 'Reef crab']
export const neighbors = neighborNames.length
export const spotNames = [...neighborNames, ...decorations.map((d) => d.name)]
type Activity = {
  action: string
  line: string
  nature: number
  effect: number
  motion: 'dance' | 'nap' | 'inspect' | 'sway'
}
export const activities: Activity[] = [
  {
    action: 'Dancing',
    line: 'tried to count the starfish’s arms. They kept wiggling so the two of them danced instead.',
    nature: 5,
    effect: 127,
    motion: 'dance'
  },
  {
    action: 'Bubble gazing',
    line: 'found a whole upside-down reef reflected in the clam’s pearl.',
    nature: 2,
    effect: 123,
    motion: 'inspect'
  },
  {
    action: 'Crab walking',
    line: 'practiced swimming sideways. The crab was a very patient teacher.',
    nature: 4,
    effect: 5,
    motion: 'dance'
  },
  {
    action: 'Napping',
    line: 'curled up by the cottage window. The lamplight made a tiny patch of sunshine.',
    nature: 1,
    effect: 16,
    motion: 'nap'
  },
  {
    action: 'Treasure hunting',
    line: 'dug up a very shiny pebble and left it with the treasure for someone else to find.',
    nature: 0,
    effect: 15,
    motion: 'inspect'
  },
  {
    action: 'Chasing lights',
    line: 'played a game of tag with the little lights around the jelly lantern.',
    nature: 5,
    effect: 125,
    motion: 'dance'
  },
  {
    action: 'Playing royals',
    line: 'declared a royal holiday. All the little fish were invited to the castle.',
    nature: 4,
    effect: 127,
    motion: 'sway'
  },
  {
    action: 'Having tea',
    line: 'brewed a pot of seaweed tea. A pink petal floated inside every cup.',
    nature: 4,
    effect: 126,
    motion: 'inspect'
  },
  {
    action: 'Napping',
    line: 'fell asleep under the moon and woke up with a pocketful of dreams.',
    nature: 1,
    effect: 129,
    motion: 'nap'
  },
  {
    action: 'Watching fireflies',
    line: 'watched a glowworm blink out a secret little message.',
    nature: 0,
    effect: 125,
    motion: 'sway'
  },
  {
    action: 'Posting a note',
    line: 'slipped a tiny thank-you note into the mailbox for the next traveler.',
    nature: 3,
    effect: 131,
    motion: 'inspect'
  },
  {
    action: 'Ringing the bell',
    line: 'played three notes on the wind bell. The current carried the tune away.',
    nature: 2,
    effect: 124,
    motion: 'dance'
  },
  {
    action: 'Sheltering',
    line: 'found a little hideaway with a mushroom for a roof. Even the rain sounded cozy inside.',
    nature: 3,
    effect: 126,
    motion: 'sway'
  },
  {
    action: 'Reading',
    line: 'wandered into the book nook and read a story about a sky full of flying fish.',
    nature: 0,
    effect: 131,
    motion: 'inspect'
  },
  {
    action: 'Daydreaming',
    line: 'sent a cloud swinging up toward the surface. A little star waved back.',
    nature: 1,
    effect: 130,
    motion: 'sway'
  }
]

export function neighbor(i: number, time: number, aspect: number, dockTop: number, dockMargin: number) {
  const narrow = Math.min(1, aspect / 0.95)
  const z = [6.21, 6.22, 5.67][i]
  const u = i === 0 ? 0.127 : i === 1 ? 0.88 : 0.5 + 0.072 * Math.sin(time * 0.17)
  const w = [0.116, 0.133, 0.099][i]
  const aboveToolbar = i === 2 || Math.min(u, 1 - u) + (0.66 * w * narrow) / aspect > dockMargin - 0.01
  const toe = (i === 2 ? 0.4 : 0.68) * w * narrow
  const ceiling = aboveToolbar ? dockTop - 0.012 - toe : 1
  const v = i === 2 ? Math.min(0.817, ceiling) + 0.004 * Math.sin(time * 4.45) : Math.min(0.805, ceiling)
  return { u, v, w, z }
}
export function location(t: Tank, id: number) {
  if (!Number.isInteger(id) || id < 0 || id >= spotNames.length) return null
  if (id < neighbors) {
    const { u, v, w } = neighbor(id, t.time, t.aspect, t.toolbarTop, t.toolbarMargin)
    return { u, v, width: w * Math.min(1, t.aspect / 0.95) }
  }
  const item = t.keeper.cabinet.find((o) => o.index === id - neighbors)
  if (!item?.shown) return null
  return { u: item.u, v: item.v, width: diameter(item, t.aspect) }
}

export function pickSpot(t: Tank, last: number) {
  const k = t.keeper,
    rng = random(k.seed + k.minutes * 9527 + Math.floor(k.time * 10))
  let chosen: { fish: Fish; spot: number } | null = null,
    best = -Infinity
  for (let i = 0; i < spotNames.length; i++) {
    const p = location(t, i)
    if (!p) continue
    const job = activities[i]
    const mood = job.motion === 'nap' ? t.eco.night : i === 12 ? t.eco.rain : 0
    const novelty = k.moments.some((m) => m.spot === i) ? 0 : 1.5
    for (const f of t.fish) {
      if (f.meal || f.eating || f.interest) continue
      const h = viewHeight(f.z)
      const distance = Math.hypot(f.x / h - (p.u - 0.5) * t.aspect, f.y / h - (0.5 - p.v))
      const score =
        rng() * 3.4 -
        distance * 1.15 +
        (i === last ? -4 : 0) +
        novelty +
        mood * 1.7 +
        (f.profile.genes.nature[0] === job.nature ? 0.92 : 0) +
        (f.profile.spot === i ? 1.35 : 0)
      if (score > best) {
        chosen = { fish: f, spot: i }
        best = score
      }
    }
  }
  return chosen
}

export class Outing {
  private t: Tank
  readonly fish: Fish
  readonly spot: number
  readonly habitat: Habitat | null
  readonly team: Partnership | null = null
  readonly manual: boolean
  readonly start: number
  readonly act: Activity
  arrived: number | null = null
  private side: number
  point = { x: 0, y: 0, z: 0 }
  goal = { u: 0, v: 0, width: 0 }
  constructor(t: Tank, f: Fish, id: number | 'habit' | Helper, manual: boolean) {
    this.t = t
    this.fish = f
    this.spot = typeof id === 'number' ? id : typeof id === 'object' ? -2 : -1
    this.manual = manual
    this.start = t.time
    if (id === 'habit') {
      const q = (this.habitat = new Habitat(t, f, manual))
      this.side = q.side
      this.act = q.act
      this.point = q.point
      this.goal = q.goal
      return
    }
    this.habitat = null
    if (typeof id === 'object') {
      const visit = (this.team = new Partnership(t, f, id, manual))
      this.side = visit.side
      this.act = visit.act
      this.point = visit.point
      this.goal = visit.goal
      return
    }
    this.act = activities[id]
    const p = location(t, id)!
    this.side = p.u < 0.4 ? 1 : p.u > 0.6 ? -1 : f.x > (p.u - 0.5) * viewHeight(f.z) * t.aspect ? 1 : -1
    this.aim(p)
  }
  get elapsed() {
    return this.arrived === null ? -1 : this.t.time - this.arrived
  }
  private aim(p: typeof this.goal) {
    const t = this.t,
      a = t.aspect,
      f = this.fish
    const n = Math.min(1, a / 0.95)
    const z = this.manual ? 4.05 : clamp(3.38 - (!isTiny(f.kind) ? f.length * 0.38 : 0), 1, 3.6)
    const w = f.length / viewHeight(z)
    const pad = w * 0.6
    const offset = 0.46 * p.width + pad + 0.025 * n
    const stage = clamp(
      (p.u - 0.5) * a + this.side * offset,
      Math.min(0, -0.46 * a + pad),
      Math.max(0, 0.46 * a - pad)
    )
    const motion = this.act.motion
    const s = Math.max(0, this.elapsed),
      fade = smooth(0, 1.15, s)
    const lift = p.v < 0.36 ? -1 : 1
    const height = clamp(
      p.v - lift * (0.26 * p.width + 0.18 * w + 0.034 * n),
      0.17 + pad * 0.42,
      0.788 - pad * 0.4
    )
    const wave =
      motion === 'dance'
        ? Math.sin(s * 3.6) * 0.06
        : motion === 'nap'
          ? Math.sin(s * 1.2) * 0.009
          : Math.sin(s * 1.72) * 0.021
    const side =
      motion === 'sway' ? Math.sin(s * 1.75) * 0.035 : motion === 'inspect' ? (Math.cos(s * 3) - 1) * 0.012 : 0
    this.goal = p
    this.point = fromScreen(0.5 + (stage + this.side * n * side * fade) / a, height + n * wave * fade, z, a)
  }
  update() {
    const t = this.t,
      f = this.fish,
      q = this.habitat
    if (
      !f.swimming ||
      t.keeper.editing ||
      t.keeper.preview !== null ||
      t.play ||
      t.swimDate ||
      f.meal ||
      this.elapsed > 8.4 ||
      t.time - this.start > 36
    )
      return false
    if (q) {
      q.update(t, f, this.elapsed)
      this.goal = q.goal
      this.point = q.point
      if (!q.touched && this.elapsed >= 1.25) {
        q.touched = true
        t.keeper.observeHabit(f, this.manual)
      }
    } else if (this.team) {
      const q = this.team
      if (!q.helper.active) return false
      q.update(t, f, this.elapsed)
      this.point = q.point
      this.goal = q.goal
    } else {
      const p = location(t, this.spot)
      if (!p) return false
      this.aim(p)
    }
    const d = this.distance
    if (this.arrived === null && d < 0.29 + 0.055 * f.length) {
      this.arrived = t.time
      f.happy = this.act.motion === 'nap' ? 0 : 1.1
      if (q || this.team) return true
      t.keeper.rememberSpot(f, this.spot)
      if (this.manual) t.keeper.favor(f, 'visit', this.spot)
    }
    return true
  }
  clearWay(f: Fish) {
    if (!this.manual || f === this.fish || f.z < 1.2 || f.meal) return
    // Nearby residents test their projected heading, then give a watched
    // visitor room by easing behind or swimming above and below the spot.
    const p = this.point,
      h = viewHeight(f.z),
      m = viewHeight(p.z)
    const dx = (f.x + f.heading.x * f.speed * 1.42) / h - p.x / m
    const dy = (f.y + f.heading.y * f.speed * 0.43) / h - p.y / m
    const span = this.fish.length / m + f.length / h
    const distance = (dx / (0.12 + 0.57 * span)) ** 2 + (dy / (0.11 + 0.46 * span)) ** 2
    if (distance >= 1) return
    const amount =
      smooth(1, 0, distance) * smooth(0, 0.94, this.t.time - this.start) * smooth(8.3, 6.8, this.elapsed)
    const sign = dy > 0 ? 1 : -1
    return {
      x: Math.sign(dx) * 0.49 * amount,
      y: sign * amount * 1.27,
      z: -amount * 1.64 * smooth(1.2, 3.75, f.z),
      pitch: 0.36 * amount
    }
  }
  private get distance() {
    const p = this.point,
      f = this.fish
    return Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z)
  }
  steer() {
    const f = this.fish,
      p = this.point,
      d = this.distance
    const approach = smooth(0.19, 1.16, d)
    const scale = approach / Math.max(0.001, d)
    const pitch =
      this.habitat?.pitch ??
      this.team?.pitch ??
      (this.act.motion === 'nap' ? -0.044 : 0.054 * Math.sin(this.t.time * 2.15 + f.offset))
    const speed = this.manual ? 2.35 : 1.7
    return {
      x: (p.x - f.x) * scale - this.side * (1 - approach),
      y: (p.y - f.y) * scale + pitch * (1 - approach),
      z: (p.z - f.z) * scale,
      pace: Math.min(speed, 0.18 + d * 1.13),
      hold: 1 - smooth(0.3, 1.32, d)
    }
  }
}
