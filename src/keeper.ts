import { eachFront } from './fronts.ts'
import {
  activePair,
  advanceCourts,
  affinities,
  checkEvery,
  eggSeconds,
  parentRest,
  pairProblem,
  mayCourt
} from './courtship.ts'
import { exhibitOn } from './exhibits.ts'
import { growLife, newLife, newCourt, prize, learning, animalAt, type Life } from './shallows.ts'
import { launchHome, pioneer, visibleGroup } from './estates.ts'
import { firstHome } from './aquascape.ts'
import {
  newJourney,
  firstShells,
  familyGoal,
  depth,
  swimLimit,
  albumLimit,
  vessels,
  tankGoals,
  tankPrice,
  equipment,
  income,
  warmth,
  cooldown,
  harvestSpeed,
  type Journey
} from './journey.ts'
import { checkIn, favoriteToy, newBox, type ToyBox } from './toybox.ts'
import { constellations, constellation } from './constellations.ts'
import { markAt, type Seal } from './passport.ts'
import { copySketch, hit, pinLimit, sameSketch, validDream, validTrack } from './dreams.ts'
import type { Dream, Tracked } from './dreams.ts'
import type { Target } from './planner.ts'
import { dresser } from './ornaments.ts'
import type { Ornaments } from './ornaments.ts'
import { newMeadow, arrangeCutting, assemble, cultivate, plants } from './meadow.ts'
import type { Meadow } from './meadow.ts'
import { themes, qualifies } from './ribbons.ts'
import type { Award } from './ribbons.ts'
import type { Helper } from './helpers.ts'
import { completeNote, emptyBasket } from './patchwork.ts'
import type { Patchwork, Favor } from './patchwork.ts'
import { newParade, progressParade, finishParade, type Parade } from './parade.ts'
import { newSchools } from './schools.ts'
import type { SchoolAlbum } from './schools.ts'
import { newPassage, passage, choosePassage } from './passage.ts'
import type { Passage, Pattern } from './passage.ts'
import { newRotation, lineup, intervals, following, crossing } from './rotation.ts'
import type { Rotation } from './rotation.ts'
import type { Moment } from './comfort.ts'
import { LayoutDraft, positionItem, reopen, validItems, copyItems } from './layout.ts'
import type { Room, Furnishing } from './layout.ts'
import { parcel } from './parcels.ts'
import { guestIndex, firstVisit, returnVisit, visitLength, visitors } from './guests.ts'
import type { Memory, Visit } from './guests.ts'
import { DT } from './water.ts'
import { initialGrowth, skies } from './ecology.ts'
import {
  newGarden,
  projects,
  shopDecorCount,
  ready,
  pearlLimit,
  waitForCare,
  coralColors,
  grown,
  growPearls
} from './garden.ts'
import type { Garden } from './garden.ts'
import { playReward } from './toss.ts'
import { favoriteDish, recipes } from './tea.ts'
import { clamp, random } from './math.ts'
import type { Tank, Fish } from './tank.ts'
import {
  freshGlows,
  wishPrice,
  hatchGenes,
  recordParents,
  related,
  growingTime,
  youthLeft,
  youthScale,
  maxResidents,
  profile,
  options,
  cleanName
} from './genetics.ts'
import type { Egg } from './genetics.ts'
import { keepParty, type Invitation } from './party.ts'
import { remember } from './milestones.ts'
import { mill, seasonMap } from './seasons.ts'
import { extraKind, pondKind } from './species.ts'
import { decorations, listing, levels, stats, goals, lakesideGoals, quote, variety } from './catalog.ts'
import type { Product, Stat, Stock, Quest } from './catalog.ts'

export const bondMax = 20
export type FieldNote = {
  season?: number
  kind: number
  fish: number
  day: number
  minute: number
  sky: number
  place: number
  watched: boolean
}
export type KeeperSave = {
  life?: Life
  journey?: Journey
  passport?: Seal[]
  dreams?: Dream[]
  fieldNotes?: FieldNote[]
  shells: number
  xp: number
  seed: number
  rolls: number
  counts: Record<Stat, number>
  claimed: string[]
  ornaments?: Ornaments
  awards?: Award[]
  helpers?: Helper[]
  patchwork?: Patchwork
  schools?: SchoolAlbum
  parade?: Parade
  starGifts?: number[]
  toys?: ToyBox
  ocean?: Passage
  rotation?: Rotation
  moments?: Moment[]
  rooms?: Room[]
  cabinet: Furnishing[]
  hats: number[]
  place?: number
  places?: number[]
  stock: Record<Stock, number>
  egg: Egg | null
  newborn: number | null
  meadow?: Meadow
  garden?: Garden
  recipes?: number[]
  memories?: Memory[]
  visit?: Visit | null
  nextVisit?: number
  glowList: number[]
  lastMeal: number
  lastWave: number
  minutes: number
}
function blankStats() {
  return Object.fromEntries(stats.map((k) => [k, 0])) as Record<Stat, number>
}
export function adult(f: Fish) {
  return f.age >= growingTime
}
export const secondsLeft = (end: number, t: number) => Math.max(0, Math.ceil(end - t))

