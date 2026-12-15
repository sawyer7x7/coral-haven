import { beds } from './beds.ts'
import { clamp, fromScreen, random, smooth, viewHeight } from './math.ts'
import { DT } from './water.ts'
import type { Fish, Tank } from './tank.ts'

export const fieldTitles = [
  'Anemone hop',
  'Coral pillow',
  'A little lawn',
  'Figure eight',
  'Sponge tasting',
  'Shell inspector',
  'Golden drift',
  'A silver school',
  'Bubble hello',
  'Ledge dash',
  'Holding still',
  'Longnose dive',
  'Sand skipper',
  'Lazy loops',
  'Pad patrol',
  'Pebble hunt',
  'Lily waltz',
  'Bubble nursery',
  'Moss pillow'
]
const actions = [
  'Fanning',
  'Napping',
  'Grazing',
  'Weaving',
  'Tasting',
  'Peeking',
  'Catching plankton',
  'Leading the school',
  'Bobbing',
  'By the ledge',
  'Hovering',
  'Exploring coral',
  'Sand hopping',
  'Gliding',
  'Nudging a pad',
  'Sifting pebbles',
  'Dancing',
  'Blowing a nest',
  'Resting on moss'
]
const sites = [
  [1, 5, 8],
  [2, 5, 6, 9],
  [3, 4, 9, 10],
  [2, 6],
  [2, 5, 6],
  [3, 4, 10],
  [],
  [],
  [2, 6],
  [2],
  [1, 4, 10, 11],
  [3, 5, 6],
  [],
  [],
  [],
  [],
  [],
  [],
  []
]
const { abs, sin, cos, min, max } = Math
export const eatsAlgae = (kind: number) => kind === 2
export const eatsPlankton = (kind: number) => kind === 6 || kind === 7

// Pick an animal that is free to forage or rest. Food, time of day,
// temperament and new sightings all influence the choice.
export function nextObserver(t: Tank, last: number) {
  const e = t.eco,
    k = t.keeper
  let best: Fish | null = null,
    weight = -Infinity
  const dice = random(k.seed + Math.floor(k.time * 100))
  const seen = new Set(k.fieldNotes.map((q) => q.kind))
  for (const f of t.fish) {
    if (f.meal || f.interest || f.eating > 0 || f.happy > 0 || f.age < 97) continue
    const a = f.kind,
      n = f.profile.genes.nature[0]
    const tide = eatsAlgae(a)
      ? e.algae * 2 + 1 - f.energy
      : eatsPlankton(a)
        ? e.plankton + 1 - f.energy
        : a === 1
          ? e.night * 1.7
          : a === 3
            ? Number(t.water.stone.active)
            : a === 8 || a === 14
              ? e.rain
              : a === 15
                ? 1 - f.energy
                : a === 18
                  ? e.night
                  : 0
    const mood = n === 1 ? e.night : n === 0 ? e.daylight : 0
    const w = dice() * 3.5 + tide + 0.52 * mood - Number(last === a) * 4 - Number(seen.has(a)) * 6
    if (w > weight) {
      best = f
      weight = w
    }
  }
  return best
}

