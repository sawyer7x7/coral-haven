import { newLife, starters, patchAt, patchFloor, duration, sites } from './shallows.ts'
import { activePair } from './courtship.ts'
import { findSpace, visibleGroup } from './estates.ts'
import { remember } from './milestones.ts'
import { CoralBloom } from './bloom.ts'
import { nextObserver } from './fishwatch.ts'
import { Eddy } from './eddy.ts'
import { Reunion, trio, familyGuide } from './reunion.ts'
import { Stalk } from './stalk.ts'
import { canopy } from './meadow.ts'
import { AirStone } from './air.ts'
import { FloatToy } from './toywater.ts'
import { nextPartners } from './companions.ts'
import { Cleanup } from './helpers.ts'
import { observe } from './readings.ts'
import type { Reading } from './readings.ts'
import {
  angleDelta,
  clamp,
  damp,
  distanceSq,
  fromScreen,
  mix,
  PI,
  random,
  smooth,
  TAU,
  viewHeight
} from './math.ts'
import type { XYZ } from './math.ts'
import { SchoolChange } from './schoolchange.ts'
import { finishParade } from './parade.ts'
import { validGroup, currentGroup, matchesSchool } from './schools.ts'
import type { Group } from './schools.ts'
import { arrivals, species, form, isTiny } from './species.ts'
import { DT, Water } from './water.ts'
import { Ecology, initialGrowth } from './ecology.ts'
import { buddyOf, Duet, pickDuo } from './buddies.ts'
import { location, Outing, pickSpot } from './comfort.ts'
import { Toss } from './toss.ts'
import { Keeper } from './keeper.ts'
import { cleanName, nextName, earlyFamily, profile, maxSwimmers, growingTime, ageAfter } from './genetics.ts'
import type { Profile } from './genetics.ts'
import { isSave } from './saves.ts'
import type { Save } from './saves.ts'

type Pose = XYZ & { yaw: number; pitch: number; bank: number; phase: number }
export type Fish = Pose & {
  id: number
  profile: Profile
  happy: number
  swimming: boolean
  kind: number
  length: number
  scale: number
  homeY: number
  homeZ: number
  dir: number
  speed: number
  previous: Pose
  drive: number
  wiggle: number
  energy: number
  nextTurn: number
  interest: number
  age: number
  eating: number
  meal: Pellet | null
  heading: XYZ
  goalY: number
  goalZ: number
  offset: number
  behaviour: string
}
export type Pellet = XYZ & {
  age: number
  speed: number
  vx: number
  vz: number
  radius: number
  taken: boolean
}
export type Disturbance = XYZ & { age: number; size: number; musical?: boolean }
const { sin, cos, hypot, abs } = Math

// Use the same scale before the first simulation step, on a resize and
// after a hatch. Very tall windows leave enough room for a turning tang.
function swimLength(kind: number, scale: number, age: number, aspect: number) {
  const size = age < growingTime ? 0.52 + 0.48 * smooth(0, growingTime, age) : 1
  const width = clamp(aspect / 1.38, 0.56, 1) * clamp(aspect / 0.48, 0.54, 1)
  return species[kind].length * scale * size * width
}
export class Tank {
  aquarium = 'Sunny Reef'
  eco = new Ecology()
  water = new Water()
  bloom = new CoralBloom()
  stalks = [0, 1, 2].map((i) => new Stalk(i))
  // IDs index the permanent roster. Only the active subset is drawn and
  // steered, so resting a fish never breaks a reference in its family tree.
  roster: Fish[] = []
  fish: Fish[] = []
  keeper = new Keeper(this)
  change: SchoolChange | null = null
  get drawnFish() {
    return this.change?.drawn ?? this.fish
  }
  toolbarTop = 1
  toolbarMargin = 0
  outing: Outing | null = null
  guide: { fish: Fish; home: number; site: number; arrived: number | null; began: number } | null = null
  // A guided swim is a real trip across the tank. The first visit to
  // each corner leaves a permanent field note, even after moving house.
  investigate(f: Fish, site: number) {
    const k = this.keeper
    if (
      !k.life ||
      !k.localLife ||
      !k.journey ||
      k.editing ||
      k.preview !== null ||
      this.play ||
      !f?.swimming ||
      this.roster[f.id] !== f ||
      !Number.isInteger(site) ||
      site < 0 ||
      site >= 3
    )
      return false
    if (k.place !== 0 && !k.travel(0)) return false
    this.outing = null
    this.swimDate = null
    this.reunion = null
    this.guide = { fish: f, site, home: k.journey.current, arrived: null, began: this.time }
    f.meal = null
    return true
  }
  private examine(f: Fish) {
    const g = this.guide,
      k = this.keeper
    if (!g || g.fish !== f || !k.localLife) return null
    const { site, home } = g
    const p = fromScreen(patchAt(site), patchFloor(site) - 0.131, 2.12, this.aspect)
    const dx = p.x - f.x,
      dy = p.y - f.y,
      dz = p.z - f.z
    const d = hypot(dx, dy, dz)
    if (g.arrived === null && d < 0.72) {
      g.arrived = this.time
      const local = k.localLife
      f.happy = 1.2
      this.disturbances.push({ ...p, age: 0, size: 0.57 })
      const first = local.friend[site] < 0,
        before = k.shells
      if (first) {
        local.friend[site] = f.id
        // Keep threshold crossing in the common habitat clock so the
        // species discovery can only be awarded once.
        const threshold = duration(home, site)
        local.age[site] = Math.max(
          local.age[site],
          Math.min(threshold - 0.25, local.age[site] + threshold * (k.life?.single ? 0.08 : 0.25))
        )
        if (k.life?.single) k.reward(3, 3)
        else k.reward(8, 8)
        k.settle()
      }
      k.lastEvent = {
        title: first
          ? f.profile.name + ' explored ' + sites[site] + ' · +' + (k.shells - before) + ' shells'
          : f.profile.name + ' visited ' + sites[site]
      }
    }
    const rest = g.arrived === null ? 0 : this.time - g.arrived
    if (rest > 3) {
      this.guide = null
      f.goalY = f.homeY
      f.nextTurn = this.time + 2
    }
    return {
      dx,
      dy,
      dz,
      pace: Math.min(2.55, 0.42 + d * 0.57) * (1 + clamp(this.aspect - 1.9, 0, 1.25) * 0.4),
      wait: g.arrived !== null,
      rest
    }
  }
  private nextHabit = 13
  private lastKind = -1
  watchHabit(f: Fish, manual = true) {
    if (
      !f?.swimming ||
      this.roster[f.id] !== f ||
      this.play ||
      this.keeper.editing ||
      this.keeper.preview !== null
    )
      return false
    this.swimDate = null
    this.reunion = null
    f.meal = null
    this.outing = new Outing(this, f, 'habit', manual)
    this.nextHabit = this.time + 42 + sin(this.time) * 6
    this.nextOuting = Math.max(this.nextOuting, this.time + 19)
    this.lastKind = f.kind
    return true
  }
  private nextPartners = 54
  private lastPartner = -1
  watchPartners(f: Fish, id: number, manual = true) {
    const h = this.keeper.helpers.find((r) => r.id === id)
    if (
      !h?.active ||
      !f?.swimming ||
      f !== this.roster[f.id] ||
      this.play ||
      this.feeding ||
      this.change ||
      this.keeper.editing ||
      this.keeper.preview !== null
    )
      return false
    this.outing = new Outing(this, f, h, manual)
    this.swimDate = null
    this.reunion = null
    f.meal = null
    this.nextPartners = this.time + 94 + sin(this.time * 1.32) * 16
    this.lastPartner = h.id
    return true
  }
  private nextOuting = 27
  private lastSpot = -1
  visitSpot(f: Fish, id: number, manual = true) {
    if (
      !f?.swimming ||
      this.roster[f.id] !== f ||
      this.play ||
      this.keeper.editing ||
      this.keeper.preview !== null ||
      !location(this, id)
    )
      return false
    this.swimDate = null
    this.reunion = null
    f.meal = null
    this.outing = new Outing(this, f, id, manual)
    this.nextOuting = this.time + 42 + 7 * sin(this.time)
    this.lastSpot = id
    return true
  }
  private updateSpots() {
    if (this.outing) {
      if (!this.outing.update()) this.outing = null
      return
    }
    if (
      this.swimDate ||
      this.reunion ||
      this.play ||
      this.feeding ||
      this.keeper.editing ||
      this.keeper.preview !== null
    )
      return
    if (this.keeper.helpers.length && this.time >= this.nextPartners && !this.change) {
      this.nextPartners = this.time + 7
      const pair = nextPartners(this, this.lastPartner)
      if (pair && this.watchPartners(pair.fish, pair.helper.id, false)) return
    }
    if (this.time >= this.nextHabit) {
      const subject = nextObserver(this, this.lastKind)
      if (subject && this.watchHabit(subject, false)) return
      this.nextHabit = this.time + 5
    }
    if (this.time < this.nextOuting) return
    this.nextOuting = this.time + 12
    const pick = pickSpot(this, this.lastSpot)
    if (pick) this.visitSpot(pick.fish, pick.spot, false)
  }
  reunion: Reunion | null = null
  private nextReunion = 4
  private greeted = new WeakSet<Fish>()
  watchFamily(f: Fish, manual = true) {
    const group = trio(this, f)
    if (
      !group ||
      this.play ||
      this.keeper.editing ||
      this.keeper.preview !== null ||
      !group.every((g) => g.swimming)
    )
      return false
    if (this.reunion?.child === f && this.reunion.manual && this.reunion.seconds < 1) return true
    this.swimDate = null
    this.outing = null
    for (const g of group) g.meal = null
    this.reunion = new Reunion(this, group, manual)
    this.greeted.add(f)
    this.nextReunion = this.time + 25
    return true
  }
  private updateFamily() {
    const family = this.reunion
    if (family) {
      if (family.finished || this.play || !family.members.every((f) => f.swimming)) this.reunion = null
      else family.update()
      return
    }
    if (
      this.time < this.nextReunion ||
      this.swimDate ||
      this.outing ||
      this.play ||
      this.feeding ||
      this.keeper.editing ||
      this.keeper.preview !== null
    )
      return
    this.nextReunion = this.time + 3
    for (const f of this.fish) {
      if (f.age < 6 || f.age > 98 || this.greeted.has(f)) continue
      if (trio(this, f)?.every((g) => g.swimming && !g.eating && !g.meal) && this.watchFamily(f, false)) break
    }
  }
  swimDate: Duet | null = null
  private nextDuo = 42
  private previousDuo = -1
  watchBuddies(f: Fish, manual = true) {
    const other = buddyOf(this, f)
    if (!other?.swimming || !f.swimming || this.roster[f.id] !== f || this.play) return false
    this.outing = null
    this.reunion = null
    f.meal = other.meal = null
    this.swimDate = new Duet(this, f, other, manual)
    this.previousDuo = Math.min(f.id, other.id)
    this.nextDuo = this.time + 51 + 9 * sin(this.time)
    return true
  }
  private updateBuddies() {
    const d = this.swimDate
    if (d) {
      if (!d.a.swimming || !d.b.swimming || this.play || d.finished) this.swimDate = null
      else d.update()
    } else if (this.time >= this.nextDuo && !this.outing && !this.reunion && !this.play && !this.feeding) {
      this.nextDuo = this.time + 18
      const f = pickDuo(this, this.previousDuo)
      if (f) this.watchBuddies(f, false)
    }
  }
  toy: FloatToy | null = null
  play: Toss | null = null
  playWith(f: Fish) {
    if (this.play || !f?.swimming || this.roster[f.id] !== f) return false
    this.swimDate = null
    this.outing = null
    this.reunion = null
    this.play = new Toss(this, f)
    return true
  }
  pellets: Pellet[] = []
  disturbances: Disturbance[] = []
  cleanup = new Cleanup()
  readings: Reading[] = []
  kittenPat = -100
  chime = { id: -1, at: -100 }
  time = 0
  lastFeed = -10
  lastBite = -10
  eaten = 0
  aspect = 16 / 9
  private accumulator = 0
  private rng = random(998712)
  private nextSelection = 0
  private nextBirth = 720
  private pressure = 0
  private curiosity: (XYZ & { until: number }) | null = null

