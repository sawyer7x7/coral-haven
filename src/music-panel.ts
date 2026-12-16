import type { ReefAudio } from './audio.ts'
import type { Tune } from './ecology.ts'
import { random } from './math.ts'
import { selectTune, titles } from './music.ts'
import { Tile, tint } from './pixels.ts'
import { themes } from './home-themes.ts'
import { ensembleFor, type Cue } from './score-events.ts'
import type { Tank } from './tank.ts'

const palette = {
  Day: [0x759fb1, 0xffd793, 0x556f6d, 0x41747c, 0x203d4a],
  Cloudy: [0x788994, 0xf3d2b8, 0x566c72, 0x65798d, 0x303758],
  Rain: [0x456f82, 0xa2c8bf, 0x355b66, 0x397372, 0x163648],
  Storm: [0x303554, 0xc9a3a0, 0x4b4d67, 0x444c6c, 0x192b44],
  Night: [0x223058, 0x9b91bb, 0x3c4675, 0x3f537f, 0x1c2449]
}
const covers = new Map<string, string>()

// Six silhouettes on the same shoreline. Leave the upper sky and the
// reflections clear so time and weather are legible on a 56px sleeve.
function shore(p: Tile, home: number, ink: number, roof: number) {
  const gold = 0xffda8c
  if (home === 0) {
    p.rect(12, 17, 10, 7, ink)
    p.rect(19, 12, 2, 6, ink)
    p.poly([10, 17, 17, 11, 24, 17], ink)
    p.path([10, 17, 17, 11, 24, 17], roof)
    p.rect(14, 19, 2, 3, 0xffad60)
    p.rect(18, 19, 2, 3, gold)
  } else if (home === 1) {
    p.path([12, 22, 15, 13, 12, 6], ink, 1)
    p.path([14, 16, 22, 10, 25, 12], ink)
    for (const [x, y] of [
      [9, 10],
      [17, 8],
      [12, 5],
      [22, 10]
    ]) {
      p.oval(x, y, 6, 3, ink)
      p.oval(x, y - 1, 5, 2, roof)
      for (let f = 0; f < 4; f++) p.line(x + f * 2 - 4, y + 2, x + f * 2 - 4, y + 3 + ((x + f) % 5), ink)
    }
    for (const [x, y] of [
      [19, 18],
      [22, 21],
      [26, 15]
    ])
      p.pixel(x, y, gold)
  } else if (home === 2) {
    for (let j = -2; j <= 2; j++) {
      const x = 21 + j * 3,
        y = 13 + j * j
      p.oval(x, y, 3, 4, ink)
      p.line(x, y, 21, 22, 0xb07483, 2)
      p.line(x, y - 1, 21, 22, 0xe9ada0)
    }
    p.oval(21, 21, 5, 3, ink)
    p.oval(21, 19, 3, 3, 0xeec8b6)
    p.oval(20, 18, 2, 2, 0xfff7db)
  } else if (home === 3) {
    for (let x = 11; x <= 34; x++) {
      const y = 16 + Math.round((x - 22) ** 2 / 24)
      p.rect(x, y, 1, 3, ink)
      p.pixel(x, y, roof)
      if (x % 5 === 2) {
        p.rect(x, y - 6, 1, 8, ink)
        p.rect(x - 1, y - 7, 3, 3, 0xe69051)
        p.rect(x, y - 7, 1, 2, gold)
      }
    }
  } else if (home === 4) {
    p.poly([14, 23, 17, 10, 21, 10, 24, 23], ink)
    p.rect(18, 18, 2, 3, gold)
    for (const [x, y] of [
      [16, 2],
      [28, 8],
      [22, 20],
      [10, 14]
    ]) {
      p.line(19, 11, x, y, ink, 1)
      p.line(19, 11, x, y, roof)
    }
    p.pixel(19, 11, gold)
  } else {
    for (const [x, y] of [
      [13, 15],
      [21, 9],
      [29, 15]
    ]) {
      p.rect(x - 3, y + 2, 7, 22 - y, ink)
      p.poly([x - 4, y + 3, x, y - 3, x + 4, y + 3], ink)
      p.path([x - 4, y + 3, x, y - 3, x + 4, y + 3], roof)
      p.rect(x, y - 5, 1, 2, gold)
      p.rect(x - 1, y + 5, 2, 3, gold)
    }
    p.oval(21, 22, 2, 3, 0xd59578)
  }
}

