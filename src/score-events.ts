import { activePair } from './courtship.ts'
import { initialGrowth, type Weather } from './ecology.ts'
import { occupancy } from './estates.ts'
import { equipment, vessels } from './journey.ts'
import { clamp } from './math.ts'
import { canopy } from './meadow.ts'
import { songFor, type Lullaby } from './lullaby.ts'
import { allFinds, atHome, ripeness } from './shallows.ts'
import type { Tank } from './tank.ts'

export type Cue =
  | { kind: 'hatch' | 'adopt'; name: string; song: Lullaby }
  | { kind: 'feed' | 'nest' | 'grow' | 'garden' | 'home' | 'guest' | 'party' | 'thunder' }

export type Ensemble = { home: number; fish: number; plants: number; upgrades: number }
export type ScoreScene = {
  ensemble?: Ensemble
  sky?: Weather
  seed?: number
  layers?: number
  duet?: [number, number]
  egg?: boolean
  dusk?: number
  bloom?: number
  cloud?: number
  rain?: number
  night?: number
  cue?: Cue
}

const gearLevels = equipment.reduce((n, item) => n + item.prices.length, 0)

// The tank wall and the visitor can feature a different home from the
// keeper's. In a lake count permanent addresses, never borrowed schools,
// other families or fish in the Reserve. Older displays use their schools.
function schoolSize(t: Tank, home: number) {
  const { life, journey } = t.keeper
  return life?.single ? occupancy(life, home) : (journey?.homes[home]?.members.length ?? t.fish.length)
}

// Read the living tank, with no unlock flags, counters or clocks to save.
// Two local beds grow on different time scales. Shared cuttings, planted
// coral and equipment contribute even when starting a distant new home.
export function ensembleFor(t: Tank, home = atHome(t), size = schoolSize(t, home)): Ensemble | undefined {
  const { journey, life, meadow, garden } = t.keeper
  if (!journey || !vessels[home] || home >= journey.homes.length) return
  const room = life?.places[home]
  const shore = room ? (ripeness(home, room, 0) + ripeness(home, room, 2)) / 2 : 0
  const shoots = meadow.slots.filter((id) => id >= 0).length / meadow.slots.length
  const beds = t.eco.colonies.slice(initialGrowth.length)
  const reef = beds.reduce((n, c) => n + 0.4 + 0.6 * c.growth, 0) / garden.plots.length
  const school = clamp((size - 1) / (vessels[home].capacity - 1))
  const gear = journey.gear.reduce((n, level) => n + level, 0) / gearLevels
  return {
    home,
    fish: (school + Math.sqrt(school)) / 2,
    plants: clamp(0.5 * shore + 0.3 * (0.3 * shoots + 0.7 * canopy(meadow)) + 0.2 * reef),
    upgrades: clamp(0.45 * gear + 0.35 * Number(!!life?.project.includes(home)) + 0.2 * Number(!!room?.exhibit))
  }
}

// The sound system observes the simulation. It must never consume a
// notification, advance a game RNG, or try to play a night of missed events.
function snapshot(t: Tank) {
  const k = t.keeper,
    c = k.counts
  return {
    keeper: k,
    time: k.time,
    lastFeed: t.lastFeed,
    builds: (k.life?.project.length ?? 0) + c.plants,
    finds: k.life ? allFinds(k.life).length : 0,
    homes: k.journey?.homes.length ?? 1,
    flashes: t.eco.lightning,
    parties: c.parties + k.awards.length,
    guest: k.visit?.start,
    egg: k.egg?.start,
    hatched: c.hatches,
    adopted: c.adopted,
    grown: c.grown
  }
}
type Snapshot = ReturnType<typeof snapshot>

function change(t: Tank, a: Snapshot, b: Snapshot): Cue | undefined {
  const born = b.hatched > a.hatched
  if (born || b.adopted > a.adopted) {
    for (let i = t.roster.length - 1; i >= 0; i--) {
      const f = t.roster[i]
      if (f.profile.origin === (born ? 'Hatched' : 'Adopted'))
        return { kind: born ? 'hatch' : 'adopt', name: f.profile.name, song: songFor(f) }
    }
  }
  if (b.egg !== undefined && b.egg !== a.egg) return { kind: 'nest' }
  if (b.homes > a.homes) return { kind: 'home' }
  if (b.parties > a.parties) return { kind: 'party' }
  if (b.grown > a.grown) return { kind: 'grow' }
  if (b.builds > a.builds || b.finds > a.finds) return { kind: 'garden' }
  if (b.lastFeed > a.lastFeed && t.time - b.lastFeed < 1) return { kind: 'feed' }
  if (b.guest !== undefined && b.guest !== a.guest) return { kind: 'guest' }
  if (b.flashes > a.flashes && t.eco.sky === 'Storm') return { kind: 'thunder' }
}

export class ScoreListener {
  private previous?: Snapshot
  private fed = -Infinity
  reset() {
    this.previous = undefined
    this.fed = -Infinity
  }
  read(t: Tank, home = atHome(t)): ScoreScene {
    const k = t.keeper,
      e = t.eco
    const b = snapshot(t),
      a = this.previous
    const live = a && a.keeper === k && b.time >= a.time && b.time - a.time < 4
    let cue = live ? change(t, a, b) : undefined
    if (!live) this.fed = -Infinity
    if (cue?.kind === 'feed') {
      // Several pinches of food should sound like one meal.
      if (b.time - this.fed < 15) cue = undefined
      else this.fed = b.time
    }
    this.previous = b
    const size = schoolSize(t, home)
    const ensemble = ensembleFor(t, home, size)
    const pair = activePair(t, home, size)
    const key = (id: number) => Number(songFor(t.roster[id]).line.match(/[1-8]/)?.[0] ?? 3)
    return {
      sky: e.sky,
      seed: (k.seed ^ Math.imul(home + 1, 31337) ^ Math.imul(e.day, 1789)) >>> 0,
      ensemble,
      layers: ensemble
        ? ensemble.fish + ensemble.plants + ensemble.upgrades
        : Number(size >= 2) + Number(b.finds + b.builds > 0) + Number(size >= 6),
      duet: pair ? [key(pair[0]), key(pair[1])] : undefined,
      egg: !!k.egg && (k.egg.nestStory?.home ?? home) === home,
      dusk: e.sunset,
      bloom: e.bloom,
      cloud: e.cloud,
      rain: e.rain,
      night: e.night,
      cue
    }
  }
}