  // Draw between the last two solved poses. A 60 Hz monitor sees two
  // distinct positions per step without changing decisions or water physics.
  get fraction() {
    return clamp(this.accumulator / DT)
  }
  get frameTime() {
    return Math.max(0, this.time - DT + this.accumulator)
  }

  // Preserves the original, fully stocked edition for the ready-made
  // aquariums and for people who want a second-screen display immediately.
  static classic(aspect = 16 / 9) {
    return new Tank(aspect, 'classic')
  }

  private populate(small: boolean) {
    if (small) {
      this.keeper.startSmall()
      this.nextBirth = 0
      this.addFish(0, 0.338, 0.488, 3.22, 1, 1.23)
      const pip = this.addFish(0, 0.658, 0.385, 2.65, -1, 1.16)
      // A visibly distinct pair with hidden cards from either parent.
      const g = pip.profile.genes
      g.color = [4, 6]
      g.pattern = [3, 1]
      g.tail = [1, 2]
    } else {
      for (const [k, x, y, z, d, s] of arrivals) this.addFish(k, x, y, z, d, s)
      for (const f of this.roster) earlyFamily(f, this.roster)
    }
  }

  constructor(aspect = 16 / 9, start: 'journey' | 'classic' = 'journey') {
    this.aspect = aspect
    this.populate(start === 'journey')
    for (const f of this.roster) remember(this, f, 'welcome')
    observe(this)
  }

  // Called once after the keeper chooses a first fish. A single founder
  // lives here until the player chooses a neighbor.
  establish(kind: number, focus: number, name: string) {
    if (
      !this.keeper.life ||
      !starters.includes(kind) ||
      !Number.isInteger(focus) ||
      focus < 0 ||
      focus > 3 ||
      this.keeper.counts.purchases ||
      this.keeper.life.single
    )
      return false
    const seed = this.keeper.seed
    this.keeper = new Keeper(this)
    const k = this.keeper
    k.seed = seed
    k.startSmall()
    k.life = newLife(1, 1, true)
    k.followLake()
    k.nextVisit = 900
    this.eco.prefs.hide = true
    this.eco.prefs.music = 'Adaptive'
    k.life.places[0].focus = focus
    k.shells = 0
    k.stock = { bites: 0, charm: 0, cocoa: 0 }
    this.roster = []
    this.fish = []
    const f = this.addFish(kind, 0.48, 0.49, 2.35, 1, 1.16)
    if (cleanName(name)) f.profile.name = cleanName(name)
    if (kind === 14) k.counts.pond = 1
    remember(this, f, 'welcome')
    this.readings = []
    observe(this)
    k.version++
    return true
  }

  addFish(
    kind: number,
    u: number,
    v: number,
    z: number,
    dir: number,
    scale: number,
    age = 10000,
    bio?: Profile
  ) {
    const a = species[kind],
      p = fromScreen(u, v, z, this.aspect)
    const seed = this.rng() * TAU
    const yaw = (dir === 1 ? 0 : PI) + 0.16 * sin(seed),
      pitch = 0.09 * cos(seed * 1.17)
    const swimming = this.keeper.welcoming
    const f: Fish = {
      ...p,
      id: this.roster.length,
      profile: bio ?? profile(this.roster.length, kind, this.eco.day),
      happy: 0,
      swimming,
      kind,
      scale,
      age,
      length: swimLength(kind, scale, age, this.aspect),
      dir,
      previous: { ...p, yaw, pitch, bank: 0, phase: seed },
      homeY: p.y,
      homeZ: z,
      goalY: p.y,
      goalZ: z,
      offset: seed,
      yaw,
      pitch,
      bank: 0,
      drive: 0.6,
      phase: seed,
      speed: a.pace * (0.35 + this.rng() * 0.16),
      nextTurn: 7 + this.rng() * 14,
      interest: 0,
      wiggle: 0,
      energy: 0.59 + this.rng() * 0.29,
      eating: 0,
      meal: null,
      heading: { x: cos(yaw), y: 0, z: sin(yaw) },
      behaviour: isTiny(kind) ? 'Schooling' : 'Cruising'
    }
    this.roster.push(f)
    const l = this.keeper.life
    if (l && l.addresses.length === f.id) {
      const j = this.keeper.journey!
      const room = findSpace(l, j.current, f.profile.parents)
      l.addresses.push(room)
      const home = j.homes[room]
      if (home && l.single) home.members = visibleGroup(l, room)
    }
    if (swimming) this.fish.push(f)
    return f
  }

