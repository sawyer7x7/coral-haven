import { frontAt } from './fronts.ts'
import { seasonAt, calendars, type Calendar } from './seasons.ts'
import { moonAt, moonlight, validPhase, automatic } from './lunar.ts'
import { coats, windows } from './sunroom.ts'
import type { Coat, WindowView } from './sunroom.ts'
import { pumpModes, stoneNames } from './air.ts'
import type { AirSettings } from './air.ts'
import { clamp, damp, random, smooth, TAU } from './math.ts'

export const skies = ['Clear', 'Cloudy', 'Rain', 'Storm'] as const
export type Weather = (typeof skies)[number]
export type Forecast = Weather | 'Auto'
export type Clock = 'Cycle' | 'Fixed' | 'Local'
export type Quality = 'Auto' | 'High' | 'Eco'
export const tourCaptions = ['Off', 'Names', 'Stories'] as const
export const tourChoices = ['Still', 'School', 'Favorites', 'Winners'] as const
export type TourMode = (typeof tourChoices)[number]
export const tracks = ['Day', 'Cloudy', 'Rain', 'Storm', 'Night'] as const
export type Tune = (typeof tracks)[number]
export const songs = ['Off', ...tracks, 'Adaptive', 'Fish'] as const
export type Music = (typeof songs)[number]
export const clockFormats = ['Off', '12h', '24h'] as const
export const clockPositions = ['Left', 'Right', 'Drift', 'Table'] as const
export type Preferences = AirSettings & {
  phase: number
  season: Calendar
  sunroom: boolean
  coat: Coat
  windowView: WindowView
  wideRoom: boolean
  desk: (typeof clockFormats)[number]
  position: (typeof clockPositions)[number]
  brightness: number
  captions: (typeof tourCaptions)[number]
  tourSongs: boolean
  tour: TourMode
  singer: number
  music: Music
  melody: number
  effects: boolean
  harp: boolean
  clock: Clock
  minutesPerDay: number
  weather: Forecast
  quality: Quality
  sound: boolean
  ambience: number
  volume: number
  hide: boolean
  reducedFlash: boolean
  scanlines: boolean
}
export const defaults: Preferences = {
  phase: automatic,
  season: 'Reef',
  sunroom: false,
  coat: 'Ginger',
  windowView: 'Coast',
  wideRoom: false,
  pump: 'Off',
  stone: 0,
  nozzle: 34,
  desk: 'Off',
  position: 'Drift',
  brightness: 1,
  tour: 'Still',
  captions: 'Off',
  tourSongs: false,
  singer: 0,
  music: 'Off',
  melody: 0.7,
  effects: true,
  harp: false,
  clock: 'Cycle',
  minutesPerDay: 30,
  weather: 'Auto',
  quality: 'Auto',
  sound: false,
  ambience: 0.47,
  volume: 0.36,
  hide: false,
  reducedFlash: false,
  scanlines: false
}
const conditions = {
  Clear: [0.23, 0, 0],
  Cloudy: [0.49, 0.62, 0],
  Rain: [0.68, 0.76, 0.58],
  Storm: [1, 1, 1]
}
export type Colony = { growth: number; age: number }
export const initialGrowth = [0.72, 0.52, 0.8, 0.45, 0.65, 0.73, 0.51, 0.64, 0.38]
export class Ecology {
  prefs = { ...defaults }
  hour = 10.5
  day = 1
  moon = moonAt(this.day, this.hour)
  bloom = 0
  lunarLight = this.moon.lit
  tidalPull = this.moon.velocity
  daylight = 1
  sunset = 0
  night = 0
  temperature = 26.1
  wind = 0.23
  rain = 0
  cloud = 0
  flash = 0
  lightning = 0
  clarity = 0.974
  oxygen = 7.38
  plankton = 0.54
  algae = 0.29
  waste = 0.045
  reefHealth = 0.955
  meals = 0
  elapsed = 0
  colonies: Colony[] = initialGrowth.map((growth) => ({ growth, age: 0 }))
  autoSky: Weather = 'Clear'
  untilWeather = 230
  lakeSeed: number | null = null
  // The progression lake always follows the forecast. Display aquariums
  // retain their weather controls and any saved lighting presets.
  followSky(seed: number) {
    this.lakeSeed = seed
    this.prefs.weather = 'Auto'
    this.syncSky()
    this.updateLight(30)
  }
  syncSky() {
    if (this.lakeSeed === null) return
    const { sky, end } = frontAt(this.lakeSeed, this.elapsed)
    if (this.autoSky !== sky && sky === 'Storm') this.untilFlash = 7
    this.autoSky = sky
    this.untilWeather = end - this.elapsed
  }
  private untilFlash = 12
  private rng = random(17305)
  private lightStore = 0.68
  private lastLocalHour = -1