export function cover(tune: Tune, home?: number) {
  const key = tune + '/' + (home ?? 'lake')
  const existing = covers.get(key)
  if (existing) return existing
  const [sky, sun, distant, water, ink] = palette[tune]
  const night = tune === 'Night',
    wet = tune === 'Rain' || tune === 'Storm'
  const p = new Tile(40, 40),
    rng = random(778)
  for (let y = 0; y < 40; y++) {
    const tone = y < 23 ? tint(sky, sun, Math.floor(y / 3) / 7) : tint(water, ink, (y - 23) / 25)
    p.span(0, 39, y, tone)
  }
  if (night) {
    for (let n = 0; n < 30; n++) p.pixel(rng() * 40, rng() * 16, 0xe1d9c9)
    p.oval(27, 8, 5, 5, 0xffebc3)
    p.oval(29, 6, 4, 4, tint(sky, sun, 0.23))
  } else if (tune === 'Day') {
    p.oval(25, 11, 7, 7, 0xffedac)
    p.oval(25, 11, 5, 5, 0xfff5ce)
  } else {
    const cloud = tune === 'Cloudy' ? 0xe2d6ca : tint(sky, distant, 0.5)
    for (let i = 0; i < 9; i++) {
      const y = Math.round(1 + rng() * 7)
      p.oval(rng() * 42, y, 5 + rng() * 7, 2 + rng() * 3, cloud)
    }
  }
  p.poly([0, 12, 6, 17, 12, 16, 19, 20, 27, 16, 29, 17, 39, 10, 39, 23, 0, 23], distant)
  for (let x = 0; x < 40; x++) {
    const h = Math.round(1 + Math.abs(x - 22) * rng() * 0.39)
    p.rect(x, 23 - h, 1, h, tint(ink, distant, 0.5))
  }
  for (let j = 0; j < 42; j++) {
    const y = 24 + rng() * 15,
      x = rng() * 40
    p.span(x, x + rng() * 4, y, tint(water, sun, Math.abs(25 - x) < 4 ? 0.84 : 0.31))
  }
  const cedar = (x: number, h: number) => {
    p.line(x, 23 - h, x, 23, ink)
    for (let r = 1; r < h - 1; r++) {
      const w = Math.floor((r + (r % 4)) / 4)
      p.span(x - w, x + w, 23 - h + r, ink)
    }
  }
  cedar(4, tune === 'Cloudy' ? 22 : 14)
  cedar(9, tune === 'Cloudy' ? 16 : 10)
  cedar(38, 13)
  p.oval(4, 23, 10, 1, ink)
  if (home !== undefined) shore(p, home, ink, tint(distant, sun, 0.54))
  else if (tune === 'Storm' || night) {
    p.rect(10, 18, 8, 6, ink)
    p.poly([8, 18, 14, 13, 19, 18], ink)
    p.rect(12, 19, 2, 3, 0xffad60)
    p.rect(15, 19, 2, 3, 0xffe097)
    for (let n = 0; n < 4; n++) p.span(13 - (n % 2), 16 - n, 25 + n * 2, 0xe3a36a)
  }
  if (wet) {
    for (let n = 0; n < 36; n++) {
      const x = rng() * 41,
        y = rng() * 30
      p.line(x, y, x - 1, y + 2, tint(sun, water, 0.44))
    }
  }
  if (tune === 'Rain') {
    for (const [x, y] of [
      [27, 30],
      [18, 33],
      [32, 35],
      [10, 28]
    ]) {
      p.oval(x, y + 1, 5, 1, ink)
      p.oval(x, y, 5, 1, 0x7ea178)
    }
    p.oval(26, 29, 2, 1, 0xf6baae)
    p.pixel(26, 27, 0xffedde)
  } else if (tune === 'Day') {
    p.rect(0, 31, 18, 2, ink)
    p.rect(14, 29, 2, 7, ink)
    p.rect(5, 29, 2, 7, ink)
    p.span(0, 17, 30, 0x9b6758)
    p.path([11, 7, 13, 8, 15, 6], ink)
    p.path([17, 4, 18, 5, 19, 4], ink)
  }
  for (let x = 0; x < 40; x++) if (x < 7 || x > 29) p.line(x, 39, x - 2, 38 - rng() * (x > 29 ? 9 : 4), ink)
  const art = p.svg('score-cover')
  covers.set(key, art)
  return art
}

function describe(cue: Cue) {
  if (cue.kind === 'hatch') return cue.name + '’s first song'
  if (cue.kind === 'adopt') return 'Welcoming ' + cue.name
  return {
    nest: 'A new nest begins to pulse',
    feed: 'Feeding time on the harp',
    garden: 'New life in the shallows',
    grow: 'A fish has grown up',
    guest: 'A guest swims in',
    party: 'A little celebration',
    home: 'A new home opens',
    thunder: 'Low chords answer thunder'
  }[cue.kind]
}

const details: Record<Tune, [instruments: string, signature: string]> = {
  Day: ['Bells & harp', '3/4'],
  Cloudy: ['Electric piano', '4/4'],
  Rain: ['Plucked strings', '6/8'],
  Storm: ['Reeds & bass', '5/4'],
  Night: ['Flute & bells', '6/8']
}

export function player(t: Tank, audio: ReefAudio, home?: number) {
  const e = t.eco,
    p = e.prefs
  const live = p.sound && audio.active && p.melody > 0
  const sound = live ? audio.soundtrack : undefined
  const auto = p.music === 'Adaptive'
  const expected = selectTune(p.music, e.night, e.rain, e.sky)
  const tune = auto && sound ? sound.tune : expected
  if (!tune) {
    const song = p.music === 'Fish'
    return {
      art: 'Off' as const,
      status: song ? 'Fish song' : 'Music off',
      title: song ? t.roster[p.singer].profile.name : 'Water sounds',
      note: song ? 'A personal lullaby' : p.tourSongs ? 'Fish songs on tour' : 'Choose a track below',
      phase: -1
    }
  }
  const band = sound ? sound.ensemble : ensembleFor(t, home)
  const theme = band && themes[band.home]
  const [instruments, signature] = details[tune]
  const instrument = theme ? theme.voice[0].toUpperCase() + theme.voice.slice(1) : instruments
  const note = !live
    ? p.melody
      ? 'Press M to listen'
      : 'Raise music volume'
    : sound?.event
      ? describe(sound.event)
      : tune !== expected
        ? 'Next · ' + titles[expected!]
        : sound?.egg
          ? 'A quiet pulse for the egg'
          : sound?.duet
            ? 'A pair plays a duet'
            : instrument + ' · ' + signature
  return {
    art: tune,
    band,
    theme,
    status: (live ? (auto ? 'Auto' : 'Playing') : 'Muted') + ' · ' + tune,
    title: titles[tune],
    note,
    phase: sound?.phase ?? -1
  }
}
