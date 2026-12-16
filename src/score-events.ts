import { activePair } from './courtship.ts'
import type { Weather } from './ecology.ts'
import { songFor, type Lullaby } from './lullaby.ts'
import { allFinds, atHome } from './shallows.ts'
import type { Tank } from './tank.ts'

export type Cue =
  | { kind: 'hatch' | 'adopt'; name: string; song: Lullaby }
  | { kind: 'feed' | 'nest' | 'grow' | 'garden' | 'home' | 'guest' | 'party' | 'thunder' }

export type ScoreScene = {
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
    const pair = activePair(t, home)
    const key = (id: number) => Number(songFor(t.roster[id]).line.match(/[1-8]/)?.[0] ?? 3)
    return {
      sky: e.sky,
      seed: (k.seed ^ Math.imul(home + 1, 31337) ^ Math.imul(e.day, 1789)) >>> 0,
      layers:
        Number(t.roster.length >= 2) +
        Number(b.finds + b.builds > 0) +
        Number(b.homes > 1 || t.roster.length >= 6),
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