  // Pick open water for a newcomer rather than stacking arrivals in the
  // middle. Score in projection as well as depth so the fish is easy to spot.
  private clearSpot(kind: number, id: number, scale: number, age: number) {
    const small = isTiny(kind)
    const rng = random(id * 678143 + 302)
    const size = swimLength(kind, scale, age, this.aspect)
    let best = [0.5, 0.5, 1.8],
      clear = -1
    // Distribute newcomers across the empty glass. Wider displays can
    // give the school more space without pushing a fish behind the plants.
    const spread = Math.max(1, this.aspect / 1.84)
    const inset = clamp(0.081 + (0.42 * size) / viewHeight(2) / this.aspect, 0.117, 0.228)
    for (let j = 0; j < 74; j++) {
      const u = inset + rng() * (1 - 2 * inset),
        v = this.keeper.natural ? 0.341 + rng() * 0.366 : 0.206 + rng() * 0.471,
        z = small ? -1.5 + rng() * 3.6 : 0.54 + rng() * 2.72
      const rad = size / viewHeight(z)
      let gap = 3 * spread
      for (const f of this.fish) {
        const h = viewHeight(f.z)
        const x = (u - 0.5) * this.aspect - f.x / h
        const y = 0.5 - v - f.y / h
        const w = (rad + f.length / h) * 0.48
        const d = ((x * x) / spread + y * y * 1.88 * spread) / (w * w)
        if (d < gap) gap = d
      }
      const side = abs(0.5 - u)
      const floor = 0.758 - 0.146 * smooth(0.06, 0.32, side) - rad * form[kind].height * 0.45
      const ceiling = (this.keeper.natural ? 0.249 : 0.144) + rad * form[kind].height * 0.4
      const score =
        Math.sqrt(gap) -
        0.34 * side -
        0.25 * abs(0.45 - v) -
        5 * Math.max(0, v - floor) -
        3 * Math.max(0, ceiling - v)
      if (score > clear) {
        best = [u, v, z]
        clear = score
      }
    }
    return best
  }
  arrive(kind: number, bio: Profile, adult: boolean) {
    // A player's chosen name takes priority over upcoming defaults.
    if (this.keeper.life?.single) {
      const used = new Set(this.roster.map((f) => f.profile.name.toLowerCase()))
      let n = this.roster.length
      while (used.has(bio.name.toLowerCase())) bio.name = nextName(++n)
    }
    const small = isTiny(kind)
    const scale = small ? 1.03 : 0.86,
      age = adult ? 10000 : 0
    const [u, v, z] = this.clearSpot(kind, this.roster.length, scale, age)
    const f = this.addFish(kind, u, v, z, u > 0.5 ? -1 : 1, scale, age, bio)
    const l = this.keeper.life
    if (l?.single && l.addresses[f.id] !== this.keeper.journey?.current && f.swimming) this.move(f)
    remember(this, f, 'welcome')
    f.happy = 3.6
    f.nextTurn = this.time + 9 + this.rng() * 12
    return f
  }

  // A resting fish may have left the reef at an occupied spot. Put
  // returning swimmers into open space and preserve their current pose.
  private settle(f: Fish) {
    const [u, v, z] = this.clearSpot(f.kind, f.id, f.scale, f.age)
    const p = fromScreen(u, v, z, this.aspect)
    Object.assign(f, p)
    Object.assign(f.previous, p)
    // Start arrivals near the walls facing back into the water.
    if (Math.abs(u - 0.5) > 0.226) {
      f.dir = u > 0.5 ? -1 : 1
      f.yaw = f.previous.yaw = (f.dir === 1 ? 0 : PI) + 0.16 * sin(f.offset)
      f.heading.x = cos(f.yaw)
      f.heading.z = sin(f.yaw)
    }
    if (this.keeper.natural) f.previous.y = f.y = Math.min(f.y, viewHeight(z) * 0.152)
    f.homeY = f.goalY = f.y
    f.homeZ = f.goalZ = z
    f.length = swimLength(f.kind, f.scale, f.age, this.aspect)
    f.interest = 0
    f.behaviour = isTiny(f.kind) ? 'Schooling' : 'Cruising'
    f.nextTurn = this.time + 3 + f.offset
  }

  // Validate the complete set before the scenery or any swimming flag
  // changes. There is always a way back, including after a reload.
  showSchool(group: Group, parade = false) {
    const k = this.keeper
    if (
      k.editing ||
      k.preview !== null ||
      this.play ||
      !validGroup(group, this.roster.length, k.places) ||
      matchesSchool(this, group)
    )
      return false
    const before = this.fish
    const previous = k.parade.home ?? currentGroup(this, group.place !== null)
    if (group.place !== null && !k.travel(group.place, true)) return false
    const take = new Set(group.members)
    this.fish = this.fish.filter((f) => {
      if (take.has(f.id)) return true
      f.swimming = false
      f.meal = null
      f.eating = 0
      if (this.swimDate?.includes(f)) this.swimDate = null
      if (this.reunion?.includes(f)) this.reunion = null
      if (this.outing?.fish === f) this.outing = null
      return false
    })
    for (const id of group.members) {
      const f = this.roster[id]
      if (!f.swimming) this.move(f)
    }
    this.fish = group.members.map((id) => this.roster[id])
    if (!parade) {
      if (k.parade.home) finishParade(this, false)
      k.schools.previous = previous
    }
    this.change = parade && !this.eco.prefs.reducedFlash ? new SchoolChange(this, before) : null
    k.version++
    return true
  }

  // A move is always reversible. The lagoon keeps every fish, even at the
  // 30-swimmer display limit. A full reef accepts an explicit swap.
  move(f: Fish, other?: Fish) {
    if (!f || f !== this.roster[f.id]) return false
    if (f.swimming) {
      if (this.fish.length === 1) return false
      if (this.play?.fish === f) this.play = null
      if (this.swimDate?.includes(f)) this.swimDate = null
      if (this.reunion?.includes(f)) this.reunion = null
      this.fish.splice(this.fish.indexOf(f), 1)
      if (this.outing?.fish === f) this.outing = null
      f.swimming = false
      f.meal = null
      f.eating = 0
    } else {
      if (this.fish.length === maxSwimmers) {
        if (!other || !other.swimming || other !== this.roster[other.id]) return false
        this.move(other)
      }
      this.settle(f)
      f.swimming = true
      f.meal = null
      f.happy = 1.7
      this.fish.push(f)
    }
    this.change = null
    this.keeper.version++
    return true
  }