// The fish keeps its actual 3D body and momentum on a visit. The target
// is in reef coordinates so a resize or following camera can reframe it.
export class Habitat {
  readonly kind: number
  readonly act: { action: string; effect: number; motion: 'nap' | 'inspect'; line: string; nature: number }
  readonly side: number
  readonly bed: number
  readonly drifting: boolean
  readonly bubbles: boolean
  private anchor: number
  private start: number
  private slot = 0
  private dx = 0
  private dy = 0
  private z: number
  private last = -1
  private phase = 0
  touched = false
  close = false
  nibbles = 0
  pitch = 0
  reach = 0
  width = 0.1
  center = { x: 0, y: 0, z: 0 }
  goal = { u: 0.5, v: 0.5, width: 0.1 }
  point = { x: 0, y: 0, z: 0 }
  get age() {
    return this.phase
  }
  constructor(t: Tank, f: Fish, manual: boolean) {
    const a = (this.kind = f.kind)
    this.start = t.time
    this.drifting = eatsPlankton(a)
    this.bubbles = a === 3 || a === 8
    const x = 0.5 + f.x / viewHeight(f.z) / t.aspect
    const preferred = sites[a].filter((i) => t.eco.colonies[i])
    // Favor established coral and a short swim, with a small preference
    // for the side the fish was already facing when the visit started.
    const score = (i: number) => {
      const p = beds[i][0]
      return 0.24 * t.eco.colonies[i].growth - abs(p - x) + 0.062 * Math.sign(p - x) * f.heading.x
    }
    this.bed = preferred.length ? preferred.reduce((best, i) => (score(i) > score(best) ? i : best)) : -1
    const vent = this.bubbles && t.water.stone.active
    const edge = vent
      ? t.eco.prefs.nozzle * 0.01
      : this.bed < 0
        ? clamp(x + f.dir * 0.12, 0.23, 0.77)
        : beds[this.bed][0]
    this.side = edge < 0.5 ? 1 : -1
    this.anchor =
      this.drifting || a === 13
        ? edge
        : a === 12
          ? 0.5 - this.side * 0.122
          : a === 15 || a === 18
            ? 0.5 - this.side * 0.187
            : this.bed === 2
              ? 0.094
              : this.bed === 6
                ? 0.895
                : clamp(edge, 0.197, 0.796)
    this.z = manual ? 3.95 : this.drifting ? clamp(f.z + 0.65, -3, 2.8) : a === 13 ? 1.14 : 3.21
    this.act = {
      action: actions[a],
      effect: [5, 16, 15, 14, 15, 14, 15, 14, 5, 14, 15, 14, 15, 14, 15, 15, 5, 14, 16][a],
      motion: a === 1 || a === 18 ? 'nap' : 'inspect',
      line: '',
      nature: -1
    }
    this.slot = clamp(0.5 - f.y / viewHeight(f.z), 0.285, 0.56)
    this.update(t, f, -1)
  }
  private nibble(t: Tank, f: Fish) {
    const e = t.eco
    if (eatsAlgae(this.kind)) {
      const amount = min(0.00034, max(0, e.algae - 0.04))
      e.algae -= amount
      f.energy = clamp(f.energy + amount * 30)
    } else if (this.drifting) {
      const amount = min(0.00022, max(0, e.plankton - 0.08))
      e.plankton -= amount
      f.energy = clamp(f.energy + amount * 32)
    }
  }
  update(t: Tank, f: Fish, elapsed: number) {
    const a = this.kind,
      h = viewHeight(this.z),
      aspect = t.aspect
    const narrow = min(1, aspect / 0.95)
    const ts = t.time - this.start
    const s = (this.phase = max(0, elapsed))
    const rise = smooth(0, 1.25, s)
    const near = a === 12 || a === 15 || a === 18
    const move = a === 13
    const branch = this.bed < 0 ? null : beds[this.bed]
    const growth = branch ? t.eco.colonies[this.bed].growth : 1
    // Put the foot against the same shelf that supports the living coral.
    // The taller crown of an established colony gives a little more lift.
    const ledge = branch ? branch[1] - (0.032 + 0.036 * growth) * narrow : 0.62
    let u = this.anchor,
      v = this.drifting
        ? this.slot
        : near
          ? 0.831
          : move
            ? 0.437
            : this.bubbles
              ? 0.515
              : a === 14 || a === 17
                ? 0.198
                : a === 16
                  ? 0.55
                  : clamp(ledge, 0.426, 0.819)
    if (a === 15) v = 0.774 - 0.028 * (1 - narrow)
    if (a === 18) v = 0.764 - 0.06 * (1 - narrow)
    if (this.drifting) {
      if (t.time !== this.last) {
        const { x, y, z } = this.center
        const flow = t.water.flow(x, y, z)
        this.dx = clamp(this.dx + ((0.1 + flow.x) * DT) / h, -0.15, 0.15)
        this.dy = clamp(this.dy - ((0.03 + flow.y) * DT) / h, -0.11, 0.11)
      }
      u = clamp(u + this.dx / aspect, 0.16, 0.84)
      v = clamp(v + this.dy, 0.21, 0.645)
    }
    this.last = t.time
    this.width =
      (a === 18
        ? 0.237
        : a === 14 || a === 17
          ? 0.145
          : a === 16
            ? 0.139
            : this.drifting
              ? 0.079
              : this.bubbles
                ? 0.066
                : near
                  ? 0.094
                  : move
                    ? 0.058
                    : 0.116) * narrow
    this.reach = smooth(0, 1.25, ts) * smooth(8.35, 7.26, elapsed)
    const w = f.length / h
    const gap =
      a === 18 ? 0.02 * w : 0.48 * w + this.width * (this.bubbles ? 0.49 : this.drifting ? 0.26 : 0.29)
    const pad = min(0.447 * aspect, w * 0.54 + 0.018 * narrow)
    // Select a target that keeps the whole swimmer visible on tall glass.
    const edge = 0.5 * aspect - pad
    const left = this.side > 0
    let px = clamp((u - 0.5) * aspect + this.side * gap, -edge, edge)
    u = clamp(0.5 + (px - this.side * gap) / aspect, 0.09, 0.91)
    let py = v - (this.drifting || this.bubbles || move ? 0 : 0.19 * this.width + w * 0.15)
    if (a === 18) py = v - 0.264 * w - 0.043 * narrow
    if (a === 14 || a === 17) py = v + 0.184 * w + 0.052 * narrow
    let dx = 0,
      dy = 0,
      pitch = 0,
      z = this.z
    const peck = smooth(0.12, 1, sin(s * 3.14 - 1.98))
    const pop = sin(2.35 * s)
    const pulse = sin(s * 0.92)
    switch (a) {
      case 0:
        dx = 0.016 * pop
        dy = -0.033 * abs(pop)
        pitch = 0.16 * sin(4.7 * s)
        break
      case 1:
        dx = -0.031
        dy = 0.009 * cos(s * 1.4)
        pitch = -0.068
        break
      case 2:
      case 4:
      case 5:
      case 11: {
        const inspect = a === 5 ? 1 - peck : peck
        dx = 0.019 - (a === 5 ? 0.063 : 0.049) * inspect
        dy = 0.021 * inspect - 0.011
        pitch = -0.128 - inspect * (a === 11 ? 0.345 : 0.21)
        break
      }
      case 3:
        dx = 0.047 * pulse
        dy = -0.105 * sin(s * 1.84)
        pitch = 0.26 * cos(1.84 * s)
        break
      case 6:
      case 7:
        dx = 0.017 - 0.043 * peck
        dy = 0.029 * pop
        pitch = -0.17 * cos(2.35 * s)
        break
      case 8:
        dy = -0.099 * sin(s * 1.92)
        pitch = 0.29 * cos(s * 1.92)
        break
      case 9:
        dx = 0.091 * smooth(0.22, 0.9, cos(s * 2.32))
        dy = 0.117 + 0.014 * pop
        break
      case 10:
        dy = 0.009 * pop
        dx = 0.005 * pulse
        break
      case 12:
        dx = 0.036 * pulse
        dy = -0.076 * abs(pop)
        pitch = -0.123 + 0.22 * sin(s * 4.7)
        break
      case 13:
        dx = 0.111 * cos(s * 1.44)
        dy = 0.113 * sin(s * 1.44)
        z += 0.36 * sin(1.44 * s)
        pitch = -0.27 * cos(s * 1.44)
        break
      case 14:
        dx = 0.011 - 0.052 * peck
        dy = 0.014 - 0.032 * peck
        pitch = 0.19 + 0.214 * peck
        break
      case 15:
        dx = 0.032 * pulse - 0.014 * peck
        dy = 0.023 * peck
        pitch = -0.16 - 0.15 * peck + 0.037 * sin(s * 18)
        break
      case 16:
        dx = 0.039 * cos(s * 1.73)
        dy = 0.077 * sin(s * 1.73)
        pitch = -0.27 * cos(1.73 * s)
        z += 0.51 * sin(s * 1.73)
        break
      case 17:
        dx = 0.021 - 0.048 * peck
        dy = 0.019 - 0.021 * peck
        pitch = 0.25 + 0.16 * peck
        break
      case 18: {
        const push = smooth(4.5, 7, s)
        dx = -0.114 * push
        dy = 0.008 * pop - 0.11 * push
        pitch = 0.038 * cos(s * 0.83) + 0.18 * push
        break
      }
    }
    px = clamp(px + (left ? 1 : -1) * dx * narrow * rise, -edge, edge)
    py = clamp(py + dy * rise * narrow, 0.168 + 0.34 * w, 0.803 - 0.4 * w)
    this.pitch = pitch * rise
    this.goal = { u, v, width: this.width }
    this.point = fromScreen(0.5 + px / aspect, py, z, aspect)
    this.center = fromScreen(u, v, this.z - 0.11, aspect)
    const eaten = this.drifting || a === 2 ? clamp(Math.floor((elapsed + 0.75) / 2), 0, 3) : 0
    if (eaten > this.nibbles) {
      this.nibble(t, f)
      this.nibbles++
    }
    this.close = elapsed >= 0 && s < 7.5
  }
}
