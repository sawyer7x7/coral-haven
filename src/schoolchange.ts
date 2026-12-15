import { angleDelta, clamp, mix, PI, smooth, viewHeight } from './math.ts'
import type { Tank, Fish } from './tank.ts'

function copy(f: Fish): Fish {
  return { ...f, previous: { ...f.previous } }
}

type Lane = { source: Fish; pose: Fish; side: number; delay: number }

// While one set of fish leaves the glass, the next swims in at different
// depths. Only the current residents can eat, visit, grow and earn rewards.
// These temporary poses are also used by hats, ribbons and hit testing.
export class SchoolChange {
  private leaving: Lane[] = []
  private joining = new Map<number, Lane>()
  private start: number
  get began() {
    return this.start
  }
  drawn: Fish[] = []
  constructor(t: Tank, before: Fish[]) {
    this.start = t.time
    const newcomers = new Set(before.map((f) => f.id))
    for (const f of before) if (!f.swimming) this.leaving.push(this.lane(copy(f)))
    for (const f of t.fish) if (!newcomers.has(f.id)) this.joining.set(f.id, this.lane(f))
    this.pose(t)
  }
  private lane(f: Fish): Lane {
    const side = f.x < 0 ? -1 : 1
    return { source: f, pose: copy(f), side, delay: 0.45 + 0.42 * Math.sin(18.6 * f.offset + f.id) }
  }
  private move(l: Lane, t: Tank, age: number, out: boolean) {
    const { source: s, pose: p, side, delay } = l
    const leg = out ? clamp((age - 0.55 * delay) / 2.09) : clamp((age - 0.72 - delay) / 2.58)
    const u = out ? leg : 1 - leg
    const course = out ? side : -side
    const steer = smooth(0.036, 0.41, u)
    const target = course < 0 ? PI : 0
    const yaw = s.yaw + angleDelta(s.yaw, target) * steer
    const x0 = s.x
    const lift = Math.sin(PI * u) * (0.18 + 0.29 * Math.cos(s.offset * 8))
    p.z = s.z - 0.78 * Math.sin(PI * u)
    p.y = s.y + lift
    const margin = (viewHeight(p.z) * 0.58 * t.aspect + s.length * 1.4) * side
    const push = u * u * (1.86 - 0.86 * u)
    p.x = mix(x0, margin, push)
    p.yaw = yaw
    p.pitch = mix(s.pitch, 0.084 * Math.cos(age * 2 + s.offset), steer)
    p.bank = s.bank * (1 - steer)
    p.phase = s.phase + (out ? age * 6.3 : 0) + Math.sin(PI * u) * 0.45
    p.wiggle = mix(s.wiggle, 0, steer)
    p.drive = mix(s.drive, 0.92, steer)
    p.happy = out ? 0 : s.happy
    p.behaviour = 'Swimming'
    p.length = s.length
    // The pose has already been interpolated in display time.
    Object.assign(p.previous, {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch,
      bank: p.bank,
      phase: p.phase
    })
    return p
  }
  pose(t: Tank) {
    const dt = t.frameTime - this.start
    if (dt > 4.18 || t.eco.prefs.reducedFlash) return false
    this.drawn.length = 0
    for (const f of t.fish) {
      const lane = this.joining.get(f.id)
      this.drawn.push(lane && dt < 3.3 + lane.delay ? this.move(lane, t, dt, false) : f)
    }
    for (const lane of this.leaving)
      if (dt < 2.09 + 0.55 * lane.delay && !lane.source.swimming) {
        this.drawn.push(this.move(lane, t, dt, true))
      }
    return true
  }
}