  resize(aspect: number) {
    if (aspect > 0 && Number.isFinite(aspect)) {
      for (const f of this.roster) {
        f.x *= aspect / this.aspect
        f.previous.x *= aspect / this.aspect
        f.length = swimLength(f.kind, f.scale, f.age, aspect)
      }
      for (const m of this.bloom.motes) m.x *= aspect / this.aspect
      for (const p of this.pellets) p.x *= aspect / this.aspect
      this.water.eddy.resize(aspect / this.aspect)
      this.water.stone.resize(aspect / this.aspect)
      const ratio = aspect / this.aspect
      this.aspect = aspect
      this.toy?.resize(this, ratio)
      this.water.stone.position(this.eco.prefs, this.aspect, this.toolbarTop)
    }
  }
  swirl(from: XYZ, to: XYZ, musical = false) {
    const count = this.water.eddy.sweep(this.water, from, to)
    if (!count) return 0
    // A soft moving stimulus attracts a curious swimmer. Shy fish back
    // away, while feeding and social visits keep priority.
    this.curiosity = { ...to, until: this.time + 2.35 }
    for (const f of this.fish) {
      const d2 = distanceSq(f, to)
      const nature = f.profile.genes.nature[0]
      const alert = nature === 1 ? 0.23 : nature === 0 ? 0.99 : nature === 3 ? 0.94 : 0.73
      const pull = alert * smooth(nature === 0 ? 29 : 18, 1, d2)
      if (pull > f.interest) f.interest = pull
    }
    if (musical) {
      this.disturbances.push({ ...to, age: 0, size: 0.29, musical: true })
      if (this.disturbances.length > 14) this.disturbances.shift()
    }
    return count
  }
  tap(p: XYZ, musical = false) {
    if (this.outing && distanceSq(this.outing.fish, p) < 18) this.outing = null
    this.water.impulse(p.x, p.z, -0.19)
    this.disturbances.push({ ...p, age: 0, size: 1, musical })
    if (this.disturbances.length > 14) this.disturbances.shift()
    this.curiosity = { ...p, until: this.time + 3.8 }
    for (const f of this.fish) if (distanceSq(f, p) < 18) f.interest = 0.7 + this.rng() * 0.3
  }
  feed(x = 0, z = 1.4, targeted = false) {
    if (this.time - this.lastFeed < 1.7 || this.pellets.length > 50) return false
    const rng = this.rng
    this.swimDate = null
    this.outing = null
    this.reunion = null
    this.guide = null
    this.lastFeed = this.time
    this.nextSelection = 0
    this.eco.meals++
    this.keeper.fed()
    // A handful scatters across several feeding lanes. Repeatable, stratified
    // spacing lets fish fan out even when a lot of them are hungry at once.
    const spread = Math.min(targeted ? 0.6 : 3.96, viewHeight(z) * this.aspect * (targeted ? 0.09 : 0.26))
    const span = 0.45 * viewHeight(z) * this.aspect
    const center = clamp(x, -span + spread, span - spread)
    for (let i = 0; i < 13; i++) {
      const dx = ((((i * 5 + 6) % 13) + rng()) / 13 - 0.5) * 2,
        dz = rng() * 2 - 1
      const lane = z + dz * (targeted ? 0.6 : 1.16)
      const surface = this.keeper.natural ? viewHeight(lane) * (0.231 + rng() * 0.026) : 4.22 + rng() * 0.65
      const p = { x: center + spread * dx, z: lane, y: surface }
      const pellet = {
        ...p,
        vx: dx * (targeted ? 0.79 : 1.29),
        vz: dz * 0.74,
        speed: 0.39 + rng() * 0.28,
        age: -0.039 * i,
        radius: 0.033 + 0.029 * rng(),
        taken: false
      }
      this.pellets.push(pellet)
    }
    this.disturbances.push({
      x: center,
      y: this.keeper.natural ? viewHeight(z) * 0.241 : 4.1,
      z,
      age: 0,
      size: 1.5
    })
    return true
  }
  get feeding() {
    return this.pellets.length > 0
  }
  get energy() {
    return this.fish.reduce((sum, f) => sum + f.energy, 0) / this.fish.length
  }