  get sky(): Weather {
    return this.lakeSeed !== null || this.prefs.weather === 'Auto' ? this.autoSky : this.prefs.weather
  }
  get avgGrowth() {
    return this.colonies.reduce((a, b) => a + b.growth, 0) / this.colonies.length
  }
  get season() {
    return seasonAt(this.prefs.season, this.day)
  }
  get health() {
    return clamp(0.46 * this.clarity + 0.25 * clamp(this.oxygen / 7.5) + 0.29 * this.reefHealth)
  }
  get condition() {
    return this.health > 0.88 ? 'Thriving' : this.health > 0.73 ? 'Balanced' : 'Recovering'
  }

  setWeather(next: Forecast) {
    if (this.lakeSeed !== null) return
    this.prefs.weather = next
    if (next === 'Storm') this.untilFlash = 3.8
    if (next === 'Auto') this.untilWeather = 130 + this.rng() * 160
  }
  setHour(hour: number) {
    this.prefs.clock = 'Fixed'
    this.hour = ((hour % 24) + 24) % 24
  }
  localTime(date = new Date()) {
    const time = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600
    if (this.lastLocalHour > 23 && time < 1) this.day++
    this.hour = this.lastLocalHour = time
  }

  updateLight(dt: number) {
    // A twilight interval at each horizon softens transitions through sunrise.
    const altitude = Math.sin(((this.hour - 6) * TAU) / 24)
    const day = smooth(-0.235, 0.48, altitude)
    const amber = Math.exp(-(((altitude - 0.05) / 0.305) ** 2))
    this.daylight = damp(this.daylight, day, 2.15, dt)
    this.sunset = damp(this.sunset, amber, 2.15, dt)
    this.night = damp(this.night, 1 - smooth(-0.29, 0.05, altitude), 2.15, dt)
    const [wind, cloud, rain] = conditions[this.sky]
    const ease = this.lakeSeed === null || dt >= 30 ? 1 : 0.135
    this.wind = damp(this.wind, wind, 1.1 * ease, dt)
    this.rain = damp(this.rain, rain, 1.35 * ease, dt)
    this.cloud = damp(this.cloud, cloud, 0.92 * ease, dt)
    this.moon = moonAt(this.day, this.hour, this.prefs.phase)
    this.lunarLight = damp(this.lunarLight, this.moon.lit, 1.55, dt)
    this.bloom = damp(this.bloom, moonlight(this.moon, this.night, this.cloud), 1.1, dt)
    this.tidalPull = damp(this.tidalPull, this.moon.velocity, 1.27, dt)
  }

