import { affinities, eggSeconds } from './courtship.ts'
import type { NestStory } from './genetics.ts'
import { validLife, starters } from './shallows.ts'
import { validJourney, vessels } from './journey.ts'
import { validBox } from './toybox.ts'
import { validLights } from './constellations.ts'
import { validPassport } from './passport.ts'
import { validParties } from './party.ts'
import { validMemories } from './milestones.ts'
import { calendars } from './seasons.ts'
import { validPhase } from './lunar.ts'
import { validAlbum, validDream, fulfilled, validTrack } from './dreams.ts'
import { validOrnaments } from './ornaments.ts'
import { coats, windows } from './sunroom.ts'
import { validAwards } from './ribbons.ts'
import { validSong } from './lullaby.ts'
import { stoneNames, pumpModes } from './air.ts'
import { validMeadow } from './meadow.ts'
import { validHelpers } from './helpers.ts'
import { validReadings } from './readings.ts'
import type { Reading } from './readings.ts'
import {
  skies,
  initialGrowth,
  tourChoices,
  tourCaptions,
  songs,
  clockFormats,
  clockPositions
} from './ecology.ts'
import type { Ecology } from './ecology.ts'
import type { KeeperSave } from './keeper.ts'
import { validGarden } from './garden.ts'
import { neighbors, spotNames } from './comfort.ts'
import { recipes } from './tea.ts'
import { visitors } from './guests.ts'
import { places } from './scenery.ts'
import { validPatchwork } from './patchwork.ts'
import { validParade } from './parade.ts'
import { validSchools } from './schools.ts'
import { validPassage } from './passage.ts'
import { validRotation } from './rotation.ts'
import { validItems, validRooms } from './layout.ts'
import { goals, stats } from './catalog.ts'
import {
  freshGlows,
  validGenes,
  validLineage,
  cleanName,
  options,
  trinkets,
  maxSwimmers,
  maxResidents
} from './genetics.ts'
import type { Profile } from './genetics.ts'
import { arrivals, species, extraKind, pondKind } from './species.ts'

export const saveKey = 'coral-haven-save-v2'
export const safetyKey = 'coral-haven-safety-v2'
export const undoKey = 'coral-haven-undo-v2'
export const olderKey = 'coral-haven-save-v1'
type Basic = { ecology: ReturnType<Ecology['snapshot']>; nextBirth: number }
export type Legacy = Basic & { version: 1; residents: number[][] }
export type Save = Basic & {
  version: 2
  aquarium?: string
  readings?: Reading[]
  residents: { kind: number; energy: number; age: number; scale: number; profile: Profile }[]
  active: number[]
  keeper: KeeperSave
}
const between = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
const integer = (n: number, max = 1e10) => Number.isInteger(n) && n >= 0 && n <= max
const unique = (a: number[], len: number) =>
  Array.isArray(a) && a.every((n) => integer(n, len - 1)) && new Set(a).size === a.length