  private moveFood(dt: number) {
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i]
      p.age += dt
      if (p.taken || p.age > 21 || p.y < -4.18) {
        if (!p.taken) {
          this.eco.waste = clamp(this.eco.waste + 0.026, 0, 1.5)
          this.cleanup.settle(this, p.x, p.z, 0.026)
        }
        this.pellets.splice(i, 1)
        continue
      }
      if (p.age < 0) continue
      if (p.age <= dt) this.water.impulse(p.x, p.z, -0.058)
      const flow = this.water.flow(p.x, p.y, p.z),
        cell = this.water.sample(p.x, p.z)
      p.vx *= 1 - dt * 1.9
      p.vz *= 1 - dt * 1.9
      p.x += dt * (p.vx + flow.x * 1.15)
      p.z += dt * (p.vz + flow.z)
      const settling = 0.69 + 0.31 * Math.exp(-p.age * 0.55)
      p.y += dt * (flow.y - p.speed * settling + this.water.height[cell] * 0.75)
    }
  }

  // Each flake is claimed by one fish at a time. Bids combine travel distance,
  // current heading, hunger, and a small preference for finishing a pursuit.
  private claimFood() {
    const bids: { f: Fish; p: Pellet; score: number }[] = []
    for (const f of this.fish) {
      if (
        f !== this.outing?.fish &&
        !this.swimDate?.includes(f) &&
        !this.reunion?.includes(f) &&
        this.play?.fish !== f &&
        f.eating <= 0 &&
        f.energy < 0.98
      ) {
        for (const p of this.pellets) {
          if (p.taken || p.age < 0) continue
          const d = Math.sqrt(distanceSq(f, p))
          if (d > 9.4) continue
          const dot = (p.x - f.x) * f.heading.x + (p.z - f.z) * f.heading.z
          bids.push({ f, p, score: d * 0.93 + f.energy * 4 - dot * 0.12 + (f.meal === p ? -2.2 : 0) })
        }
      }
      f.meal = null
    }
    bids.sort((a, b) => a.score - b.score)
    const used = new Set<Pellet>()
    for (const { f, p } of bids) {
      if (!f.meal && !used.has(p)) {
        f.meal = p
        used.add(p)
        if (used.size >= 7) break
      }
    }
  }

  private bite(f: Fish, p: Pellet) {
    f.meal = null
    f.eating = 1.55 + this.rng() * 1.75
    p.taken = true
    f.energy = clamp(f.energy + 0.2)
    this.lastBite = this.time
    this.eaten++
    this.keeper.eat(f)
    this.eco.waste = clamp(this.eco.waste + 0.0038, 0, 1.5)
    this.disturbances.push({ ...p, age: 0, size: 0.36 })
    this.water.impulse(p.x, p.z, -0.025)
  }

  private swim(f: Fish, dt: number) {
    const s = species[f.kind],
      t = this.time,
      e = this.eco,
      k = f.offset
    const old = f.previous
    old.x = f.x
    old.y = f.y
    old.z = f.z
    old.yaw = f.yaw
    old.pitch = f.pitch
    old.bank = f.bank
    old.phase = f.phase
    f.length = swimLength(f.kind, f.scale, f.age, this.aspect)
    const visibleHeight = viewHeight(f.z)
    const width = visibleHeight * this.aspect
    const half = width * 0.5
    // In portrait a turn takes up more of the screen. Shorten the look
    // ahead, lean into a vertical pass and leave an extra half body at the wall.
    const tall = smooth(1.05, 0.46, this.aspect)
    const edge = mix(
      Math.max(half * (0.56 + 0.094 * clamp(1.22 - this.aspect)), half - f.length * 0.59 - 0.42),
      Math.max(0.37 * half, half - f.length * 0.497 - 0.215),
      tall
    )
    const daylight = e.daylight
    const sleep = (1 - daylight) * 0.78
    const nature = f.profile.genes.nature[0]
    f.happy = Math.max(0, f.happy - dt)
    f.eating = Math.max(0, f.eating - dt)
    // Natural food sustains an unattended aquarium. Grazers and plankton
    // feeders use different resources, so changing the reef affects appetite.
    const nutrient = f.kind === 2 ? e.algae * 1.8 : e.plankton
    const satiety = clamp(0.425 + nutrient * 0.4 - 0.08 * e.waste, 0.28, 0.82)
    f.energy = damp(f.energy, satiety, 0.0017, dt)
    f.interest = Math.max(0, f.interest - dt * 0.25)
    const shoal = nature === 4 ? Math.min(1, s.shoal + 0.32) : s.shoal
    let sx = 0,
      sy = 0,
      sz = 0,
      cx = 0,
      cy = 0,
      cz = 0,
      ax = 0,
      az = 0,
      n = 0
    const projected = 10 / visibleHeight
    const large = !isTiny(f.kind)
    let pass = 0,
      brake = 0
    const ahead = 0.91 - 0.33 * tall
    const px0 = f.x * projected
    const approach = f.speed * f.heading.x * projected
    const panel = 10 * this.aspect
    let left = 0.5 + px0 / panel,
      right = 0.5 - px0 / panel,
      stream = 0
    for (const other of this.fish) {
      if (other === f) continue
      const dx = f.x - other.x,
        dy = f.y - other.y,
        dz = f.z - other.z
      const d2 = dx * dx + dy * dy + dz * dz
      const space = (f.length + other.length) * 0.52
      if (d2 < space * space * 1.8) {
        const repel = clamp(1.32 - Math.sqrt(d2) / space) / (0.085 + d2)
        sx += dx * repel
        sy += dy * repel
        sz += dz * repel
      }
      // Fish on separate depth planes choose slightly different lanes. This
      // preserves clear silhouettes without preventing natural crossings.
      if (large && !isTiny(other.kind)) {
        const op = 10 / viewHeight(other.z)
        // Anticipate a crossing in the visible plane. Use the nearer point
        // on both swimmers' paths, including a short distance behind them,
        // so a pair finish their turn before easing back into their lanes.
        const dx0 = px0 - other.x * op
        const gapX = dx0 / panel
        if (gapX >= 0) left = Math.min(left, gapX)
        else right = Math.min(right, -gapX)
        const distance = Math.abs(gapX)
        if (distance < 0.23) stream += Math.sign(gapX) * (1 - distance / 0.23)
        const dv = approach - other.speed * other.heading.x * op
        const time = clamp((-dx0 * dv) / (dv * dv + 0.043), -0.46, 2.41 - 0.61 * tall)
        const px = dx0 + dv * time
        const py = f.y * projected - other.y * op
        const width = (f.length * projected + other.length * op) * 0.5
        const height =
          (f.length * projected * form[f.kind].height + other.length * op * form[other.kind].height) * 0.5
        const gap = hypot(px / (width * 1.23), py / (height * 1.37))
        if (gap < 1) {
          const side = Math.sign(py) || Math.sign(f.id - other.id)
          const press = (1 - gap) * (1 - 0.088 * Math.abs(time))
          sy += side * press * (2.71 + 1.09 * tall)
          sx += Math.sign(px) * press * (0.39 + 0.21 * tall)
          pass = Math.max(pass, press)
          if (approach * other.heading.x > 0) brake += Math.sign(-approach * dx0) * press
        }
      } else if (!large) {
        const op = 10 / viewHeight(other.z)
        const px =
          (f.x + f.speed * f.heading.x * ahead) * projected -
          (other.x + other.speed * other.heading.x * ahead) * op
        const radius = (f.length * projected + other.length * op) * (0.56 + 0.069 * tall)
        if (abs(px) < radius) {
          const py = f.y * projected - other.y * op
          const softness = isTiny(other.kind) ? 0.54 : 0.72
          const gap2 = (px * px + (py * py) / (softness * softness)) / (radius * radius)
          if (gap2 < 1) {
            sy += Math.sign(py) * (1 - gap2) * (isTiny(other.kind) ? 0.38 + 0.15 * tall : 0.57 + 0.33 * tall)
            sx += Math.sign(px) * (1 - gap2) * 0.092
          }
        }
      }
      if (f.kind === other.kind && d2 < 17 && !other.meal) {
        n++
        cx -= dx
        cy -= dy
        cz -= dz
        ax += other.heading.x
        az += other.heading.z
      }
    }

    const territory =
      f.id < 2 && f.dir === 1
        ? edge * (f.id === 0 ? 0.37 : 0.14)
        : f.id === 5 && f.dir === -1
          ? edge * 0.29
          : edge
    const turnPoint = half * (0.727 + 0.107 * sin(f.nextTurn + k))
    // The swimmer at the edge of a gathering can double back into an
    // empty stretch of water. Keep the same turn cooldown as normal patrols.
    const back = f.dir > 0 ? left : right,
      front = f.dir > 0 ? right : left
    const detour =
      large &&
      t > f.nextTurn - 4 &&
      this.fish.length >= 6 &&
      front < 0.165 &&
      back > 0.258 + 0.04 * shoal &&
      this.pressure * f.dir > -0.014 &&
      f.x * f.dir < 0 &&
      back >= 0.499 + (f.x * f.dir) / width &&
      !f.meal &&
      !this.play &&
      f.interest < 0.1 &&
      !this.reunion?.includes(f) &&
      !this.swimDate?.includes(f) &&
      this.outing?.fish !== f
    if (detour || f.x * f.dir > territory || (t > f.nextTurn && f.x * f.dir > turnPoint && shoal < 0.5)) {
      f.dir *= -1
      f.nextTurn = t + 9 + this.rng() * 17
      f.goalY = f.homeY + (this.rng() - 0.5) * 1.85
      f.goalZ = f.homeZ + (this.rng() - 0.5) * 2.25
    }
    const flow = this.water.flow(f.x, f.y, f.z)
    const storm = e.rain * 0.6
    const level = f.goalY * (1 - sleep * 0.15) - sleep * 0.87 - storm
    const grazing = f.kind === 2 && sin(0.097 * t + k) < -0.63 && !f.meal
    let gx = f.dir,
      gy = (level - f.y) * 0.34 + 0.17 * sin(0.51 * t + k) + 0.06 * sin(t * 0.86 + k)
    let gz = (f.goalZ - f.z) * 0.25 + 0.24 * cos(t * 0.26 + k)
    let pace =
      s.pace *
      (0.79 + 0.18 * sin(0.54 * t + k) + 0.18 * cos(t * 0.21 + k * 2)) *
      (0.44 + 0.56 * smooth(0, 9, t)) *
      (1 - 0.56 * sleep)
    f.behaviour =
      f.eating > 0
        ? 'Eating'
        : sleep > 0.54
          ? 'Resting'
          : grazing
            ? 'Grazing'
            : shoal > 0.55 && n > 0
              ? 'Schooling'
              : 'Cruising'
    // Offshore and pond species use distinct cruising gaits. These are steering
    // preferences, so hunger, games, tight turns and family visits still
    // take precedence. Current drift and physical separation are shared.
    if (f.kind >= 8 && sleep < 0.49 && !f.meal && f.eating <= 0) {
      switch (f.kind) {
        case 8: {
          const lift = sin(1.65 * t + k)
          gy += 0.53 * lift + 0.32 * f.interest
          pace *= 0.96 + 0.14 * cos(1.65 * t + k)
          if (lift > 0.25) f.behaviour = 'Bobbing'
          break
        }
        case 9: {
          const hide = smooth(0.1, 0.9, sin(0.38 * t + k))
          pace *= 1.18 - 0.87 * hide
          gz += (-1.2 - f.z) * 0.24 * hide
          gy += (-1 - f.y) * 0.38 * hide
          if (hide > 0.55) f.behaviour = 'Under the ledge'
          break
        }
        case 10: {
          const rest = smooth(-0.59, 0.18, sin(0.79 * t + 2 * k))
          pace *= 1.44 - 1.24 * rest
          gy -= rest * flow.y * 0.7
          gz -= rest * flow.z * 0.7
          if (rest > 0.63) f.behaviour = 'Hovering'
          break
        }
        case 11: {
          const dip = smooth(0.1, 0.92, sin(0.35 * t + k)) * smooth(0.12, 0.65, abs(f.x) / half)
          gy += (-1.71 - f.y) * 0.55 * dip
          pace *= 1 - 0.39 * dip
          if (dip > 0.37) f.behaviour = 'Exploring coral'
          break
        }
        case 12: {
          const hop = 0.5 + 0.5 * sin(2.53 * t + k)
          gy += (-2.13 - f.y) * 0.59 + 0.49 * cos(2.53 * t + k)
          pace *= 0.33 + hop * 1.48
          if (f.y < -0.7) f.behaviour = 'Searching the sand'
          break
        }
        case 13: {
          gz += 0.62 * sin(0.44 * t + k)
          gy += 0.29 * sin(0.68 * t + 2 * k)
          pace *= 0.92 + 0.09 * cos(2.71 * t + k)
          f.behaviour = 'Gliding'
          break
        }
        case 14: {
          // Koi climb to investigate the surface. A shower draws
          // them up more often, then they coast down in wide arcs.
          const rise = smooth(0.02, 0.85, sin(0.28 * t + k) + 0.49 * e.rain)
          gy += (2.19 - f.y) * rise * 0.67
          gz += sin(0.32 * t + 2 * k) * 0.56
          pace *= 1.08 - 0.28 * rise
          if (rise > 0.58) f.behaviour = 'Skimming'
          break
        }
        case 15: {
          const sift = smooth(-0.62, 0.19, sin(t * 1.67 + k))
          gy += (-2.29 - f.y) * 1.18 + 0.31 * cos(3.32 * t + k)
          gz += 0.25 * sin(t * 0.9 + k)
          pace *= 1.62 - 1.28 * sift
          if (sift > 0.61) f.behaviour = 'Sifting'
          break
        }
        case 16: {
          gy += 0.39 * sin(0.92 * t + k)
          gz += 0.59 * cos(0.92 * t + k)
          pace *= 1 + 0.18 * sin(2.09 * t + k)
          f.behaviour = 'Waltzing'
          break
        }
        case 17: {
          const pause = smooth(-0.29, 0.52, sin(0.58 * t + k))
          gy += (1.69 - f.y) * 0.76
          pace *= 1.29 - 1.12 * pause
          if (pause > 0.63) f.behaviour = 'Fanning fins'
          break
        }
        case 18: {
          // A little burst of swimming separates longer rests near
          // the bottom. At rest the current still carries the tail.
          const step = smooth(0.22, 0.92, cos(0.77 * t + k))
          gy += (-2.04 - f.y) * 0.93 + step * 0.97
          gz += 0.27 * sin(0.77 * t + k)
          pace *= 0.37 + 1.75 * step
          f.behaviour = step > 0.42 ? 'Paddling' : 'Drifting'
          break
        }
      }
    }
    if (nature === 5 && sleep < 0.2) {
      gy += 0.24 * sin(1.9 * t + k)
      pace *= 1.09
    }
    if (nature === 1) pace *= 0.84
    // When the school is crowded to one side, swimmers headed back
    // toward open water briefly take the lead. No destinations are fixed.
    pace *= 1 - this.pressure * f.dir * (large ? 0.84 : 1) - clamp(brake * 0.39, -0.28, 0.33)
    // A little more speed into open water, a slower stroke when a
    // neighbor is already passing that way. Ease off near a turning wall.
    if (large) {
      const room = clamp((right - left) * 3.45 + stream * 0.32, -1, 1)
      const motion = clamp(approach * 5, -1, 1)
      const clearing = smooth(0, 6, t) * (1 - smooth(0.297, 0.441, abs(px0) / panel))
      pace *= 1 + room * motion * 0.54 * clearing
    }
    if (grazing) gy += (-1.95 - f.y) * 0.42
    if (n) {
      const weight = shoal / n
      gx += (cx * 0.18 + ax * 0.58) * weight
      gy += cy * 0.22 * weight
      gz += (cz * 0.22 + az * 0.44) * weight
    }
    if (isTiny(f.kind)) {
      // A local bloom draws only the nearby members of a school. They
      // fan out around the feeding swimmer, leaving the cloud in view.
      const trip = this.outing
      if (trip?.habitat?.drifting && trip.fish !== f && trip.fish.kind === f.kind && !f.meal) {
        const point = trip.point
        const gap = distanceSq(point, f)
        if (gap < 27) {
          const w = smooth(27, 2, gap) * trip.habitat.reach
          const u = point.x + trip.habitat.side * f.length * (1.07 + 0.65 * cos(k))
          gx = mix(gx, clamp(u - f.x, -1.28, 1.28), 0.85 * w)
          gy += w * (point.y - f.y + 0.7 * sin(6 * k)) * 0.51
          gz += w * (point.z - f.z - 0.55 - 0.28 * sin(k)) * 0.39
          pace *= 1 + w * (gap > 3 ? 0.38 : -0.32)
          if (w > 0.36) f.behaviour = 'Following plankton'
        }
      }
      if (
        !f.meal &&
        f.eating <= 0 &&
        this.bloom.motes.length &&
        nature !== 1 &&
        !trip &&
        !this.swimDate?.includes(f) &&
        !this.reunion?.includes(f) &&
        this.play?.fish !== f &&
        sin(t * 0.65 + k * 4) < 0.4
      ) {
        const food = this.bloom.forage(f)
        if (food) {
          const w = smooth(5.6, 0.45, distanceSq(food, f))
          gx = mix(gx, food.x - f.x + 0.2 * food.vx, w)
          gy = mix(gy, food.y - f.y + 0.52 * food.vy, w)
          gz = mix(gz, food.z - f.z + 0.4 * food.vz, 0.89 * w)
          pace *= 1 + 0.95 * w
          if (w > 0.15) f.behaviour = f.eating ? 'Eating' : 'Moonlit snack'
        }
      }
      // Stragglers catch up gradually without locking the school in formation.
      const lead = this.fish.find((h) => h.kind === f.kind)
      if (lead && lead !== f && !lead.meal) {
        const dx = lead.x - f.x,
          radius = 3.1 + sin(k)
        const pull = smooth(radius, radius + 2.8, abs(dx)) * smooth(4, 12, t)
        pace *= 1 + pull * clamp(dx * f.dir * 0.11, -0.43, 0.72)
        gx += Math.sign(dx) * pull * 1.92
        if (pull > 0.85) f.dir = Math.sign(dx)
      }
    }
    gx += sx * 0.65 + ((tall * f.x) / half) * 0.18
    if (pass > 0) gy *= 1 - 0.78 * pass
    gy += sy * (0.81 + 0.265 * tall)
    gz += sz * 0.76
    if (f.age < growingTime) {
      const guide = familyGuide(this, f)
      if (guide) {
        const { x, y, z, pull } = guide
        gx = mix(gx, x, pull)
        gy = mix(gy, y, pull)
        gz = mix(gz, z, pull)
        pace = mix(pace, guide.pace, pull)
        if (pull > 0.37) f.behaviour = 'Following family'
      }
    }
    // A pair shares a slow circling route through the middle distance.
    // Keep collision avoidance, yaw, fin drive and water drag. A meal, a
    // tap, a guided swim or a toy can all interrupt it without losing a bond.
    if (this.keeper.life?.single && !f.meal && !f.eating) {
      const court = this.keeper.localLife?.court
      const slot = court?.on && court.pair ? court.pair.indexOf(f.id) : -1
      if (e.sky === 'Storm') {
        const shelter = smooth(0.28, 0.86, e.rain)
        gy = mix(gy, (-1.78 + 0.44 * cos(k) - f.y) * 0.43, shelter * 0.77)
        pace *= 1 - 0.31 * shelter
        if (shelter > 0.52) f.behaviour = 'Sheltering'
      } else if (slot >= 0 && court?.pair && activePair(this, this.keeper.journey!.current)) {
        const partner = this.roster[court.pair[1 - slot]]
        if (partner.swimming && !partner.meal) {
          const phase = t * 0.139 + (slot ? PI : 0)
          const pull = smooth(-0.32, 0.46, sin(0.078 * t + court.pair[0])) * (0.57 + 0.36 * court.progress)
          const target = Math.min(edge * 0.54, 2.26) * sin(phase)
          const layer = 0.64 * cos(phase) + 0.24 * sin(0.26 * t)
          gx = mix(gx, (target - f.x) * 0.78 + 0.53 * cos(phase), pull)
          gy = mix(gy, (layer - 0.46 - f.y) * 0.63 + sy * 0.52, pull)
          gz = mix(gz, (1.56 + 0.49 * cos(phase) - f.z) * 0.45 + sz * 0.55, pull)
          pace = mix(pace, 0.32 + 0.31 * clamp(abs(target - f.x) * 0.52), pull)
          if (pull > 0.46) f.behaviour = 'Courting'
        }
      }
    }
    if (f.interest && this.curiosity && t < this.curiosity.until) {
      const a = this.curiosity,
        d = Math.sqrt(distanceSq(f, a))
      if (d > 0.85) {
        const weight = clamp(f.interest * (nature === 0 ? 1.62 : 1)),
          sign = nature === 3 ? -1 : 1
        gx = mix(gx, (sign * (a.x - f.x)) / d, weight)
        gy = mix(gy, (sign * (a.y - f.y)) / d, weight)
        if (f.kind === 8) gy += 0.34 * weight * sin(t * 3.8 + k)
        gz = mix(gz, (sign * (a.z - f.z)) / d, weight)
        pace *= 1.24
        f.behaviour = nature === 3 ? 'Hiding' : 'Exploring'
      }
    }
    // Stay clear of the glass, surface and raised reef on each side.
    const side = abs(f.x) / half
    const floor = -3.22 + smooth(0.45, 0.95, side) * smooth(3.4, -1, f.z) * 2.1
    const roof = this.keeper.natural
      ? visibleHeight * 0.256 - f.length * ([4, 10].includes(f.kind) ? 0.357 : 0.273)
      : 4.18
    gy += clamp(floor + 0.72 - f.y) * 1.34 - clamp(f.y - (this.keeper.natural ? roof - 0.53 : 2.78)) * 1.92
    if (tall) {
      const margin = visibleHeight * 0.313 - f.length * 0.337
      gy -= Math.sign(f.y) * tall * clamp(abs(f.y) - margin) * 2.23
    }
    gz += clamp(-5 - f.z) * 1.6 - clamp(f.z - 3.7) * 1.2
    if (abs(f.x) > edge) gx += -Math.sign(f.x) * 1.75 * clamp((abs(f.x) - edge) * 2)
    // Carry some of the approach speed into a diving turn after a bite.
    const glide = smooth(0, 1.6, f.eating)
    pace += 0.52 * glide
    gy += clamp((level - f.y) * 0.55, -1.35, 0.25) * glide
    const p = f.meal
    if (p && !p.taken) {
      const dx = p.x - f.x,
        dy = p.y - f.y,
        dz = p.z - f.z
      const d = hypot(dx, dy, dz),
        mouth = f.length * 0.44
      const md = hypot(dx - mouth * f.heading.x, dy - mouth * f.heading.y, dz - mouth * f.heading.z)
      if (md < 0.26 + 0.105 * f.length || d < 0.31) this.bite(f, p)
      else {
        gx = dx + sx * 0.14
        gy = dy - Math.min(d * 0.13, 0.72) + sy * 0.105
        gz = dz + sz * 0.12
        pace = Math.min(2.32, 0.63 + d * 0.59) * (0.85 + s.pace * 0.37)
        f.behaviour = 'Foraging'
      }
    } else if (p) f.meal = null
    const star = this.play?.fish === f ? this.play.star : null
    if (star) {
      const dx = star.x - f.x,
        dy = star.y - f.y,
        dz = star.z - f.z
      const d = hypot(dx, dy, dz)
      const avoid = clamp((d - 1.25) * 0.16, 0, 0.13)
      gx = dx + sx * avoid
      gy = dy + sy * avoid
      gz = dz + sz * avoid
      pace = Math.min(3.16, 0.49 + d * 0.78) * (nature === 5 ? 1.09 : 1)
      // Give long crossings a faster cruise on wide second displays.
      pace *= 1 + smooth(2, 10, d) * clamp((this.aspect - 1.8) * 0.3, 0, 0.62)
      f.behaviour = 'Playing'
    }
    const nudge = this.toy?.steer(f, this)
    if (nudge) {
      gx = nudge.x
      gy = nudge.y
      gz = nudge.z
      pace = nudge.pace
      f.behaviour = 'Chasing a toy'
    }
    const aside = this.swimDate?.clearWay(f) ?? this.outing?.clearWay(f) ?? this.reunion?.clearWay(f)
    if (aside) {
      gx += aside.x
      gy += aside.y
      gz += aside.z
      pace += aside.pitch
    }
    const duet = this.swimDate?.includes(f) ? this.swimDate : this.reunion?.includes(f) ? this.reunion : null
    if (duet) {
      const aim = duet.steer(f)
      gx = aim.x
      gy = aim.y
      gz = aim.z
      pace = aim.pace
      f.behaviour =
        duet === this.reunion ? 'Family swim' : duet.met === null ? 'Meeting buddy' : 'Swimming together'
    }
    const visit = this.outing?.fish === f ? this.outing : null
    const trip = visit?.steer()
    if (trip && visit) {
      gx = trip.x
      gy = trip.y
      gz = trip.z
      pace = trip.pace
      f.behaviour = visit.arrived === null ? 'On an outing' : visit.act.action
    }
    const watch = this.examine(f)
    if (watch) {
      gx = watch.wait ? f.dir : watch.dx
      gy = watch.wait ? -0.32 : watch.dy
      gz = watch.wait ? 0.07 : watch.dz
      pace = watch.wait ? 0.21 : watch.pace
      f.behaviour = 'Exploring'
    }
    const yaw = Math.atan2(gz, gx)
    const turn = angleDelta(f.yaw, yaw)
    const rate =
      (watch || duet || trip ? 4.67 : star || nudge ? 5.8 : f.meal ? 3.9 : 2.45) / (0.7 + 0.26 * f.length)
    const delta = clamp(turn * 4, -rate, rate)
    f.yaw = angleDelta(0, f.yaw + delta * dt)
    const maxPitch =
      watch || duet || trip
        ? 1.17
        : star || nudge
          ? 1.13
          : f.meal
            ? 0.98
            : 0.33 + 0.17 * tall + 0.56 * pass + 0.24 * glide + (aside?.pitch ?? 0)
    const pitch = clamp(Math.atan2(gy, hypot(gx, gz)), -maxPitch, maxPitch)
    f.pitch = damp(f.pitch, pitch, watch || star || duet || trip || nudge ? 5.6 : f.meal ? 4.8 : 2.45, dt)
    f.bank = damp(f.bank, delta * 0.095 + 0.029 * sin(t * 1.32 + k), 3.4, dt)
    f.speed = damp(f.speed, pace * (1 - 0.46 * smooth(0.6, PI, abs(turn))), 2.84, dt)
    f.drive = damp(f.drive, 0.28 + 0.78 * f.speed + 0.16 * abs(delta), 3.1, dt)
    f.wiggle = damp(f.wiggle, delta * 0.12, 5, dt)
    // Tail, pectoral and dorsal strokes repeat together every ten cycles.
    f.phase = (f.phase + dt * (3.28 + 3.8 * f.drive + 1.18 / f.length)) % (10 * TAU)
    const h = f.heading
    h.x = cos(f.yaw) * cos(f.pitch)
    h.y = sin(f.pitch)
    h.z = sin(f.yaw) * cos(f.pitch)
    let vx = f.speed * h.x,
      vy = f.speed * h.y,
      vz = f.speed * h.z
    if (watch?.wait) {
      vx = watch.dx * 1.8 + f.dir * 0.13
      vy = watch.dy * 1.6 + sin(watch.rest * 3) * 0.17
      vz = watch.dz * 1.7
    } else if (duet || (visit && trip)) {
      const hold = duet ? duet.station(f) : trip!.hold,
        p = duet ? duet.target(f) : visit!.point
      // Counter some of the drift with fin strokes during the greeting.
      vx = mix(vx, (p.x - f.x) * 1.93 - flow.x * 0.28, hold)
      vy = mix(vy, (p.y - f.y) * 1.93 - flow.y * 0.32, hold)
      vz = mix(vz, (p.z - f.z) * 1.93 - flow.z * 0.36, hold)
    }
    f.x = clamp(f.x + dt * (vx + flow.x * 0.42), -half - 0.37, half + 0.37)
    f.y = clamp(f.y + dt * (vy + flow.y * 0.55), -3.87, roof)
    f.z = clamp(f.z + dt * (vz + flow.z * 0.59), -6.4, 4.78)
    if (f.y > 2.55 && ((t * 30 + f.id * 3) | 0) % 10 === 0)
      this.water.impulse(
        f.x - h.x * f.length * 0.38,
        f.z - h.z * f.length * 0.38,
        0.015 * sin(f.phase) * f.drive
      )
  }

  private tick() {
    const dt = DT,
      eco = this.eco
    this.time += dt
    eco.step(
      dt,
      this.fish.length / 24,
      0.36 + this.fish.filter((f) => f.kind === 2).length * 0.105,
      canopy(this.keeper.meadow)
    )
    this.water.stone.position(eco.prefs, this.aspect, this.toolbarTop)
    this.water.tide = eco.tidalPull
    this.water.step(eco.wind, eco.rain)
    if (eco.bloom > 0.01 || this.bloom.motes.length) this.bloom.step(this)
    if (this.pellets.length) {
      this.moveFood(dt)
      if (this.time > this.nextSelection) {
        this.claimFood()
        this.nextSelection = this.time + 0.3
      }
    }
    if (
      !this.keeper.journey &&
      eco.elapsed >= this.nextBirth &&
      eco.health > 0.84 &&
      eco.plankton > 0.32 &&
      this.roster.length < maxSwimmers
    ) {
      const kind = this.roster.length % 2 ? 6 : 7
      const hatchling = this.addFish(
        kind,
        0.68,
        0.686,
        -3.9,
        -1,
        0.82,
        0,
        profile(this.roster.length, kind, eco.day, 'Drifted in')
      )
      remember(this, hatchling, 'welcome')
      this.keeper.version++
      eco.plankton -= 0.06
      this.nextBirth = eco.elapsed + 720
    }
    if (this.keeper.helpers.length) this.cleanup.step(this)
    this.keeper.tick()
    if (this.change && this.time - this.change.began > 4.2) this.change = null
    for (const root of this.stalks) root.step(this)
    if (
      this.guide &&
      (!this.guide.fish.swimming ||
        this.guide.home !== this.keeper.journey?.current ||
        this.keeper.place !== 0 ||
        this.keeper.editing ||
        this.play ||
        this.reunion ||
        this.swimDate ||
        this.outing ||
        this.time - this.guide.began > 45)
    )
      this.guide = null
    if (!this.guide) {
      this.updateFamily()
      this.updateBuddies()
      this.updateSpots()
    }
    this.toy?.tick(this)
    if (this.play) {
      this.play.update()
      if (this.time >= this.play.until || !this.play.fish.swimming) this.play = null
    }
    let occupied = 0
    for (const f of this.fish) occupied += f.x / viewHeight(f.z)
    this.pressure = damp(
      this.pressure,
      clamp((1.68 * occupied) / (this.aspect * this.fish.length), -0.27, 0.27),
      0.64,
      dt
    )
    for (const f of this.roster) {
      const nextAge = ageAfter(f.age, dt, !!this.keeper.life?.single)
      const grew = f.age < growingTime && nextAge >= growingTime
      f.age = nextAge
      if (grew) this.keeper.grow(f)
      if (f.swimming) this.swim(f, dt)
      else f.happy = Math.max(0, f.happy - dt)
    }
    observe(this)
    for (let i = this.disturbances.length - 1; i >= 0; i--) {
      const a = this.disturbances[i]
      a.age += dt
      if (a.age > 1.5) this.disturbances.splice(i, 1)
    }
  }

  advance(seconds: number) {
    this.accumulator += seconds
    while (this.accumulator + 1e-9 >= DT) {
      this.tick()
      this.accumulator -= DT
    }
  }

  private state(): Save {
    return {
      version: 2,
      aquarium: this.aquarium,
      readings: this.readings,
      ecology: this.eco.snapshot(),
      nextBirth: this.nextBirth,
      residents: this.roster.map(({ kind, energy, age, scale, profile }) => ({
        kind,
        energy,
        age,
        scale,
        profile
      })),
      active: this.fish.map((f) => f.id),
      keeper: this.keeper.save()
    }
  }
  // The autosave can serialize the live state directly. This avoids
  // allocating a copy of each album twice every fifteen seconds.
  serialize(writer?: { encode: (state: Save) => string }) {
    return writer ? writer.encode(this.state()) : JSON.stringify(this.state())
  }
  save(): Save {
    // A pending import, export or undo must never mutate when the
    // next fish swims, levels up, or hatches.
    return structuredClone(this.state())
  }

  restore(input: unknown) {
    if (!isSave(input)) return false
    // A restore can occur on a running screen. Keep its GPU water texture,
    // camera link and animation time, but retire all prior fish references.
    const data = structuredClone(input)
    const seed = this.keeper.seed
    this.kittenPat = -100
    this.chime = { id: -1, at: -100 }
    this.bloom = new CoralBloom()
    this.cleanup = new Cleanup()
    this.stalks = [0, 1, 2].map((i) => new Stalk(i))
    this.change = null
    this.toy = null
    this.keeper = new Keeper(this)
    this.keeper.seed = seed
    this.aquarium = data.version === 2 && data.aquarium ? data.aquarium : 'Sunny Reef'
    this.eco = new Ecology()
    this.eco.restore(data.ecology)
    this.water.tide = this.eco.tidalPull
    this.water.eddy = new Eddy()
    this.water.stone = new AirStone()
    this.water.stone.position(this.eco.prefs, this.aspect, this.toolbarTop)
    this.pellets = []
    this.disturbances = []
    this.curiosity = null
    this.guide = null
    this.play = null
    this.swimDate = null
    this.outing = null
    this.reunion = null
    this.greeted = new WeakSet()
    this.nextReunion = this.time + 4
    this.nextPartners = this.time + 54
    this.lastPartner = -1
    this.nextOuting = this.time + 27
    this.nextHabit = this.time + 13
    this.lastKind = -1
    this.lastSpot = -1
    this.nextDuo = this.time + 42
    this.previousDuo = -1
    this.lastFeed = this.lastBite = -10
    this.eaten = 0
    this.nextSelection = 0
    this.pressure = 0
    this.roster = []
    this.fish = []
    this.rng = random(998712)
    this.populate(data.version === 2 && !!data.keeper.journey)
    if (data.version === 2 && data.keeper.life?.single) {
      this.roster.length = 1
      this.fish.length = 1
    }
    const original = this.roster.length
    this.nextBirth = this.keeper.journey ? 0 : clamp(data.nextBirth, this.eco.elapsed, this.eco.elapsed + 720)
    if (data.version === 1) {
      data.residents.forEach(([kind, energy, age], i) => {
        const f =
          this.roster[i] ??
          this.addFish(kind, 0.67, 0.54, -3.9, -1, 0.82, age, profile(i, kind, this.eco.day, 'Drifted in'))
        f.energy = energy
        f.age = age
      })
      this.keeper.minutes = Math.floor(this.eco.elapsed / 60)
      this.keeper.counts.plants = Math.max(0, this.eco.colonies.length - initialGrowth.length)
    } else {
      data.residents.forEach(({ kind, energy, age, scale, profile: bio }, i) => {
        let f = this.roster[i]
        if (!f) {
          const [u, v, z] = this.clearSpot(kind, i, scale, age)
          f = this.addFish(kind, u, v, z, u > 0.5 ? -1 : 1, scale, age, bio)
        }
        f.kind = kind
        f.profile = bio
        f.energy = energy
        f.scale = scale
        f.age = age
        f.swimming = false
      })
      this.roster.length = data.residents.length
      this.fish = []
      for (const id of data.active) {
        const f = this.roster[id]
        if (id >= original) this.settle(f)
        f.swimming = true
        this.fish.push(f)
      }
      this.keeper.load(data.keeper)
      if (this.keeper.toys.selected >= 0) this.toy = new FloatToy(this, this.keeper.toys.selected)
    }
    this.readings = data.version === 2 && data.readings ? data.readings : []
    if (!this.readings.length) observe(this)
    for (const f of this.roster) {
      if (this.keeper.natural) {
        f.previous.y = f.y = Math.min(f.y, viewHeight(f.z) * 0.152)
        f.goalY = f.homeY = f.y
      }
      if (f.id < original || data.version === 1 || !f.swimming) f.nextTurn += this.time
      f.length = swimLength(f.kind, f.scale, f.age, this.aspect)
    }
    return true
  }
}