  // Ecology advances with elapsed tank time, not slider jumps. Holding the
  // sun in place or changing clock speed only affects light-dependent rates.
  step(dt: number, biomass: number, grazing: number, leaves = 0) {
    this.elapsed += dt
    if (this.prefs.clock === 'Cycle') {
      this.hour += (dt * 24) / (60 * this.prefs.minutesPerDay)
      if (this.hour >= 24) {
        this.day++
        this.hour -= 24
      }
    } else if (this.prefs.clock === 'Local') this.localTime()
    if (this.prefs.clock !== 'Local') this.lastLocalHour = -1

    if (this.lakeSeed !== null) {
      this.untilWeather -= dt
      if (this.untilWeather < 1e-7) this.syncSky()
    } else if (this.prefs.weather === 'Auto' && (this.untilWeather -= dt) <= 0) {
      const r = this.rng()
      this.autoSky =
        this.autoSky === 'Storm'
          ? 'Rain'
          : this.autoSky === 'Rain'
            ? 'Cloudy'
            : this.autoSky === 'Cloudy'
              ? r < 0.6
                ? 'Clear'
                : r < 0.85
                  ? 'Rain'
                  : 'Storm'
              : r < 0.78
                ? 'Cloudy'
                : 'Rain'
      this.untilWeather = this.autoSky === 'Storm' ? 45 + this.rng() * 30 : 95 + this.rng() * 170
    }
    this.updateLight(dt)
    this.flash *= Math.exp(-dt * 3.8)
    if (this.sky === 'Storm' && (this.untilFlash -= dt) <= 0) {
      this.flash = this.prefs.reducedFlash ? 0 : 0.48 + 0.45 * this.rng()
      this.lightning++
      this.untilFlash = 11 + this.rng() * 24
    }
    const light = this.daylight * (1 - 0.52 * this.cloud) * this.clarity
    this.lightStore = damp(this.lightStore, light, 0.006, dt)
    // Gentle seasonal offsets. The water takes time to warm or cool, and
    // food responds gradually to the plankton supply even on a held clock.
    const quarter = this.season
    const warmth = quarter === 1 ? 0.56 : quarter === 3 ? -0.66 : quarter === 2 ? 0.07 : 0
    const upwelling = quarter === 0 ? 0.075 : quarter === 2 ? 0.054 : quarter === 3 ? -0.036 : 0
    const ideal =
      25.52 + warmth + 1.04 * Math.sin(((this.hour - 8) * TAU) / 24) - 0.54 * this.rain - 0.22 * this.cloud
    this.temperature = damp(this.temperature, ideal, 0.027, dt)
    // Waste settles through a biological filter. Nutrients stimulate algae
    // and plankton, fish consume both, and light drives photosynthesis.
    const q = dt / 600
    this.waste = clamp(
      this.waste + q * (0.076 * biomass - (3.85 + leaves * 1.04) * this.waste - 0.085 * this.algae),
      0,
      1.5
    )
    this.algae = clamp(
      this.algae +
        q *
          (((0.41 + warmth * 0.086) * light + 1.4 * this.waste) * (1 - this.algae) -
            (0.28 + grazing) * this.algae),
      0.04,
      0.91
    )
    // A full-moon bloom adds food. The flood tide replenishes plankton
    // from open water, and moving water helps gas exchange.
    const incoming = 0.24 * this.bloom * this.avgGrowth + 0.063 * Math.max(0, this.tidalPull)
    this.plankton = clamp(
      this.plankton +
        q *
          ((0.49 + upwelling + incoming + 0.19 * leaves + 0.4 * this.lightStore + 0.56 * this.waste) *
            (1 - this.plankton) -
            (0.28 + 0.32 * biomass) * this.plankton),
      0.08,
      0.93
    )
    // Extra surface renewal drives the water toward air saturation.
    const pump = this.prefs.pump === 'Off' ? 0 : this.prefs.pump === 'Gentle' ? 0.0023 : 0.0058
    this.oxygen += pump * (8.14 - 0.105 * (this.temperature - 26) - this.oxygen) * dt
    this.oxygen = damp(
      this.oxygen,
      clamp(
        7.27 +
          // Growth creates shelter for plankton and a small daytime
          // oxygen surplus. The plants respire a little at night.
          leaves * (0.41 * light - 0.037 * this.night) +
          1.05 * light * this.algae +
          0.5 * this.wind +
          0.087 * Math.abs(this.tidalPull) -
          1.83 * this.waste -
          0.21 * biomass -
          0.1 * (this.temperature - 26),
        4.2,
        8.7
      ),
      0.019,
      dt
    )
    this.clarity = damp(
      this.clarity,
      clamp(0.992 - 0.38 * this.waste - 0.24 * Math.max(0, this.algae - 0.4) - 0.046 * this.rain, 0.46, 0.996),
      0.036,
      dt
    )
    this.reefHealth = damp(
      this.reefHealth,
      clamp(this.clarity * 0.6 + 0.32 * clamp(this.oxygen / 7.4) + 0.08 * this.lightStore),
      0.006,
      dt
    )
    const food = 0.24 + this.plankton * 0.34 + this.lightStore
    const rate = food * this.reefHealth * clamp((this.oxygen - 4.3) / 3)
    this.colonies.forEach((c, i) => {
      c.age += dt
      // Young fragments establish fast, then approach adult size asymptotically.
      const speed = (0.85 + 0.24 * Math.sin(i * 13.37)) * (c.age < 30 && i >= initialGrowth.length ? 15 : 1)
      c.growth = clamp(c.growth + (1 - c.growth) * rate * q * 0.88 * speed)
    })
  }