export class Keeper {
  // All timers use reef time. No daily reset or real-world purchase required.
  shells = 200
  life?: Life
  returned = false
  private settledVersion = -1
  private lastGrowth = 0
  private checkAt = checkEvery
  followLake() {
    const l = this.life
    if (!l?.single) return
    for (const room of l.places) room.court ??= newCourt()
    l.guided ??= true
    if (this.lastMeal < 0) this.lastMeal = -300
    if (this.lastWave < 0) this.lastWave = -300
    this.ecosystem.followSky(this.seed)
    this.checkAt = (Math.floor((this.time + 1e-7) / checkEvery) + 1) * checkEvery
  }
  get localLife() {
    return this.life?.places[this.journey?.current ?? 0]
  }
  get current() {
    return this.localLife?.focus ?? 0
  }
  get natural() {
    return !!this.life?.natural && this.backdrop === 0
  }
  get ecosystem() {
    return this.tank.eco
  }
  get aurora() {
    return this.life?.project.includes(5)
  }
  get keeperXp() {
    return (
      (this.life?.single ? 1 : 2) +
      Number(this.current === 3) * (this.life?.single ? 1 : 2) +
      Number(!!this.life?.project.includes(3)) * 2 +
      exhibitOn(this.life, 3) +
      exhibitOn(this.life, 4)
    )
  }
  journey?: Journey
  get tier() {
    return depth(this.journey)
  }
  get capacity() {
    return swimLimit(this.journey)
  }
  get albumSize() {
    return albumLimit(this.journey, !!this.life?.single)
  }
  get occupied() {
    return this.tank.roster.length + Number(!!this.egg)
  }
  get full() {
    return this.occupied >= this.albumSize
  }
  get roomWarning() {
    if (this.albumSize === maxResidents) return 'Album full'
    if (this.egg && this.tank.roster.length < this.albumSize) return 'Last space reserved for your egg'
    return 'Tank full · Upgrade for more space'
  }
  get perMinute() {
    return (
      (this.life?.single ? 2 + (this.journey?.gear[0] ?? 0) : income(this.journey?.gear[0] ?? 0)) +
      Number(this.current === 2) * (this.life?.single ? 1 : 2) +
      Number(!!this.life?.project.includes(0)) * 2 +
      exhibitOn(this.life, 0) +
      exhibitOn(this.life, 4) +
      exhibitOn(this.life, 5) * 2
    )
  }
  // Give the keeper a chance to see each hatchling or choose the next
  // parents. Biological age keeps this short pause intact across reloads.
  get settling() {
    return (
      this.life?.single &&
      this.tank.roster.some((f) => f.profile.origin === 'Hatched' && f.age * youthScale < 120 - 1e-6)
    )
  }
  get hatchTime() {
    return this.life?.single ? eggSeconds(this.journey!.gear[1]) : warmth(this.journey?.gear[1] ?? 0)
  }
  incubation(kind: number) {
    return this.life?.single
      ? eggSeconds(this.journey!.gear[1], affinities[kind].weather === this.ecosystem.sky)
      : this.hatchTime
  }
  get rest() {
    return this.life?.single
      ? parentRest(this.journey!.gear[1]) - Number(this.life.project.includes(1)) * 300
      : cooldown(this.journey?.gear[1] ?? 0)
  }
  get pearlSpeed() {
    return (
      (this.life?.single ? 0.21 : 1) *
      harvestSpeed(this.journey?.gear[2] ?? 0) *
      (1 +
        Number(this.current === 1) * 0.5 +
        Number(!!this.life?.project.includes(2)) * 0.5 +
        exhibitOn(this.life, 2) * 0.25)
    )
  }
  startSmall() {
    this.journey = newJourney()
    this.life = newLife()
    this.life.collect = false
    this.life.natural = false
    this.shells = firstShells
  }
  get canUpgrade() {
    const id = this.tier + 1
    return !!vessels[id] && tankGoals(this, this.tank.roster.length, id).every((r) => r.now >= r.target)
  }
  buyGear(id: number, level: number) {
    const j = this.journey,
      g = equipment[id]
    if (
      !j ||
      !Number.isInteger(id) ||
      !g ||
      level !== j.gear[id] ||
      level >= g.prices.length ||
      g.stages[level] > this.tier ||
      this.shells < g.prices[level]
    )
      return false
    this.shells -= g.prices[level]
    j.gear[id]++
    this.count('purchases', 0, 5)
    return true
  }
  // Both calls check the exact selection again. A stale button cannot
  // buy another upgrade, change a school or spend shells a second time.
  openTank(id: number, buy = false, leader = -1) {
    const t = this.tank,
      j = this.journey
    if (!j || !Number.isInteger(id) || !vessels[id] || this.editing || this.preview !== null || t.play)
      return false
    if (
      buy
        ? id !== j.homes.length || !this.canUpgrade
        : id >= j.homes.length || (j.current === id && this.place === 0)
    )
      return false
    const first = buy ? pioneer(t, leader) : -1
    if (buy && this.life && first < 0) return false
    if (this.parade.home && !finishParade(t, true)) return false
    if (!this.travel(0)) return false
    if (id !== j.current) {
      const to = j.homes[id]
      j.homes[j.current] = {
        members: this.life?.single ? visibleGroup(this.life, j.current) : t.fish.map((f) => f.id),
        items: copyItems(this.cabinet)
      }
      if (to) {
        this.cabinet = reopen(this.cabinet, to.items)
        t.showSchool({ members: this.life?.single ? visibleGroup(this.life, id) : to.members, place: null })
      }
      j.homes[id] = null
      j.current = id
    }
    if (buy) {
      if (this.life) launchHome(t, id, first)
      this.shells -= tankPrice(this, id)
      if (id === 2) this.stock.charm++
      this.count('purchases', 0, 10)
    }
    this.rotation.elapsed = 0
    t.outing = null
    t.reunion = null
    t.swimDate = null
    this.version++
    return true
  }
  xp = 0
  seed = 294825
  rolls = 0
  counts = blankStats()
  stock: Record<Stock, number> = { bites: 3, charm: 1, cocoa: 1 }
  claimed: string[] = []
  ornaments = dresser()
  awards: Award[] = []
  enterShow(show: number, f: Fish) {
    const theme = themes[show]
    if (
      !Number.isInteger(show) ||
      !theme ||
      this.awards.some((w) => w.show === show) ||
      !f ||
      this.tank.roster[f.id] !== f ||
      !qualifies(theme, this.tank.roster, f.profile)
    )
      return false
    this.awards.push({ show, fish: f.id, day: this.tank.eco.day })
    f.profile.ribbon ??= show
    remember(this.tank, f, 'ribbon', show)
    f.happy = 4
    this.reward(theme.pay, theme.xp)
    return true
  }
  wearRibbon(show: number) {
    const award = this.awards.find((w) => w.show === show)
    if (!award) return false
    const { profile } = this.tank.roster[award.fish]
    if (profile.ribbon === show) delete profile.ribbon
    else profile.ribbon = show
    this.version++
    return true
  }
  passport: Seal[] = []
  hats: number[] = []
  cabinet: Furnishing[] = []
  dreams: Dream[] = []
  pin(d: Dream) {
    if (!validDream(d) || this.dreams.length >= pinLimit || this.dreams.some((other) => sameSketch(other, d)))
      return false
    this.dreams.push(copySketch(d))
    this.version++
    return true
  }
  unpin(d: Dream) {
    if (!validDream(d)) return false
    const at = this.dreams.findIndex((other) => sameSketch(other, d))
    if (at < 0) return false
    this.dreams.splice(at, 1)
    this.version++
    return true
  }
  fieldNotes: FieldNote[] = []
  observeHabit(f: Fish, manual: boolean) {
    const e = this.tank.eco
    let note = this.fieldNotes.find((m) => m.kind === f.kind)
    if (!note) {
      note = {
        kind: f.kind,
        fish: f.id,
        day: e.day,
        minute: Math.floor(e.hour * 60) % 1440,
        sky: skies.indexOf(e.sky),
        place: this.place,
        watched: false
      }
      if (this.place === mill) note.season = e.season
      this.fieldNotes.push(note)
      this.version++
    }
    if (manual) remember(this.tank, f, 'habit')
    if (manual && !note.watched) {
      note.watched = true
      this.lastEvent = { title: f.profile.name + ' · Field note · +5 shells', rare: false }
      this.reward(5, 4)
    }
  }
  moments: Moment[] = []
  rememberSpot(f: Fish, spot: number) {
    remember(this.tank, f, 'spot', spot)
    if (this.moments.some((m) => m.spot === spot)) return
    const note: Moment = { spot, fish: f.id, day: this.tank.eco.day, place: this.place }
    if (this.place === mill) note.season = this.tank.eco.season
    this.moments.push(note)
    this.counts.moments = this.moments.length
    this.version++
  }
  rooms: Room[] = []
  editing: LayoutDraft | null = null
  get scenery() {
    if (this.editing) return this.editing.items
    if (this.preview !== null) return this.rooms.find((r) => r.place === this.preview)?.items ?? this.cabinet
    return this.cabinet
  }
  decorate() {
    if (!this.cabinet.length || this.editing || this.preview !== null) return false
    this.editing = new LayoutDraft(this.cabinet)
    return true
  }
  finishDecorating(save: boolean) {
    const draft = this.editing
    if (!draft) return false
    this.editing = null
    if (save) {
      if (
        !validItems(draft.items) ||
        draft.items.length !== this.cabinet.length ||
        !draft.items.every((d) => this.cabinet.some((c) => c.index === d.index))
      )
        return false
      this.cabinet = copyItems(draft.items)
      this.version++
    }
    return true
  }
  place = 0
  places: number[] = [0]
  preview: number | null = null
  previewSeason?: number
  get backdrop() {
    return this.preview ?? this.place
  }
  get season() {
    return this.preview === mill ? (this.previewSeason ?? this.tank.eco.season) : this.tank.eco.season
  }
  get painting() {
    return this.journey && this.backdrop === 0
      ? firstHome + this.journey.current
      : seasonMap(this.backdrop, this.season)
  }
  get lastPainting() {
    return this.journey && this.fromPlace === 0
      ? firstHome + this.journey.current
      : seasonMap(this.fromPlace, this.tank.eco.season)
  }
  schools = newSchools()
  parade = newParade()
  paradeHeld = false
  wideShot = true
  helpers: Helper[] = []
  patchwork = emptyBasket()
  favor(f: Fish, kind: Favor, target = 0) {
    return completeNote(this.tank, f, kind, target)
  }
  get welcoming() {
    return this.schools.join && this.space > 0
  }
  ocean = newPassage()
  wildlife(mode: Pattern) {
    if (!choosePassage(this.ocean, mode, this.time)) return false
    this.version++
    return true
  }
  rotation = newRotation()
  displaying = false
  crossed = -100
  fromPlace = 0
  get route() {
    return lineup(this.places, this.rotation)
  }
  rotateEvery(seconds: number) {
    if (!intervals.some((n) => n === seconds) || (seconds !== 0 && this.route.length < 2)) return false
    this.rotation.interval = seconds
    this.rotation.elapsed = 0
    this.version++
    return true
  }
  includeScene(id: number) {
    if (!this.places.includes(id)) return false
    const r = this.rotation
    if (r.omit.includes(id)) r.omit = r.omit.filter((n) => n !== id)
    else r.omit.push(id)
    r.elapsed = 0
    if (this.route.length < 2) r.interval = 0
    this.version++
    return true
  }
  nextScene() {
    const next = following(this.places, this.rotation, this.place)
    if (next === null || this.preview !== null || this.editing) return false
    return this.travel(next, true)
  }
  private rotate() {
    const r = this.rotation,
      t = this.tank
    if (this.parade.home && this.parade.mode === 'Schools') return
    if (
      !this.displaying ||
      !r.interval ||
      this.preview !== null ||
      this.editing ||
      t.outing?.manual ||
      t.swimDate?.manual ||
      t.reunion?.manual ||
      t.play
    )
      return
    r.elapsed = Math.min(r.interval, r.elapsed + DT)
    if (r.elapsed + 1e-7 >= r.interval && !t.feeding) this.nextScene()
  }
  travel(id: number, transition = false) {
    if (!this.places.includes(id) || this.editing) return false
    if (this.place === id) return true
    const target = this.rooms.find((r) => r.place === id)
    this.rooms = this.rooms.filter((r) => r.place !== id)
    this.rooms.push({ place: this.place, items: copyItems(this.cabinet) })
    this.cabinet = reopen(this.cabinet, target?.items)
    this.fromPlace = this.place
    this.crossed = transition ? this.time : this.time - crossing - 1
    this.place = id
    this.rotation.elapsed = 0
    this.tank.outing = null
    this.version++
    return true
  }
  toys = newBox()
  starGifts: number[] = []
  glowList: number[] = []
  garden = newGarden()
  meadow = newMeadow()
  transplant(slot: number, id: number) {
    if (!arrangeCutting(this.meadow, slot, id)) return false
    this.readCutting(id)
    this.version++
    return true
  }
  private readCutting(id: number) {
    this.meadow.news = this.meadow.news.filter((n) => n !== id)
  }
  prepareCross(id: number) {
    if (!assemble(this.meadow, id)) return false
    for (const parent of plants[id].parents) this.readCutting(parent)
    this.version++
    return true
  }
  growCuttings(care = false, dt = DT) {
    const current = this.meadow.news.length
    if (!cultivate(this.meadow, this.tank.eco, dt, care)) return false
    const n = this.meadow.news.length - current
    if (n) {
      const shells = (this.life?.single ? 4 : 15) * n
      this.reward(shells, (this.life?.single ? 4 : 10) * n)
      const title = n > 1 ? n + ' new sea plants' : plants[this.meadow.news[current]].name + ' discovered'
      this.lastEvent = { title: title + ' · +' + shells + ' shells', rare: true }
    } else this.version++
    return true
  }
  recipes: number[] = []
  memories: Memory[] = []
  visit: Visit | null = null
  nextVisit = firstVisit
  egg: Egg | null = null
  newborn: number | null = null
  minutes = 0
  lastMeal = -300
  lastWave = -300
  version = 0
  lastEvent: { title: string; fish?: number; rare?: boolean } | null = null
  private tank: Tank
  constructor(tank: Tank) {
    this.tank = tank
  }
  get time() {
    return this.tank.eco.elapsed
  }
  get level() {
    return levels.filter(([xp]) => this.xp >= xp).length
  }
  get title() {
    return levels[this.level - 1][1]
  }
  get progress() {
    const l = this.level
    if (l === levels.length) return 1
    return (this.xp - levels[l - 1][0]) / (levels[l][0] - levels[l - 1][0])
  }
  get next() {
    return levels[this.level]?.[0] ?? this.xp
  }
  get gifts() {
    return this.memories.filter((m) => !m.claimed)
  }
  get milestones() {
    return this.life?.single ? lakesideGoals : goals
  }
  get ready() {
    return this.milestones.filter((g) => this.canClaim(g))
  }
  goalCount(g: Quest) {
    // A founding koi is recorded in the species list. Adoption rewards
    // start with the first pond fish the keeper brings home from the shop.
    if (
      g.id === 'lilypads' &&
      this.life?.single &&
      this.tank.roster[0]?.kind === 14 &&
      !this.tank.roster.some((f) => f.profile.origin === 'Adopted' && pondKind(f.kind))
    )
      return 0
    return Math.min(g.target, this.counts[g.key])
  }
  canClaim(g: Quest) {
    return !this.claimed.includes(g.id) && this.goalCount(g) >= g.target
  }
  claim(id: string) {
    const g = this.milestones.find((g) => g.id === id)
    if (!g || !this.canClaim(g)) return false
    this.claimed.push(g.id)
    this.reward(g.pay, g.xp)
    return true
  }
  reward(shells: number, xp: number) {
    const l = this.level
    this.xp += xp
    const bonus = (this.life?.single ? 5 : 25) * (this.level - l)
    this.shells += shells + bonus
    this.version++
    if (bonus)
      this.lastEvent = {
        title: 'Level ' + this.level + ' · ' + this.title + ' · +' + bonus + ' shells',
        rare: true
      }
  }
  private count(key: Stat, shells = 0, xp = 0) {
    this.counts[key]++
    this.reward(shells, xp)
  }
  fed() {
    // Reward a meal, never an incentive to dump more food on top of it.
    if (this.time - this.lastMeal < (this.life?.single ? 180 : 45) || this.tank.eco.waste > 0.45) return 0
    this.lastMeal = this.time
    const care = this.life?.single ? 3 : 5
    this.count('feeds', care, care)
    return care
  }
  greet() {
    if (this.time - this.lastWave < (this.life?.single ? 240 : 30)) return false
    this.lastWave = this.time
    this.count('greetings', 3, 3)
    return true
  }
  planted() {
    const i = this.tank.eco.colonies.length - initialGrowth.length - 1
    if (i >= 0 && i < this.garden.plots.length) this.garden.plots[i].charge = this.life?.single ? 0.2 : 0.68
    this.count('plants', this.life?.single ? 3 : 8, this.life?.single ? 3 : 8)
  }
  plant() {
    if (!this.tank.eco.plant()) return false
    this.planted()
    return true
  }
  tend(i: number) {
    const e = this.tank.eco,
      p = this.garden.plots[i],
      c = grown(e, i)
    if (!Number.isInteger(i) || !p || !c || p.charge >= pearlLimit || this.time - p.tended < waitForCare)
      return false
    p.tended = this.time
    p.charge = Math.min(pearlLimit, p.charge + (this.life?.single ? 0.085 : 0.36))
    c.growth = clamp(c.growth + (1 - c.growth) * 0.16)
    this.version++
    return true
  }
  recolor(i: number, shade: number) {
    const p = this.garden.plots[i]
    if (
      !p ||
      !Number.isInteger(i) ||
      !Number.isInteger(shade) ||
      !coralColors[shade] ||
      !grown(this.tank.eco, i)
    )
      return false
    p.shade = shade
    this.version++
    return true
  }
  get harvest() {
    return this.garden.plots.reduce((n, p) => n + ready(p), 0)
  }
  gather(which = -1) {
    let count = 0
    this.garden.plots.forEach((p, i) => {
      if ((which !== -1 && which !== i) || !grown(this.tank.eco, i)) return
      const amount = ready(p)
      p.charge -= amount
      count += amount
    })
    if (count > 0) {
      this.garden.pearls += count
      this.counts.pearls += count
      this.reward(0, (this.life?.single ? 1 : 3) * count)
    }
    return count
  }
  craft(i: number) {
    const plan = projects[i],
      index = shopDecorCount + i
    if (
      !Number.isInteger(i) ||
      !plan ||
      this.cabinet.some((d) => d.index === index) ||
      this.garden.pearls < plan.pearls
    )
      return false
    this.garden.pearls -= plan.pearls
    this.cabinet.push({ index, u: plan.u, v: plan.v, shown: true })
    this.counts.decor++
    this.count('crafts', 0, 8)
    return true
  }
  followed() {
    this.count('follows', 0, this.counts.follows === 0 ? 5 : 0)
  }
  grow(f: Fish) {
    if (f.profile.origin === 'Hatched') {
      remember(this.tank, f, 'grown')
      this.count('grown', 6, 6)
      this.lastEvent = { title: f.profile.name + ' grew up!', fish: f.id }
    }
  }
  private befriend(f: Fish, amount: number) {
    const p = f.profile
    const old = p.bond
    p.bond = clamp(old + amount, 0, bondMax)
    if (old < bondMax && p.bond === bondMax) {
      remember(this.tank, f, 'friend')
      this.count('besties', 10, 10)
      this.lastEvent = { title: p.name + ' is your best friend!', fish: f.id, rare: true }
    }
  }
  celebrate(f: Fish, draft: Invitation) {
    if (!keepParty(this.tank, f, draft)) return false
    for (const guest of [f.id, ...draft.photo.guests]) {
      const g = this.tank.roster[guest]
      this.befriend(g, g === f ? 3 : 1)
      g.happy = 4
    }
    this.count('parties', 0, 3)
    return true
  }
  eat(f: Fish) {
    if (this.time - f.profile.snackAt >= 40) {
      remember(this.tank, f, 'meal')
      f.profile.snackAt = this.time
      this.befriend(f, 1)
    }
  }
  bop(f: Fish, id: number) {
    const favorite = favoriteToy(f.profile.genes) === id
    f.happy = Math.max(f.happy, favorite ? 3.4 : 1.5)
    if (!checkIn(this.toys, f, id)) return
    this.befriend(f, favorite ? 3 : 1)
    this.reward(0, favorite ? 4 : 2)
  }
  played(f: Fish) {
    remember(this.tank, f, 'game')
    this.befriend(f, 4)
    if (this.life?.single) this.count('plays', 1, 1)
    else this.count('plays', playReward, 6)
    this.favor(f, 'play')
  }
  pat(f: Fish) {
    if (this.time - f.profile.petAt < 15) return false
    remember(this.tank, f, 'pat')
    f.profile.petAt = this.time
    if (this.life?.single) this.count('pats')
    else this.count('pats', 2, 3)
    this.befriend(f, 2)
    f.happy = 2.1
    this.favor(f, 'pat')
    return true
  }
  treat(f: Fish, kind: 'bites' | 'cocoa') {
    if (!this.stock[kind]) return false
    if (kind === 'cocoa') {
      if (adult(f)) return false
      f.age = growingTime
      this.grow(f)
    } else {
      if (f.profile.bond === bondMax) return false
      this.befriend(f, 4)
      f.energy = clamp(f.energy + 0.12)
      this.count('treats', 0, 2)
    }
    f.happy = 2.5
    this.stock[kind]--
    this.version++
    return true
  }
  serve(f: Fish, id: number) {
    if (!Number.isInteger(id) || !recipes[id] || this.tank.roster[f?.id] !== f || !this.stock.bites)
      return false
    const discovery = !this.recipes.includes(id)
    if (!discovery && f.profile.bond === bondMax) return false
    this.stock.bites--
    if (discovery) this.recipes.push(id)
    remember(this.tank, f, 'snack', id)
    this.befriend(f, id === favoriteDish(f.profile.genes) ? 8 : 4)
    this.count('treats', discovery ? 5 : 0, discovery ? 7 : 2)
    this.favor(f, 'taste', id)
    f.energy = clamp(f.energy + 0.12)
    f.happy = 2.5
    return true
  }
  wear(f: Fish, hat: number) {
    if (hat !== -1 && !this.hats.includes(hat)) return false
    if (hat >= 0 && !this.counts.hats) this.count('hats', 0, 5)
    f.profile.hat = hat
    if (hat >= 0) remember(this.tank, f, 'hat')
    if (hat >= 0) this.favor(f, 'hat', hat)
    this.version++
    return true
  }
  rename(f: Fish, name: string) {
    const result = cleanName(name)
    if (!result) return false
    f.profile.name = result
    this.version++
    return true
  }
  has(p: Product) {
    if (p.category === 'Scenes') return this.places.includes(p.art)
    if (p.category === 'Hats') return this.hats.includes(p.art)
    if (p.category === 'Decor') return this.cabinet.some((d) => d.index === p.art)
    return false
  }
  early(p: Product) {
    // Each pond species can arrive through a little activity, even if
    // its keeper has not reached the corresponding title yet.
    if (p.fish) {
      switch (p.fish.kind) {
        case 14:
          return {
            label: 'plant a coral',
            n: this.counts.plants,
            target: 1,
            button: 'Coral garden',
            page: 'garden'
          }
        case 15:
          return {
            label: 'adopt a helper',
            n: this.helpers.length,
            target: 1,
            button: 'Helpers',
            page: 'helpers'
          }
        case 16:
          return {
            label: 'bake two different recipes',
            n: this.recipes.length,
            target: 2,
            button: 'Reef café',
            page: 'cafe'
          }
        case 17:
          return {
            label: 'hatch two babies',
            n: this.counts.hatches,
            target: 2,
            button: 'Nursery',
            page: 'nursery'
          }
        case 18:
          return {
            label: 'watch three different habits up close',
            n: this.fieldNotes.filter((n) => n.watched).length,
            target: 3,
            button: 'Field notes',
            page: 'field'
          }
      }
    }
    if (p.category === 'Scenes') {
      switch (p.art) {
        case 6:
          return { label: 'adopt two helpers', n: this.helpers.length, target: 2 }
        case 7:
          return { label: 'craft three decorations', n: this.counts.crafts, target: 3 }
        case 8:
          return { label: 'win three ribbons', n: this.awards.length, target: 3 }
        case mill:
          return {
            label: 'adopt two different pond friends',
            n: this.counts.pond,
            target: 2,
            button: 'Pond friends',
            page: 'pond'
          }
      }
    }
    if (p.category !== 'Hats') return null
    switch (p.art) {
      case 6:
        return { label: 'serve all six recipes', n: this.recipes.length, target: recipes.length }
      case 7:
        return { label: 'play three rounds of star toss', n: this.counts.plays, target: 3 }
      case 8:
        return { label: 'meet all six guests', n: this.memories.length, target: visitors.length }
      case 9:
        return { label: 'raise five generations', n: this.counts.generations, target: 5 }
      case 10:
        return { label: 'make ten best friends', n: this.counts.besties, target: 10 }
      case 11:
        return { label: 'discover all six glows', n: this.glowList.length, target: 6 }
      default:
        return null
    }
  }
  locked(p: Product) {
    if (this.life?.single && p.fish && p.fish.kind === this.tank.roster[0]?.kind) return false
    if (p.level <= this.level || (p.category === 'Scenes' && markAt(this, p.art))) return false
    const alt = this.early(p)
    return !alt || alt.n < alt.target
  }
  unavailable(p: Product, order?: Target) {
    const price = quote(p, this.tank.roster.length, order)
    if (!Number.isFinite(price)) return 'Choose a valid hidden card'
    if (this.has(p)) return 'Already yours'
    if (this.locked(p)) {
      const alt = this.early(p)
      return (
        'Unlocks at level ' +
        p.level +
        (alt ? ' or ' + alt.label + ' · ' + Math.min(alt.target, alt.n) + '/' + alt.target : '')
      )
    }
    if (p.fish && this.full) return this.roomWarning
    if (this.shells < price) return 'Need ' + (price - this.shells) + ' more shells'
    return ''
  }
  purchase(id: string, order?: Target) {
    const p = listing(id)
    if (!p || this.unavailable(p, order)) return null
    this.shells -= quote(p, this.tank.roster.length, order)
    let adopted: Fish | undefined
    if (p.fish) {
      const t = this.tank,
        spec = p.fish
      const bio = profile(
        t.roster.length,
        spec.kind,
        t.eco.day,
        'Adopted',
        variety(spec, t.roster.length, order)
      )
      adopted = t.arrive(spec.kind, bio, true)
      this.counts.adopted++
      if (extraKind(spec.kind))
        this.counts.offshore = new Set(t.roster.map((r) => r.kind).filter(extraKind)).size
      if (pondKind(spec.kind)) this.counts.pond = new Set(t.roster.map((r) => r.kind).filter(pondKind)).size
    } else if (p.stock) this.stock[p.stock] += p.quantity!
    else if (p.category === 'Hats') this.hats.push(p.art)
    else if (p.category === 'Scenes') {
      this.places.push(p.art)
      this.travel(p.art)
    } else {
      const loc = decorations[p.art]
      this.cabinet.push({ index: p.art, shown: true, u: loc.u, v: loc.v })
      this.counts.decor++
    }
    this.count('purchases', 0, 5)
    return { item: p, adopted }
  }
  position(index: number, u: number, v: number) {
    const o = this.cabinet.find((x) => x.index === index)
    if (!o || !Number.isFinite(u) || !Number.isFinite(v)) return false
    positionItem(o, u, v, this.tank.aspect)
    this.version++
    return true
  }
  eligible(f: Fish) {
    const span = (n: number) => (this.life?.single && n >= 60 ? Math.ceil(n / 60) + ' min' : Math.ceil(n) + 's')
    if (!adult(f)) return 'Growing for ' + span(youthLeft(f.age, !!this.life?.single))
    if (f.profile.restUntil > this.time) return 'Resting for ' + span(f.profile.restUntil - this.time)
    return ''
  }
  restriction(a: Fish, b: Fish) {
    if (a === b) return 'Choose two different fish'
    if (a.kind !== b.kind) return 'Choose the same species'
    if (related(a, b, this.tank.roster)) return 'Same family'
    return this.eligible(a) || this.eligible(b) || (this.life?.single ? pairProblem(this.tank, a, b) : '')
  }
  partner(a: Fish) {
    return this.tank.roster.find((b) => b.kind === a.kind && !this.restriction(a, b))
  }
  start(a: Fish, b: Fish, charm = false, wish = 0, plan?: Tracked, natural = false) {
    if (
      this.egg ||
      !a ||
      !b ||
      this.tank.roster[a.id] !== a ||
      this.tank.roster[b.id] !== b ||
      this.full ||
      this.restriction(a, b) ||
      (charm && !this.stock.charm)
    )
      return false
    if (
      wish !== 0 &&
      (!charm || this.garden.pearls < wishPrice || !freshGlows(a.profile.genes, b.profile.genes).includes(wish))
    )
      return false
    if (plan !== undefined && !validTrack(plan, a.kind)) return false
    if (natural) {
      const home = this.life?.addresses[a.id]
      if (
        home === undefined ||
        charm ||
        plan ||
        wish ||
        this.settling ||
        this.ecosystem.sky !== affinities[a.kind].weather ||
        vessels[home]?.capacity < affinities[a.kind].spaces ||
        this.life!.places[home].court?.progress !== 1
      )
        return false
      const pair = activePair(this.tank, home)
      if (!pair?.includes(a.id) || !pair.includes(b.id)) return false
    }
    // Seed once per reef. Saving and loading never changes the baby in an egg.
    const rng = random(this.seed + 43939 * this.rolls++)
    const baby = hatchGenes(a.profile.genes, b.profile.genes, rng, charm, wish)
    const duration = this.incubation(a.kind)
    const sky = this.ecosystem.sky
    const home = this.life?.addresses[a.id]
    const lake = this.life?.single && home !== undefined && sky !== 'Storm'
    if (lake && this.life) {
      this.life.berth = home
      const court = this.life.places[home].court
      if (court) {
        court.pair = null
        court.progress = 0
      }
    }
    this.egg = {
      ...(lake ? { nestStory: { sky, home, natural } } : {}),
      parents: [a.id, b.id],
      kind: a.kind,
      start: this.time,
      due: this.time + duration,
      ...(this.journey ? { duration } : {}),
      cozyAt: -100,
      charm,
      ...baby
    }
    if (plan) this.egg.plan = structuredClone(plan)
    if (wish) {
      this.garden.pearls -= wishPrice
      this.egg.wish = wish
    }
    if (charm) this.stock.charm--
    a.profile.restUntil = b.profile.restUntil = this.time + this.rest
    a.happy = b.happy = 3
    this.newborn = null
    this.version++
    return true
  }
  cuddle() {
    if (this.life?.single || !this.egg || this.time - this.egg.cozyAt < 1.8) return false
    this.egg.cozyAt = this.time
    this.egg.due = Math.max(this.time, this.egg.due - 5)
    this.version++
    if (this.egg.due <= this.time) this.hatch()
    return true
  }
  private hatch() {
    const t = this.tank,
      e = this.egg!
    const p = profile(t.roster.length, e.kind, t.eco.day, 'Hatched', e.genes)
    if (e.nestStory) p.nestStory = { ...e.nestStory }
    if (e.sources) p.sources = e.sources.slice()
    recordParents(p, t.roster[e.parents[0]], t.roster[e.parents[1]], e.mutation)
    if (e.plan) p.plan = e.plan
    const matched = hit(this.dreams, e.kind, p.genes)
    if (matched) {
      p.dream = matched.picks.slice()
      this.counts.dreamers++
    }
    this.egg = null
    const baby = t.arrive(e.kind, p, false)
    if (this.life) delete this.life.berth
    for (const parent of e.parents) remember(t, t.roster[parent], 'child', baby.id)
    this.newborn = baby.id
    if (e.mutation) this.counts.mutations++
    const glow = e.genes.glow[0]
    if (glow && !this.glowList.includes(glow)) this.glowList.push(glow)
    this.counts.found = this.glowList.length
    this.counts.generations = Math.max(this.counts.generations, p.generation)
    if (this.life?.single) this.count('hatches', 6, 10)
    else this.count('hatches', 12, 20)
    const star = constellation(p.genes.glow)
    this.lastEvent = {
      title:
        p.name +
        ' hatched!' +
        (matched ? ' · Dream fish!' : '') +
        (star >= 0
          ? ' · ' + constellations[star][0]
          : e.mutation
            ? ' · ' + options.glow[glow] + ' mutation'
            : ''),
      fish: baby.id,
      rare: true
    }
  }
  gift(id: number) {
    const stamp = this.memories.find((m) => m.id === id)
    if (!stamp || stamp.claimed) return false
    stamp.claimed = true
    const type = visitors[id][3]
    this.stock[type] += type === 'bites' ? 3 : 1
    if (this.life?.single) this.reward(5, 4)
    else this.reward(20, 15)
    return true
  }
  get stamps() {
    return this.memories.filter((m) => m.sent)
  }
  pack(id: number) {
    const m = this.memories.find((r) => r.id === id)
    if (!m || m.posted || this.stock.bites < 1) return false
    const order = parcel(m)
    if (this.garden.pearls < order.pearls) return false
    const discovery = !this.recipes.includes(order.dish)
    if (discovery) this.recipes.push(order.dish)
    this.stock.bites--
    this.garden.pearls -= order.pearls
    this.stock[order.stock] += order.goods
    m.sent = (m.sent ?? 0) + 1
    m.posted = true
    if (m.sent === 1) this.counts.stamps++
    this.count('parcels', discovery ? 5 : 0, discovery ? 17 : 10)
    return { order, discovery }
  }
  invite(id: number) {
    const m = this.memories.find((m) => m.id === id)
    if (this.visit || !m) return false
    if (m.posted) m.posted = false
    // A returning guest swims straight in. Invitations cannot multiply
    // first-visit gifts, or prevent the next natural guest from arriving.
    this.visit = { id, start: this.time - 6 }
    this.version++
    return true
  }
  private guests() {
    if (this.visit) {
      if (this.time - this.visit.start >= visitLength) {
        this.visit = null
        this.version++
      } else return
    }
    if (this.time + 1e-8 < this.nextVisit) return
    const { sky, day, night } = this.tank.eco
    const id = guestIndex(this.memories, sky, this.place, night)
    const entry = this.memories.find((m) => m.id === id)
    if (entry) {
      entry.count++
      if (entry.posted) entry.posted = false
    } else {
      this.memories.push({ id, count: 1, day, place: this.place, sky, claimed: false })
      if (!this.life?.collect)
        this.lastEvent = { title: visitors[id][0] + ' is visiting! · Gift in your journal' }
    }
    this.visit = { id, start: this.time }
    this.nextVisit = this.time + (this.life?.single ? 960 : returnVisit)
    this.version++
  }
  // A player-selected pair gets priority over natural nesting.
  get familyLimit() {
    if (this.life?.single) return familyGoal(this.tier + 1)
    return vessels[this.tier + 1]?.residents ?? vessels.at(-1)!.capacity
  }
  get broodSpacing() {
    if (this.life?.single) return this.rest + 360
    return 360 - 40 * (this.journey?.gear[1] ?? 0) - Number(!!this.life?.project.includes(1)) * 90
  }
  tendNest(a: number, b: number) {
    const l = this.life,
      t = this.tank
    if (
      !l ||
      l.nest ||
      this.egg ||
      t.roster.length >= this.familyLimit ||
      !this.start(t.roster[a], t.roster[b])
    )
      return false
    l.nest = { a, b, next: this.time + this.broodSpacing }
    this.version++
    return true
  }
  stopNest() {
    if (!this.life?.nest) return false
    this.life.nest = null
    this.version++
    return true
  }
  nextBrood() {
    // While the nursery is occupied, other homes still bond on the same
    // clock. Returning partway through an egg must not move their checks.
    if (this.life?.single)
      return this.egg || mayCourt(this.tank) ? Math.max(0, this.checkAt - this.time) : Infinity
    const s = this.life?.nest
    if (!s || this.egg || this.full || this.occupied >= this.familyLimit) return Infinity
    const a = this.tank.roster[s.a],
      b = this.tank.roster[s.b]
    return Math.max(
      0,
      s.next - this.time,
      a.profile.restUntil - this.time,
      b.profile.restUntil - this.time,
      growingTime - a.age,
      growingTime - b.age
    )
  }
  private familyTick() {
    const s = this.life?.nest
    if (this.life?.single) {
      if (this.time + 1e-7 < this.checkAt) return
      this.checkAt = (Math.floor((this.time + 1e-7) / checkEvery) + 1) * checkEvery
      if (
        s &&
        s.next <= this.time + 1e-7 &&
        !this.settling &&
        this.occupied < this.familyLimit &&
        this.start(this.tank.roster[s.a], this.tank.roster[s.b])
      )
        s.next = this.time + this.broodSpacing
      advanceCourts(this.tank)
      return
    }
    if (s && this.nextBrood() < 1e-7 && this.start(this.tank.roster[s.a], this.tank.roster[s.b]))
      s.next = this.time + this.broodSpacing
  }
  // Auto-booking is idempotent. The same old goal and gift records remain
  // authoritative, even after importing a manual collection save.
  settle() {
    if (!this.life?.collect || this.settledVersion === this.version) return
    const event = this.lastEvent
    for (const g of this.ready) this.claim(g.id)
    for (const m of this.gifts) this.gift(m.id)
    this.lastEvent = event
    this.settledVersion = this.version
  }
  private habitatTime(dt: number, away: boolean) {
    const l = this.life
    if (!l || !this.journey || dt <= 0) return
    const home = this.journey.current
    const welcome = (id: number) => {
      const cut = l.single ? 3 : 1
      this.reward(Math.ceil(prize[id % 4] / cut), Math.ceil(learning[id % 4] / cut))
      if (!away) this.lastEvent = { title: animalAt(id).name + ' · Added to your field guide' }
    }
    if (away && l.single)
      eachFront(this.seed, this.time - dt, this.time, (sky, span) => growLife(l, home, span, welcome, sky))
    else growLife(l, home, dt, welcome, this.ecosystem.sky)
    l.paid += dt * (away ? 0.25 : 1)
    const minutes = Math.floor((l.paid + 1e-7) / 60)
    if (minutes > 0) {
      l.paid = Math.max(0, l.paid - minutes * 60)
      this.reward(minutes * this.perMinute, minutes * this.keeperXp)
    }
    this.lastGrowth = this.time
  }
  // Called only by the bounded offline integrator. Local time, growth
  // and pearl rates are advanced in batches instead of rendering frames.
  passTime(dt: number) {
    if (!this.life) return
    this.habitatTime(this.time - this.lastGrowth, true)
    this.growCuttings(false, dt)
    this.guests()
    if (passage(this.ocean, this.tank.eco)) this.version++
    if (this.egg && this.time + 1e-7 >= this.egg.due) this.hatch()
    this.familyTick()
    const m = Math.floor((this.time + 1e-7) / 60)
    if (m > this.minutes) {
      this.counts.minutes += m - this.minutes
      this.minutes = m
      this.version++
    }
    this.settle()
  }
  tick() {
    if (this.parade.home) progressParade(this.tank, DT)
    this.rotate()
    this.guests()
    if (passage(this.ocean, this.tank.eco)) this.version++
    this.growCuttings()
    if (growPearls(this.garden, this.tank.eco, DT * this.pearlSpeed)) this.version++
    if (this.egg && this.time + 1e-8 >= this.egg.due) this.hatch()
    if (this.time + 1e-8 >= (this.minutes + 1) * 60) {
      this.minutes++
      if (!this.life) this.count('minutes', this.perMinute, 2)
      else {
        this.counts.minutes++
        if (this.life.collect && this.harvest) this.gather()
        this.version++
      }
    }
    if (this.life) {
      this.habitatTime(this.time - this.lastGrowth, false)
      if (this.life.single || this.life.nest) this.familyTick()
      this.settle()
    }
  }
  get space() {
    return this.capacity - this.tank.fish.length
  }
  save(): KeeperSave {
    const {
      shells,
      xp,
      seed,
      rolls,
      counts,
      claimed,
      cabinet,
      hats,
      places,
      place,
      stock,
      egg,
      newborn,
      glowList,
      lastMeal,
      lastWave,
      minutes
    } = this
    return {
      ...(this.journey ? { journey: this.journey } : {}),
      ...(this.life ? { life: this.life } : {}),
      toys: this.toys,
      starGifts: this.starGifts,
      passport: this.passport,
      dreams: this.dreams,
      fieldNotes: this.fieldNotes,
      ornaments: this.ornaments,
      meadow: this.meadow,
      awards: this.awards,
      helpers: this.helpers,
      patchwork: this.patchwork,
      schools: this.schools,
      parade: this.parade,
      ocean: this.ocean,
      rotation: this.rotation,
      moments: this.moments,
      rooms: this.cabinet.length ? this.rooms : undefined,
      garden: this.garden,
      recipes: this.recipes,
      memories: this.memories,
      visit: this.visit,
      nextVisit: this.nextVisit,
      shells,
      xp,
      seed,
      rolls,
      counts,
      claimed,
      cabinet,
      hats,
      places,
      place,
      stock,
      egg,
      newborn,
      glowList,
      lastMeal,
      lastWave,
      minutes
    }
  }
  load(s: KeeperSave) {
    // Only copy the serializable fields after validating the save. Keep
    // the link to the live simulation and the event queue private.
    this.nextVisit = this.time + firstVisit
    this.ocean = newPassage(this.time)
    this.journey = s.journey
    this.lastGrowth = this.time
    this.life = s.journey ? (s.life ?? newLife(s.journey.homes.length, this.tank.roster.length)) : undefined
    for (const key of Object.keys(this.save()) as (keyof KeeperSave)[])
      if (s[key] !== undefined) Object.assign(this, { [key]: s[key] })
    this.counts = { ...blankStats(), ...this.counts }
    this.followLake()
    this.version++
  }
}