// Never replace a local reef with a partial file. Referenced parents must
// already exist, keeping the family graph acyclic even for imported albums.
export function isSave(input: unknown): input is Save | Legacy {
  const s = input as Save | Legacy
  const journey = s?.version === 2 ? s.keeper?.journey : undefined
  const solo = journey && s.version === 2 && s.keeper?.life?.single
  const founders = journey ? (solo ? 1 : 2) : arrivals.length
  if (
    !s ||
    ![1, 2].includes(s.version) ||
    !Array.isArray(s.residents) ||
    s.residents.length < founders ||
    s.residents.length > maxResidents ||
    !s.ecology ||
    !Number.isFinite(s.nextBirth)
  )
    return false
  const e = s.ecology,
    p = e.prefs
  if (
    !p ||
    !['Cycle', 'Fixed', 'Local'].includes(p.clock) ||
    ![...skies, 'Auto'].includes(p.weather) ||
    ![2, 30, 120].includes(p.minutesPerDay) ||
    !['Auto', 'High', 'Eco'].includes(p.quality) ||
    (p.phase !== undefined && !validPhase(p.phase)) ||
    (p.season !== undefined && !calendars.includes(p.season)) ||
    (p.windowView !== undefined && !windows.includes(p.windowView)) ||
    (p.wideRoom !== undefined && typeof p.wideRoom !== 'boolean') ||
    (p.sunroom !== undefined && typeof p.sunroom !== 'boolean') ||
    (p.coat !== undefined && !coats.includes(p.coat)) ||
    (p.pump !== undefined && !pumpModes.includes(p.pump)) ||
    (p.stone !== undefined && !integer(p.stone, stoneNames.length - 1)) ||
    (p.nozzle !== undefined && (!integer(p.nozzle, 92) || p.nozzle < 8)) ||
    (p.desk !== undefined && !clockFormats.includes(p.desk)) ||
    (p.position !== undefined && !clockPositions.includes(p.position)) ||
    (p.brightness !== undefined && !between(p.brightness, 0.15, 1)) ||
    (p.singer !== undefined && !integer(p.singer, s.residents.length - 1)) ||
    (p.captions !== undefined && !tourCaptions.includes(p.captions)) ||
    (p.tourSongs !== undefined && typeof p.tourSongs !== 'boolean') ||
    (p.tour !== undefined && !tourChoices.includes(p.tour)) ||
    (p.music !== undefined && !songs.includes(p.music)) ||
    (p.melody !== undefined && !between(p.melody, 0, 1)) ||
    (p.effects !== undefined && typeof p.effects !== 'boolean') ||
    (p.harp !== undefined && typeof p.harp !== 'boolean') ||
    (p.ambience !== undefined && !between(p.ambience, 0, 1)) ||
    !between(p.volume, 0, 1) ||
    ![p.hide, p.reducedFlash, p.sound].every((b) => typeof b === 'boolean') ||
    (s.version === 2 && typeof p.scanlines !== 'boolean') ||
    !integer(e.day, 1e8) ||
    e.day < 1 ||
    !between(e.elapsed, 0, 1e12) ||
    !skies.includes(e.autoSky) ||
    ![
      e.hour,
      e.temperature,
      e.clarity,
      e.oxygen,
      e.algae,
      e.plankton,
      e.reefHealth,
      e.waste,
      e.meals,
      e.lightStore,
      e.untilWeather
    ].every(Number.isFinite) ||
    !Array.isArray(e.colonies) ||
    e.colonies.length < initialGrowth.length ||
    e.colonies.length > initialGrowth.length + 3 ||
    !e.colonies.every((c) => c && Number.isFinite(c.age) && between(c.growth, 0, 1))
  )
    return false
  if (s.version === 1)
    return (
      s.residents.length <= maxSwimmers &&
      s.residents.every(
        (v, i) =>
          Array.isArray(v) &&
          v.length === 3 &&
          (i < arrivals.length ? arrivals[i][0] === v[0] : v[0] === 6 || v[0] === 7) &&
          between(v[1], 0, 1) &&
          between(v[2], 0, 1e12)
      )
    )
  if (
    s.aquarium !== undefined &&
    (typeof s.aquarium !== 'string' || !s.aquarium || cleanName(s.aquarium) !== s.aquarium)
  )
    return false
  if (s.readings !== undefined && !validReadings(s.readings, e.elapsed)) return false
  const k = s.keeper,
    all = s.residents
  if (
    !k ||
    !integer(k.shells) ||
    !integer(k.xp) ||
    !integer(k.seed, 0xffffffff) ||
    !integer(k.rolls) ||
    !integer(k.minutes) ||
    !Number.isFinite(k.lastMeal) ||
    !Number.isFinite(k.lastWave) ||
    !k.counts ||
    stats.some(
      (key) =>
        !(
          [
            'plays',
            'pearls',
            'crafts',
            'parcels',
            'stamps',
            'moments',
            'offshore',
            'dreamers',
            'pond',
            'parties'
          ].includes(key) && k.counts[key] === undefined
        ) && !integer(k.counts[key])
    ) ||
    !Array.isArray(k.claimed) ||
    !k.claimed.every((id) => goals.some((g) => g.id === id)) ||
    new Set(k.claimed).size !== k.claimed.length ||
    !k.stock ||
    ![k.stock.bites, k.stock.charm, k.stock.cocoa].every((n) => integer(n)) ||
    ((k.place !== undefined || k.places !== undefined) &&
      (!k.places ||
        !unique(k.places, places.length) ||
        !k.places.includes(0) ||
        k.place === undefined ||
        !k.places.includes(k.place))) ||
    (journey !== undefined && !validJourney(journey, all.length, !!k.egg, k.cabinet, p.windowView, !!solo)) ||
    (k.dreams !== undefined && !validAlbum(k.dreams)) ||
    (k.meadow !== undefined && !validMeadow(k.meadow, e.elapsed)) ||
    (k.helpers !== undefined && !validHelpers(k.helpers, e.elapsed, all, e.day)) ||
    (k.schools !== undefined && !validSchools(k.schools, all.length, k.places ?? [0])) ||
    (k.ocean !== undefined && !validPassage(k.ocean, e.elapsed)) ||
    (k.parade !== undefined &&
      !validParade(k.parade, all.length, k.places ?? [0], k.schools?.groups.length ?? 0)) ||
    (k.rotation !== undefined && !validRotation(k.rotation, k.places ?? [0])) ||
    (k.garden !== undefined && !validGarden(k.garden, e.elapsed, e.colonies.length - initialGrowth.length)) ||
    (k.recipes !== undefined && !unique(k.recipes, recipes.length)) ||
    !unique(k.hats, trinkets.length) ||
    !unique(k.glowList, options.glow.length) ||
    k.glowList.includes(0) ||
    !validItems(k.cabinet) ||
    (k.rooms !== undefined && !validRooms(k.rooms, k.places ?? [0], k.place ?? 0, k.cabinet)) ||
    !unique(s.active, all.length) ||
    s.active.length < 1 ||
    s.active.length > maxSwimmers ||
    (k.newborn !== null && !integer(k.newborn, all.length - 1))
  )
    return false
  if (
    k.fieldNotes !== undefined &&
    (!Array.isArray(k.fieldNotes) ||
      k.fieldNotes.length > species.length ||
      !k.fieldNotes.every(
        (n) =>
          n &&
          integer(n.fish, all.length - 1) &&
          n.kind === all[n.fish]?.kind &&
          integer(n.day, e.day) &&
          n.day >= 1 &&
          integer(n.minute, 1439) &&
          integer(n.sky, skies.length - 1) &&
          (n.season === undefined || integer(n.season, 3)) &&
          (k.places ?? [0]).includes(n.place) &&
          typeof n.watched === 'boolean'
      ) ||
      !unique(
        k.fieldNotes.map((n) => n.kind),
        species.length
      ))
  )
    return false
  if (k.patchwork !== undefined && !validPatchwork(k.patchwork, all.length, k.hats, k.cabinet, e.day))
    return false
  const ownedSpot = (id: number) =>
    integer(id, spotNames.length - 1) && (id < neighbors || k.cabinet.some((d) => d.index === id - neighbors))
  if (
    (k.moments !== undefined &&
      (!Array.isArray(k.moments) ||
        !k.moments.every(
          (m) =>
            m &&
            ownedSpot(m.spot) &&
            integer(m.fish, all.length - 1) &&
            integer(m.day) &&
            m.day >= 1 &&
            (m.season === undefined || integer(m.season, 3)) &&
            (k.places ?? [0]).includes(m.place)
        ) ||
        !unique(
          k.moments.map((m) => m.spot),
          spotNames.length
        ))) ||
    (k.counts.moments ?? 0) !== (k.moments?.length ?? 0)
  )
    return false
  if (k.memories !== undefined || k.nextVisit !== undefined || k.visit !== undefined) {
    if (
      !Array.isArray(k.memories) ||
      k.memories.length > visitors.length ||
      k.nextVisit === undefined ||
      !between(k.nextVisit, 0, e.elapsed + 1000) ||
      !k.memories.every(
        (m) =>
          m &&
          integer(m.id, visitors.length - 1) &&
          integer(m.day) &&
          m.day >= 1 &&
          skies.includes(m.sky) &&
          integer(m.place, places.length - 1) &&
          integer(m.count) &&
          m.count > 0 &&
          typeof m.claimed === 'boolean' &&
          (m.sent === undefined
            ? m.posted === undefined
            : integer(m.sent) && m.sent > 0 && typeof m.posted === 'boolean')
      ) ||
      !unique(
        k.memories.map((m) => m.id),
        visitors.length
      )
    )
      return false
    if (
      (k.counts.stamps ?? 0) !== k.memories.filter((m) => m.sent).length ||
      (k.counts.parcels ?? 0) !== k.memories.reduce((n, m) => n + (m.sent ?? 0), 0)
    )
      return false
    if (
      k.visit !== null &&
      (!k.visit || !between(k.visit.start, 0, e.elapsed) || !k.memories.some((m) => m.id === k.visit?.id))
    )
      return false
  }
  const validNest = (story: NestStory | undefined, kind: number) => {
    const pref = affinities[kind]
    return (
      !!story &&
      !!solo &&
      !!pref &&
      integer(story.home, (journey?.homes.length ?? 0) - 1) &&
      typeof story.natural === 'boolean' &&
      ['Clear', 'Cloudy', 'Rain'].includes(story.sky) &&
      (!story.natural || (story.sky === pref.weather && vessels[story.home].capacity >= pref.spaces))
    )
  }
  if (
    !all.every((resident, id) => {
      if (!resident) return false
      const { kind, age, energy, scale, profile: b } = resident
      if (
        !integer(kind, species.length - 1) ||
        (id < founders && (solo ? !starters.includes(kind) : arrivals[id][0] !== kind)) ||
        !between(age, 0, 1e12) ||
        !between(energy, 0, 1) ||
        !between(scale, 0.3, 1.5) ||
        !b ||
        (b.nestStory !== undefined && (b.origin !== 'Hatched' || !validNest(b.nestStory, kind))) ||
        (b.song !== undefined && !validSong(b.song)) ||
        !validGenes(b.genes) ||
        typeof b.name !== 'string' ||
        !b.name ||
        b.name !== cleanName(b.name) ||
        !integer(b.born) ||
        !['Founding fish', 'Drifted in', 'Adopted', 'Hatched', 'Reef family'].includes(b.origin) ||
        (b.spot !== undefined && !ownedSpot(b.spot)) ||
        (b.buddy !== undefined &&
          (!integer(b.buddy, all.length - 1) || b.buddy === id || all[b.buddy]?.profile?.buddy !== id)) ||
        (b.outings !== undefined && !integer(b.outings)) ||
        !integer(b.bond, 20) ||
        typeof b.favorite !== 'boolean' ||
        typeof b.mutation !== 'boolean' ||
        ![b.petAt, b.snackAt, b.restUntil].every(Number.isFinite) ||
        !(b.hat === -1 || k.hats.includes(b.hat))
      )
        return false
      if (
        journey &&
        (id < founders
          ? b.origin !== 'Founding fish' || b.parents !== null
          : b.parents === null
            ? b.origin !== 'Adopted'
            : b.origin !== 'Hatched')
      )
        return false
      if (!validParties(b, id, all, k.places ?? [0], e.day)) return false
      if (
        !validMemories(
          b,
          id,
          all,
          e.day,
          k.places ?? [0],
          k.hats,
          k.awards ?? [],
          recipes.length,
          spotNames.length
        )
      )
        return false
      if (b.plan !== undefined && (!b.parents || b.origin !== 'Hatched' || !validTrack(b.plan, kind)))
        return false
      if (b.dream !== undefined) {
        const d = { kind, picks: b.dream }
        if (!b.parents || b.origin !== 'Hatched' || !validDream(d, 2) || !fulfilled(d, kind, b.genes))
          return false
      }
      if (b.parents === null) return b.generation === 1 && b.sources === undefined
      if (!unique(b.parents, id) || b.parents.length !== 2 || !b.parents.every((n) => all[n].kind === kind))
        return false
      return (
        validLineage(b, all[b.parents[0]].profile.genes, all[b.parents[1]].profile.genes) &&
        b.generation === 1 + Math.max(...b.parents.map((n) => all[n].profile.generation))
      )
    })
  )
    return false
  if (
    journey &&
    (k.counts.adopted !== all.filter((r) => r.profile.origin === 'Adopted').length ||
      k.counts.hatches !== all.filter((r) => r.profile.origin === 'Hatched').length)
  )
    return false
  if (k.life !== undefined && !validLife(k.life, journey?.homes.length ?? 0, all, e.elapsed)) return false
  if (
    k.life?.single &&
    vessels.some((v, id) => k.life!.addresses.filter((home) => home === id).length > v.capacity)
  )
    return false
  if ((k.counts.parties ?? 0) !== all.reduce((sum, r) => sum + (r.profile.parties?.length ?? 0), 0))
    return false
  if ((k.counts.dreamers ?? 0) !== all.filter((f) => f.profile.dream).length) return false
  if (!validAwards(k.awards === undefined ? [] : k.awards, all, e.day)) return false
  if (
    !validOrnaments(k, all.length) ||
    !validPassport(k, all, e.day) ||
    !validLights(k.starGifts, all) ||
    !validBox(k.toys, all.length, k.xp, k.counts.purchases)
  )
    return false
  if ((k.counts.offshore ?? 0) !== new Set(all.filter((r) => extraKind(r.kind)).map((r) => r.kind)).size)
    return false
  if ((k.counts.pond ?? 0) !== new Set(all.filter((r) => pondKind(r.kind)).map((r) => r.kind)).size)
    return false
  const egg = k.egg
  if (
    k.life?.berth !== undefined &&
    (!egg?.nestStory ||
      egg.nestStory.home !== k.life.berth ||
      k.life.addresses.filter((h) => h === k.life!.berth).length >= vessels[k.life.berth].capacity)
  )
    return false
  if (
    egg?.nestStory !== undefined &&
    (!validNest(egg.nestStory, egg.kind) ||
      egg.nestStory.home !== k.life?.berth ||
      (egg.nestStory.natural && egg.charm))
  )
    return false
  return (
    egg === null ||
    (!!egg &&
      all.length < maxResidents &&
      validGenes(egg.genes) &&
      unique(egg.parents, all.length) &&
      egg.parents.length === 2 &&
      (egg.plan === undefined || validTrack(egg.plan, egg.kind)) &&
      egg.parents.every((id) => all[id].kind === egg.kind) &&
      [egg.cozyAt, egg.start, egg.due].every(Number.isFinite) &&
      validLineage(egg, all[egg.parents[0]].profile.genes, all[egg.parents[1]].profile.genes) &&
      (egg.wish === undefined ||
        (egg.charm &&
          egg.mutation &&
          egg.genes.glow[0] === egg.wish &&
          freshGlows(all[egg.parents[0]].profile.genes, all[egg.parents[1]].profile.genes).includes(
            egg.wish
          ))) &&
      (egg.nestStory
        ? [0, 1, 2, 3].some(
            (level) => egg.duration === eggSeconds(level, egg.nestStory!.sky === affinities[egg.kind].weather)
          )
        : egg.duration === undefined || (!!journey && [14, 20, 26, 32].includes(egg.duration))) &&
      egg.start <= e.elapsed &&
      egg.due >= egg.start &&
      egg.due <= egg.start + (egg.duration ?? 33) &&
      typeof egg.mutation === 'boolean' &&
      typeof egg.charm === 'boolean')
  )
}