  plant() {
    if (this.colonies.length >= initialGrowth.length + 3) return false
    this.colonies.push({ age: 0, growth: 0.04 })
    return true
  }
  snapshot() {
    const {
      prefs,
      day,
      hour,
      elapsed,
      colonies,
      temperature,
      waste,
      clarity,
      oxygen,
      plankton,
      algae,
      reefHealth,
      lightStore,
      meals,
      autoSky,
      untilWeather
    } = this
    return {
      prefs,
      day,
      hour,
      elapsed,
      colonies,
      temperature,
      waste,
      clarity,
      oxygen,
      plankton,
      algae,
      reefHealth,
      lightStore,
      meals,
      autoSky,
      untilWeather
    }
  }
  restore(data: ReturnType<Ecology['snapshot']>) {
    const p = data.prefs
    if (
      !p ||
      !['Cycle', 'Fixed', 'Local'].includes(p.clock) ||
      ![...skies, 'Auto'].includes(p.weather) ||
      ![2, 30, 120].includes(p.minutesPerDay) ||
      !['Auto', 'High', 'Eco'].includes(p.quality)
    )
      return
    const limits: Record<string, number[]> = {
      day: [1, 1e8],
      hour: [0, 23.99999],
      elapsed: [0, 1e12],
      temperature: [22, 30],
      waste: [0, 1.5],
      clarity: [0.46, 1],
      oxygen: [4, 9],
      plankton: [0.08, 0.93],
      algae: [0.04, 0.91],
      reefHealth: [0, 1],
      lightStore: [0, 1],
      meals: [0, 1e10],
      untilWeather: [0, 600]
    }
    for (const key of Object.keys(limits)) {
      const k = key as keyof typeof limits & keyof typeof data
      const x = data[k]
      if (typeof x === 'number' && Number.isFinite(x))
        Object.assign(this, { [k]: clamp(x, limits[k][0], limits[k][1]) })
    }
    if (
      Array.isArray(data.colonies) &&
      data.colonies.length >= initialGrowth.length &&
      data.colonies.every((c) => c && Number.isFinite(c.age) && Number.isFinite(c.growth))
    )
      this.colonies = data.colonies
        .slice(0, initialGrowth.length + 3)
        .map((c) => ({ age: Math.max(0, c.age), growth: clamp(c.growth) }))
    if (skies.includes(data.autoSky)) this.autoSky = data.autoSky
    this.prefs = {
      sunroom: p.sunroom === true,
      coat: coats.includes(p.coat) ? p.coat : defaults.coat,
      windowView: windows.includes(p.windowView) ? p.windowView : defaults.windowView,
      wideRoom: p.wideRoom === true,
      phase: validPhase(p.phase) ? p.phase : automatic,
      season: calendars.includes(p.season) ? p.season : defaults.season,
      pump: pumpModes.includes(p.pump) ? p.pump : defaults.pump,
      stone: Number.isInteger(p.stone) && stoneNames[p.stone] ? p.stone : defaults.stone,
      nozzle: Number.isInteger(p.nozzle) ? clamp(p.nozzle, 8, 92) : defaults.nozzle,
      desk: clockFormats.includes(p.desk) ? p.desk : defaults.desk,
      position: clockPositions.includes(p.position) ? p.position : defaults.position,
      brightness: Number.isFinite(p.brightness) ? clamp(p.brightness, 0.15, 1) : defaults.brightness,
      captions: tourCaptions.includes(p.captions) ? p.captions : 'Off',
      tourSongs: p.tourSongs === true,
      tour: tourChoices.includes(p.tour) ? p.tour : defaults.tour,
      singer: Number.isInteger(p.singer) && p.singer >= 0 ? p.singer : 0,
      music: songs.includes(p.music) ? p.music : defaults.music,
      melody: Number.isFinite(p.melody) ? clamp(p.melody) : defaults.melody,
      effects: p.effects !== false,
      harp: p.harp === true,
      clock: p.clock,
      weather: p.weather,
      minutesPerDay: p.minutesPerDay,
      quality: p.quality,
      ambience: Number.isFinite(p.ambience) ? clamp(p.ambience) : defaults.ambience,
      volume: Number.isFinite(p.volume) ? clamp(p.volume) : defaults.volume,
      hide: !!p.hide,
      sound: !!p.sound,
      reducedFlash: !!p.reducedFlash,
      scanlines: p.scanlines === true
    }
    if (this.prefs.clock === 'Local') this.localTime()
    this.updateLight(30)
  }
}
