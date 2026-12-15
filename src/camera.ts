import { form } from './species.ts'
import * as T from 'three'
import type { TourMode } from './ecology.ts'
import { clamp, damp, smooth, EYE_Z, viewHeight } from './math.ts'
import type { Fish, Tank } from './tank.ts'

// A tour always eases back to the whole reef before it changes swimmers.
// The camera can be interrupted without changing the fish's behaviour.
export type Tour = {
  mode: TourMode
  fish: Fish
  start: number
  recent: number[]
  count: number
  round: number
  held: boolean
  exit: number | null
  exitFocus: number
}
export class View {
  tour: Tour | null = null
  camera = new T.PerspectiveCamera((2 * Math.atan(5 / EYE_Z) * 180) / Math.PI, 1, 0.1, 90)
  follow: Fish | null = null
  partner: Fish | null = null
  private trip: Tank['outing'] = null
  family: Tank['reunion'] = null
  zoom = 1
  target = 1
  cx = 0.5
  cy = 0.5
  private tx = 0.5
  private ty = 0.5
  private orbitX = 0
  private orbitY = 0
  private tank: Tank
  constructor(tank: Tank) {
    this.tank = tank
    this.camera.position.z = EYE_Z
    this.update(0)
  }
  beginTour(mode: TourMode = 'School') {
    this.reset()
    this.tour = {
      mode,
      fish: this.tank.fish[0],
      start: this.tank.time,
      recent: [],
      count: 0,
      round: 0,
      held: false,
      exit: null,
      exitFocus: 0
    }
    this.nextSubject()
  }
  private nextSubject() {
    const route = this.tour!,
      t = this.tank
    const chosen =
      route.mode === 'Favorites'
        ? t.fish.filter((f) => f.profile.favorite)
        : route.mode === 'Winners'
          ? t.fish.filter((f) => t.keeper.awards.some((w) => w.fish === f.id))
          : []
    const candidates = chosen.length ? chosen : t.fish
    const unused = candidates.filter((f) => !route.recent.includes(f.id))
    if (!unused.length) {
      const previous = route.fish.id
      route.round++
      route.recent.length = 0
      for (const f of candidates) if (f.id !== previous || candidates.length === 1) unused.push(f)
    }
    // Begin with a recognizable, well-lit fish. Then vary size and species
    // while cycling through every eligible swimmer once per pass.
    const score = (f: Fish) => {
      const small = f.length < 1
      const variety = route.count && f.kind !== route.fish.kind ? 0.8 : 0
      const framing = route.count % 3 === 2 ? Number(small) : Number(!small)
      return (
        1.2 * framing +
        variety +
        0.55 * Number(f.profile.favorite) +
        f.profile.bond * 0.026 +
        Math.cos(f.offset + 0.83 * route.count) * 0.27 +
        0.24 * Math.abs(Math.cos(f.yaw)) -
        0.11 * Math.abs(f.y)
      )
    }
    route.fish = unused.reduce((best, f) => (score(f) > score(best) ? f : best))
    route.recent.push(route.fish.id)
    route.start = t.time
    route.held = false
    route.exit = null
    route.count++
  }
  // Hold the camera only. The fish, weather and egg clocks stay live.
  holdTour() {
    const route = this.tour
    if (!route) return false
    route.held = !route.held
    if (!route.held) route.start = this.tank.time - 12
    route.exit = null
    return route.held
  }
  skipTour() {
    const route = this.tour
    if (!route || route.exit !== null) return
    route.exitFocus = this.tourFocus(route)
    route.held = false
    route.exit = this.tank.time
  }
  get wideShot() {
    return !this.tour || this.tourFocus(this.tour) < 0.04
  }
  private tourFocus(route: Tour) {
    if (route.held) return 1
    const t = this.tank.time
    if (route.exit !== null) return route.exitFocus * smooth(1.55, 0, t - route.exit)
    const elapsed = t - route.start
    return smooth(0.5, 8.5, elapsed) * smooth(27.5, 18.5, elapsed)
  }
  private tourPose() {
    const route = this.tour!
    const t = this.tank.time
    if (this.tank.change && !route.held) {
      if (!route.fish.swimming) this.nextSubject()
      route.start = t
      route.exit = null
      this.target = 1
      this.tx = this.ty = 0.5
      return
    }
    const complete =
      route.exit === null ? t - route.start >= (route.count % 3 === 0 ? 41 : 29) : t - route.exit >= 1.55
    if ((complete && !route.held) || !route.fish.swimming) this.nextSubject()
    const f = route.fish
    const focus = this.tourFocus(route)
    const a = this.tank.aspect,
      h = viewHeight(f.z)
    const zoom = clamp((0.445 * h * Math.min(1, a)) / f.length, 1.28, 2.08)
    this.target = 1 + (zoom - 1) * focus
    this.tx = 0.5 + ((f.x + f.heading.x * f.length * 0.24) * focus) / (h * a)
    this.ty = 0.5 - ((f.y + 0.056 * f.length) * focus) / h
    this.limit()
  }
  reset() {
    this.tour = null
    this.partner = null
    this.trip = null
    this.family = null
    this.follow = null
    this.target = 1
    this.tx = this.ty = 0.5
    this.orbitX = this.orbitY = 0
  }
  magnify(factor: number, u = 0.5, v = 0.5) {
    const z = this.target
    this.tour = null
    this.partner = null
    this.trip = null
    this.family = null
    this.follow = null
    this.target = clamp(z * factor, 1, 2.75)
    this.tx += (u - 0.5) * (1 / z - 1 / this.target)
    this.ty += (v - 0.5) * (1 / z - 1 / this.target)
    this.limit()
  }
  drag(dx: number, dy: number) {
    this.tour = null
    this.partner = null
    this.trip = null
    this.family = null
    this.follow = null
    this.tx -= dx / this.target
    this.ty -= dy / this.target
    this.orbitX = clamp(this.orbitX + dx * 2, -0.19, 0.19)
    this.orbitY = clamp(this.orbitY - dy * 1.8, -0.13, 0.13)
    this.limit()
  }
  private limit() {
    const r = 0.5 / this.target
    this.tx = clamp(this.tx, r, 1 - r)
    this.ty = clamp(this.ty, r, 1 - r)
  }
  track(f: Fish) {
    this.tour = null
    this.follow = f
    this.partner = null
    this.trip = null
    this.family = null
    this.target = clamp(2.6 / Math.sqrt(f.length), 1.72, 2.45)
  }
  trackSpot(f: Fish) {
    this.track(f)
    this.trip = this.tank.outing
    this.spotPose(f)
  }
  private spotPose(f: Fish) {
    const visit = this.trip!,
      h = viewHeight(f.z),
      a = this.tank.aspect
    const q =
      visit.team?.helper.id === 1
        ? {
            u: visit.goal.u,
            width: visit.goal.width,
            v: 0.56 + 0.195 * Math.max(smooth(1.5, -0.07, visit.elapsed), smooth(6.2, 8, visit.elapsed))
          }
        : visit.goal
    const u = 0.5 + f.x / (a * h),
      v = 0.5 - f.y / h
    const side = (f.length / h) * 0.62,
      extra = 0.62 * q.width
    const width = Math.abs(q.u - u) * a + side + extra
    const height = Math.abs(q.v - v) + side + extra
    this.target = clamp(Math.min((0.74 * a) / width, 0.6 / height), 1, 2.55)
    this.tx = 0.5 * (u + q.u)
    this.ty = 0.49 * (v + q.v) + 0.035
    this.limit()
  }
  trackFamily() {
    const family = this.tank.reunion
    if (!family) return
    this.track(family.child)
    this.family = family
    this.familyPose(family.members)
  }
  private familyPose(members: readonly Fish[]) {
    const a = this.tank.aspect
    let left = Infinity,
      right = -Infinity,
      bottom = -Infinity,
      top = Infinity
    for (const f of members) {
      const h = viewHeight(f.z)
      const u = 0.5 + f.x / (h * a),
        v = 0.5 - f.y / h
      const r = f.length / h
      left = Math.min(left, u - (0.603 * r) / a)
      right = Math.max(right, u + (0.603 * r) / a)
      top = Math.min(top, v - (f.profile.hat >= 0 ? 0.836 : 0.683) * r)
      bottom = Math.max(bottom, v + 0.445 * r)
    }
    this.target = clamp(Math.min(0.798 / (right - left), 0.583 / (bottom - top)), 1, 2.52)
    this.tx = 0.5 * (right + left)
    this.ty = 0.5 * (top + bottom) + 0.033 / this.target
    this.limit()
  }
  trackPair(f: Fish, b: Fish) {
    this.track(f)
    this.partner = b
    this.pairPose(f, b)
  }
  private pairPose(f: Fish, b: Fish) {
    const hr = viewHeight(f.z),
      hl = viewHeight(b.z),
      a = this.tank.aspect
    const x = f.x / hr,
      y = f.y / hr,
      u = b.x / hl,
      v = b.y / hl
    const size = 0.63 * (f.length / hr + b.length / hl)
    // Leave room for both arcs even while the pair meets in the middle.
    const w = Math.max(Math.abs(x - u) + size, size * 2 + 0.048)
    const h = Math.max(Math.abs(y - v) + size * 0.8, size * 1.77 + 0.125)
    this.target = clamp(Math.min((0.77 * a) / w, 0.628 / h), 1, 2.16)
    this.tx = 0.5 + ((x + u) * 0.5) / a
    this.ty = 0.484 - (y + v) * 0.5
    this.limit()
  }
  update(dt: number) {
    const cam = this.camera,
      a = this.tank.aspect
    if (this.tour) this.tourPose()
    if (this.partner && (!this.tank.swimDate?.includes(this.partner) || !this.tank.swimDate?.manual))
      this.reset()
    if (this.trip && this.tank.outing !== this.trip) this.reset()
    if (this.family && this.tank.reunion !== this.family) this.reset()
    const f = this.follow
    if (f && this.family) this.familyPose(this.family.members)
    else if (f && this.trip) this.spotPose(f)
    else if (f && this.partner) this.pairPose(f, this.partner)
    else if (f) {
      this.tx = 0.5 + f.x / (viewHeight(f.z) * a)
      this.ty = 0.5 - f.y / viewHeight(f.z)
      this.limit()
    }
    this.zoom = damp(
      this.zoom,
      this.target,
      this.tour || this.partner || this.trip || this.family ? 1.7 : 5.2,
      dt
    )
    const followRate = this.tour ? 1.43 : 6.1
    this.cx = damp(this.cx, this.tx, followRate, dt)
    this.cy = damp(this.cy, this.ty, followRate, dt)
    const r = 0.5 / this.zoom
    this.cx = clamp(this.cx, r, 1 - r)
    this.cy = clamp(this.cy, r, 1 - r)
    this.orbitX = damp(this.orbitX, 0, 2.3, dt)
    this.orbitY = damp(this.orbitY, 0, 2.3, dt)
    cam.position.x = damp(cam.position.x, this.orbitX * Math.min(a, 1), 6, dt)
    cam.position.y = damp(cam.position.y, this.orbitY, 6, dt)
    cam.lookAt(0, 0, 0)
    cam.aspect = a
    cam.zoom = this.zoom
    cam.updateProjectionMatrix()
    // Off-axis projection allows zooming into the full width of an ultrawide
    // screen without stretching the outer fish or exposing the mesh edges.
    cam.projectionMatrix.elements[8] = (this.cx - 0.5) * 2 * this.zoom
    cam.projectionMatrix.elements[9] = (0.5 - this.cy) * 2 * this.zoom
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
  }
  at(x: number, y: number, z = 1.5) {
    const cam = this.camera
    const ray = new T.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5)
      .unproject(cam)
      .sub(cam.position)
    return cam.position.clone().addScaledVector(ray, (z - cam.position.z) / ray.z)
  }
  projected(f: Fish) {
    const p = new T.Vector3(f.x, f.y, f.z).project(this.camera)
    return { x: (p.x + 1) * innerWidth * 0.5, y: (1 - p.y) * innerHeight * 0.5 }
  }
  pick(x: number, y: number) {
    let match: Fish | null = null
    let best = Infinity
    for (const f of this.tank.drawnFish) {
      const p = this.projected(f)
      const headingX = Math.cos(f.yaw)
      const angle = Math.atan2(-Math.sin(f.pitch), headingX)
      const cs = Math.cos(angle),
        sn = Math.sin(angle)
      const dx = x - p.x,
        dy = y - p.y
      const size = (this.zoom * innerHeight * f.length) / viewHeight(f.z)
      const w = Math.max(12, size * 0.5 * (0.41 + 0.59 * Math.abs(headingX)))
      const h = Math.max(9, size * form[f.kind].hit)
      const d = ((dx * cs + dy * sn) / w) ** 2 + ((dy * cs - dx * sn) / h) ** 2
      const score = d - f.z * 0.12
      if (d < 1.07 && score < best) {
        match = this.tank.roster[f.id]
        best = score
      }
    }
    return match
  }
}
