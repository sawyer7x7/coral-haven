import type { Tune } from './ecology.ts'
import { homeBar, themes } from './home-themes.ts'
import { clamp, random } from './math.ts'
import { beat, meter, scales, scores, type Chord } from './scores.ts'
import type { Cue, Ensemble, ScoreScene } from './score-events.ts'

export type Voice =
  | 'flute'
  | 'bass'
  | 'harp'
  | 'bell'
  | 'keys'
  | 'reed'
  | 'pad'
  | (typeof themes)[number]['voice']
export type Note = {
  pitch: number
  voice: Voice
  volume: number
  pan: number
  duration: number
  delay?: number
  part?: 'lead' | 'cue' | 'duet' | 'egg' | 'fish' | 'plants' | 'upgrades'
}
export type Accent = { cue: Cue; step: number }

// Rhythms belong to the tune. The little call that fits a waltz needs
// different stresses and breathing room over the storm's 3 + 2.
const rhythms: Record<Tune, number[][]> = {
  Day: [
    [0, 2, 4, 5],
    [0, 3, 4],
    [0, 2, 5],
    [2, 4]
  ],
  Cloudy: [
    [1, 3, 6],
    [0, 3, 5, 7],
    [0, 2, 5],
    [1, 6]
  ],
  Rain: [
    [0, 3, 5],
    [0, 2, 3],
    [0, 3, 4, 5],
    [0, 3]
  ],
  Storm: [
    [0, 4, 6],
    [0, 4, 6, 9],
    [2, 6, 8],
    [0, 6]
  ],
  Night: [[0, 3], [0, 2, 5], [2, 3, 5], [0]]
}
const shape = [
  [0, 1, 3, 2],
  [0, -2, -1, 1],
  [0, 2, 1, 0],
  [0, -1, -3, -2],
  [0, 1, -1, -2],
  [0, 3, 2, 1]
]
const pitchClasses: Record<Tune, number[]> = {
  Day: [0, 2, 4, 5, 7, 9, 10],
  Cloudy: [0, 2, 4, 6, 7, 9, 11],
  Rain: [0, 2, 4, 5, 7, 9, 10],
  Storm: [0, 2, 4, 6, 7, 9, 11],
  Night: [0, 2, 4, 5, 7, 9, 11]
}
function nearest(pitch: number, candidates: number[]) {
  let distance = Infinity,
    best = pitch
  for (const tone of candidates) {
    const value = tone + 12 * Math.round((pitch - tone) / 12)
    if (Math.abs(value - pitch) < distance) {
      best = value
      distance = Math.abs(value - pitch)
    }
  }
  return best
}
function climb(pitch: number, steps: number, scale: number[]) {
  const base = nearest(pitch, scale)
  const i = scale.indexOf(base % 12) + steps
  return (Math.floor(base / 12) + Math.floor(i / 7)) * 12 + scale[(i + 7) % 7]
}

// Random access by phrase keeps the same performance at any frame rate.
// Preserve the opening hook and cadences. Other bars can answer the
// written melody, echo it over a new chord, or leave a little silence.
function sketch(tune: Tune, bar: number, seed: number, home?: number) {
  const pass = Math.floor(bar / 32)
  const section = Math.floor(bar / 8) % 4
  const swap = pass > 0 && random(seed ^ Math.imul(pass, 8191))() < 0.5
  const index = (swap && (section === 1 || section === 2) ? 3 - section : section) * 8 + (bar % 8)
  const phrase = Math.floor(bar / 4)
  const pick = random(seed ^ Math.imul(phrase + 1, 0x9e3779b9) ^ scores[tune][0][0][0])
  const figure = shape[Math.floor(pick() * shape.length)]
  const rhythm = Math.floor(pick() * 4)
  const pattern = Math.floor(pick() * 4)
  const theme = home === undefined ? undefined : themes[home]
  const solo = theme && homeBar(theme, tune, bar)
  if (solo) return { ...solo, pattern, improvised: false }
  const [chord, ...line] = scores[tune][index]
  const vary = bar % 4 >= 2 || (pass > 0 && bar % 8 !== 0 && pick() < 0.53)
  if (bar < 2 || bar % 8 === 7 || !vary || !line.length || pick() < 0.24)
    return { chord, line, pattern, improvised: false }
  // A shared contour lets consecutive answers rhyme. On strong beats
  // resolve to the current harmony, in between move by scale degree.
  const call = scores[tune][index - (index % 4)]
  const root = Number(call.slice(1).find(Boolean)) || 67
  const original = line.find(Boolean) ?? root
  const start = nearest(clamp((original + root) / 2 + (pick() < 0.5 ? -2 : 2), 61, 75), chord)
  const answer = Array<number>(meter[tune]).fill(0)
  const beats = rhythms[tune][rhythm]
  for (let n = 0; n < beats.length; n++) {
    const i = beats[n]
    const value = climb(start, figure[n], pitchClasses[tune])
    const strong = n === 0 || i === (tune === 'Storm' ? 6 : tune === 'Day' ? 4 : 3)
    answer[i] = strong ? nearest(value, chord) : value
  }
  return { chord, line: answer, pattern, improvised: true }
}

// Plan the contour across phrase boundaries. An individually pleasant
// answer can still leave a large jump into the next written bar. Compare
// nearby chord or passing tones, preserving the written pitch classes.
function connect(tune: Tune, bars: ReturnType<typeof sketch>[]) {
  type Choice = { pitch: number; cost: number; previous?: Choice }
  const melody: { line: number[]; i: number }[] = []
  let paths: Choice[] = []
  const leap = (a: number, b: number) => Math.max(0, Math.abs(a - b) - 7) ** 2
  let first = 0
  for (const { line, chord, improvised } of bars) {
    for (let i = 0; i < line.length; i++) {
      const pitch = line[i]
      if (!pitch) continue
      first ||= pitch
      melody.push({ line, i })
      const harmonic = chord.some((t) => t % 12 === pitch % 12)
      const tones = !improvised ? [pitch] : harmonic ? chord : pitchClasses[tune]
      const options: Choice[] = []
      for (let p = 53; p <= 81; p++) {
        if (!tones.some((t) => t % 12 === p % 12)) continue
        let cost = Infinity,
          previous: Choice | undefined
        for (const old of paths) {
          const weight = old.cost + leap(p, old.pitch)
          if (weight < cost) {
            previous = old
            cost = weight
          }
        }
        const distance = Math.abs(p - pitch)
        options.push({ pitch: p, previous, cost: (previous ? cost : 0) + distance * (improvised ? 1.4 : 2.2) })
      }
      paths = options
    }
  }
  const ending = (v: Choice) => v.cost + leap(first, v.pitch)
  let selected = paths.reduce((a, b) => (ending(a) < ending(b) ? a : b))
  for (let n = melody.length - 1; n >= 0; n--) {
    const { line, i } = melody[n]
    line[i] = selected.pitch
    if (selected.previous) selected = selected.previous
  }
}

// Cache at most one pass per theme, regardless of how long the lake runs.
const cache = new Map<Tune, { home?: number; seed: number; pass: number; bars: ReturnType<typeof sketch>[] }>()
function arrange(tune: Tune, bar: number, seed: number, home?: number) {
  const pass = Math.floor(bar / 32)
  let score = cache.get(tune)
  if (!score || score.home !== home || score.seed !== seed || score.pass !== pass) {
    const bars = Array.from({ length: 32 }, (_, n) => sketch(tune, pass * 32 + n, seed, home))
    connect(tune, bars)
    score = { home, seed, pass, bars }
    cache.set(tune, score)
  }
  return score.bars[bar % 32]
}

const lead: Record<Tune, Voice> = { Day: 'bell', Night: 'flute', Rain: 'bell', Cloudy: 'keys', Storm: 'reed' }
const strength: Record<Tune, number> = { Day: 0.049, Night: 0.038, Rain: 0.041, Cloudy: 0.053, Storm: 0.039 }

// A brief figure takes the melody's place on the next pulse. Event
// pitches use the current harmony, even across a change of weather.
const figures = {
  feed: [1, 2, 3, 0, 2],
  garden: [2, 0, 3, 4, 0, 3],
  grow: [3, 2, 0, 3, 0, 4],
  home: [1, 2, 3, 0, 4, 0, 3, 0, 2],
  nest: [2, 3, 0, 0, 2, 3, 0, 1],
  guest: [3, 0, 2, 1, 0, 2],
  party: [1, 0, 1, 2, 3, 0, 4, 3, 0, 2],
  thunder: [1, 0, 0, 2]
}
export const priority = {
  thunder: 0,
  guest: 1,
  feed: 2,
  garden: 3,
  grow: 4,
  party: 5,
  home: 6,
  adopt: 7,
  nest: 8,
  hatch: 9
}
export function cueLength(cue: Cue) {
  if (cue.kind === 'hatch' || cue.kind === 'adopt') return cue.kind === 'hatch' ? 32 : 8
  return figures[cue.kind].length
}
function accentNote(tune: Tune, chord: Chord, { cue, step }: Accent): Note | undefined {
  if (cue.kind === 'hatch' || cue.kind === 'adopt') {
    // Carry the fish's inherited rhythm and instrument into this key.
    const digit = Number(cue.song.line[step])
    if (!digit) return
    const voice = (['bell', 'harp', 'flute'] as const)[cue.song.voice]
    return {
      voice,
      pitch: scales[tune][digit - 1],
      volume: voice === 'harp' ? 0.058 : 0.046,
      duration: beat[tune] * (cue.song.line[step + 1] === '0' ? 4.3 : 2.7),
      pan: 0.23 * Math.sin(step * 0.57),
      part: 'cue'
    }
  }
  const index = figures[cue.kind][step]
  if (!index) return
  const deep = cue.kind === 'thunder'
  const pitch = index === 4 ? chord[1] + 12 : chord[index]
  return {
    pitch: deep ? pitch - 12 : pitch + (chord[1] < 58 ? 12 : 0),
    voice: deep
      ? 'pad'
      : cue.kind === 'guest'
        ? 'reed'
        : cue.kind === 'garden'
          ? 'flute'
          : cue.kind === 'feed'
            ? 'harp'
            : 'bell',
    volume: deep ? 0.025 : cue.kind === 'feed' ? 0.05 : 0.042,
    duration: deep ? 2.7 : 1.48,
    pan: cue.kind === 'guest' ? -0.48 + step * 0.1 : (step % 2 ? 1 : -1) * (deep ? 0.35 : 0.21),
    part: 'cue'
  }
}

export function notes(tune: Tune, step: number, room: ScoreScene = {}, accent?: Accent) {
  const size = meter[tune],
    bar = Math.floor(step / size),
    i = step % size
  const seed = room.seed ?? 0
  const band = room.ensemble
  const measure = arrange(tune, bar, seed, band?.home)
  const { chord, line, pattern } = measure
  const solo = 'voice' in measure ? measure : undefined
  const [root, low, mid, top] = chord,
    pitch = line[i]
  const layers = band ? 0 : (room.layers ?? 0)
  // Reserve some space for the new parts. The lead keeps its presence,
  // even above a fully grown garden or a large school.
  const fullness = band ? (band.fish + band.plants + band.upgrades) / 3 : 0
  const dark = room.night ?? Number(tune === 'Night')
  const wet = room.rain ?? (tune === 'Rain' ? 0.58 : Number(tune === 'Storm'))
  const cloud = room.cloud ?? 0
  const noise = random(seed ^ Math.imul(step + 1, 104729))
  const swing = (i % 2 && tune === 'Cloudy' ? 0.06 : 0) + noise() * 0.012
  const reply = accent && accentNote(tune, chord, accent)
  // The first visit to a new home should open with its own theme.
  // Let the welcome bells sit softly underneath the opening melody.
  const welcome = band && accent?.cue.kind === 'home'
  const under = accent && accent.cue.kind !== 'thunder' && !welcome
  const expression = (0.9 + 0.1 * Math.sin((((bar % 4) + i / size) * Math.PI) / 4)) * (0.94 + 0.09 * noise())
  const output: Note[] = []
  function play(voice: Voice, pitch: number, gain: number, pan: number, seconds: number, part?: Note['part']) {
    if (!gain) return
    output.push({
      voice,
      pitch,
      volume: gain * expression * (under ? 0.78 : 1) * (part ? 1 : 1 - 0.22 * fullness),
      pan,
      duration: seconds,
      delay: swing + noise() * 0.009,
      part
    })
  }
  if (i === 0) {
    // Changing bass inversions keep the second and fourth bar in motion.
    const inversion = pattern === 3 && bar % 4 === 1 && low - root !== 12
    play('bass', inversion ? low - 12 : root, tune === 'Day' ? 0.052 : 0.043, -0.05, size === 6 ? 1.95 : 2.52)
  }
  switch (tune) {
    case 'Day':
      if (i === 2 || i === 4) {
        const left = i === 2
        play('harp', left ? low : mid, left ? 0.03 : 0.025, left ? -0.34 : 0.26, 1.12)
        if (!band && (pattern + bar) % 3 !== 1)
          play('keys', top - (pattern === 2 ? 12 : 0), 0.02, left ? 0.31 : -0.31, 1.05)
      }
      if (!band && i === 5 && pattern === 1 && !pitch) play('harp', low + 12, 0.018, 0.36, 0.91)
      break
    case 'Cloudy':
      if (i === 0 || i === 5) {
        if (!band) play('pad', i ? mid : low, 0.018, i ? -0.33 : 0.33, i ? 1.91 : 2.8)
        play('keys', i ? low : mid, i ? 0.019 : 0.025, i ? 0.24 : -0.25, 1.65)
      }
      if (i === (pattern % 2 ? 2 : 3)) play('harp', top, 0.027, 0.29, 1.59)
      if (!band && i === 7 && pattern < 2 && !pitch) play('keys', low, 0.016, -0.38, 1.18)
      break
    case 'Rain':
      if (i === 0 || i === 2 || (i === 5 && !pitch)) {
        const high = pattern % 2 === 1
        const key = i === 0 ? 1 : (i === 2) === high ? 3 : 2
        play('harp', chord[key], i === 5 ? 0.016 : 0.025, (key - 2) * 0.33, 1.78)
      }
      if (!band && i === 3 && pattern >= 2) play('keys', low, 0.019, -0.29, 1.44)
      break
    case 'Storm':
      if (i === 0 || i === 6) {
        play('pad', i === 0 ? mid : low, 0.024, i === 0 ? 0.37 : -0.37, i === 0 ? 2.96 : 2.35)
        if (i) play('bass', pattern === 1 ? root : mid - 12, 0.029, 0.04, 1.5)
      }
      if (i === 2 || i === 5 || (i === 8 && !pitch))
        play('keys', i === 2 ? low : i === 5 ? top : mid, 0.024, i === 5 ? -0.31 : 0.28, 1.93)
      break
    case 'Night':
      if (i === 1 || i === 3 || (!band && i === 4 && (bar + pattern) % 3))
        play('harp', i === 3 ? top : i === 4 ? mid : low, i === 3 ? 0.025 : 0.021, (i - 2) * 0.21, 1.92)
      if (!band && pattern === 2 && i === 0) play('pad', low, 0.011, -0.27, 2.62)
      break
  }

  if (pitch && !under) {
    const alternate = (Math.floor(bar / 4) + Math.floor(bar / 32)) % 2
    const voice =
      solo?.voice ??
      (tune === 'Night' && !alternate
        ? 'bell'
        : tune === 'Day' && alternate && (dark > 0.5 || pattern === 1)
          ? 'flute'
          : tune === 'Rain' && alternate && pattern === 3
            ? 'keys'
            : lead[tune])
    const next = line.slice(i + 1).findIndex(Boolean)
    const gap = next === -1 ? size - i : next + 1
    const long = voice === 'reed' || voice === 'flute' || voice === 'strings'
    const length = long
      ? Math.min(2.94, gap * beat[tune] + 0.56)
      : (tune === 'Day' ? 1.02 : 1.37) + 0.21 * Math.min(gap, 4)
    play(
      voice,
      pitch,
      (solo?.level ?? strength[tune]) * (i % 2 ? 0.94 : 1) * (1 - dark * 0.05),
      0.14 * Math.sin(bar * 0.77),
      length,
      'lead'
    )
  }
  if (reply && output.length < 4)
    output.push({ ...reply, volume: welcome ? 0.014 : reply.volume, delay: swing })
  // One quiet detail can fill a gap. A nest or courting pair takes
  // precedence over rain drops, twilight pads and the growing school.
  if (output.length < 4 && !under) {
    const last = i === size - 1
    if (room.egg && bar % 2 === 0 && (i === 1 || i === 2)) {
      play('keys', i === 1 ? mid : top, i === 1 ? 0.028 : 0.021, i === 1 ? -0.25 : 0.25, 1.26, 'egg')
    } else if (room.duet && bar % 4 === 1 && (i === 1 || i === size - 2)) {
      const side = i === 1 ? 0 : 1
      play(side ? 'flute' : 'bell', scales[tune][room.duet[side] - 1], 0.025, side ? 0.42 : -0.42, 1.64, 'duet')
    } else if (i === 1 && (room.dusk ?? 0) > 0.24) {
      play('pad', mid, 0.019 * room.dusk!, 0.28, 2.84)
    } else if (!pitch && i > 0 && (last || i === 1) && noise() < wet * 0.5) {
      play('bell', (last ? low : mid) + 12, 0.012 * wet, last ? -0.47 : 0.47, 1.04)
    } else if (!pitch && last && (room.bloom ?? 0) > 0.14) {
      play('bell', top + 12, 0.016 * room.bloom!, 0.44, 2.06)
    } else if (!pitch && bar % 4 === 3 && i === size - 2 && layers >= 1) {
      play('harp', mid + 12, 0.022, 0.39, 1.54)
    } else if (i === 0 && bar % 2 && (layers >= 2 || cloud > 0.45)) {
      play('pad', top, 0.012 + cloud * 0.004, -0.34, 2.8)
    } else if (layers >= 3 && !pitch && i === 1 && bar % 4 === 2) {
      play('flute', low + 12, 0.02, -0.33, 1.75)
    }
  }
  if (band && !under && output.length < 4 && !output.some((n) => n.part === 'egg' || n.part === 'duet'))
    accompany(band, tune, bar, i, chord, pitch, output, play)
  return output
}

// Add parts in a fixed order across the phrase. A new player first
// enters softly on a single beat, then fills in the rest of the figure.
// Earlier notes stay in place as the tank grows.
function accompany(
  band: Ensemble,
  tune: Tune,
  bar: number,
  i: number,
  chord: Chord,
  lead: number,
  output: Note[],
  play: (voice: Voice, pitch: number, gain: number, pan: number, seconds: number, part: Note['part']) => void
) {
  const [, low, mid, high] = chord
  const size = meter[tune],
    back = tune === 'Storm' ? 6 : Math.floor(size / 2)
  const odd = bar % 2,
    turn = bar % 4
  // Let the weather's cadence breathe, especially at the end of a pass.
  if (bar % 8 === 7 && (i > 1 || bar % 32 === 31)) return
  function add(
    part: 'fish' | 'plants' | 'upgrades',
    entry: number,
    voice: Voice,
    pitch: number,
    pan: number,
    level: number,
    length: number
  ) {
    const progress = band[part] - entry
    if (progress <= 0.001 || output.length >= 4) return
    // Keep space around the melody, including at the ends of phrases.
    if (lead && Math.abs(pitch - lead) < 2) pitch += pitch > 66 ? -12 : 12
    if (output.some((n) => n.pitch === pitch)) return
    const fade = Math.min(1, progress / (part === 'fish' ? 0.24 : 0.11))
    const blend = tune === 'Storm' ? 1 : tune === 'Night' ? 0.82 : 0.88
    play(voice, pitch, level * fade * (0.74 + 0.26 * band[part]) * blend, pan, length, part)
  }

  // A plucked reply passes from side to side. It grows backwards from
  // the end of the phrase, leaving the first note to the soloist.
  if (i === size - 1)
    add('fish', odd ? 0.35 : 0, 'harp', odd ? low + 12 : high, odd ? -0.39 : 0.39, 0.036, 1.39)
  if (i === (tune === 'Storm' ? 4 : back - 1))
    add('fish', odd ? 0.16 : 0.6, 'keys', odd ? high : mid, odd ? 0.29 : -0.29, 0.03, 1.56)
  if (i === 1 && turn === 3) add('fish', 0.82, 'harp', mid + 12, -0.44, 0.023, 1.62)

  // Broad, sustained harmonies. A second line leans in on the back
  // half of the bar, then an upper harmony appears in a mature bed.
  if (i === 1)
    add(
      'plants',
      [0, 0.15, 0.06, 0.24][turn],
      'pad',
      tune === 'Night' ? mid : low,
      -0.34,
      0.026,
      Math.min(2.96, size * beat[tune] + 0.45)
    )
  if (i === back) add('plants', odd ? 0.32 : 0.56, 'pad', tune === 'Night' ? low : mid, 0.35, 0.021, 2.4)
  if (!i && (turn === 2 || turn === 3)) add('plants', 0.78, 'strings', high, 0.21, 0.014, 2.74)

  // A little descending music box, initially just its first chime.
  if (i === size - 2) add('upgrades', [0, 0.29, 0.14, 0.48][turn], 'bell', low + 12, -0.45, 0.022, 1.95)
  if (i === back - 1 && !odd) add('upgrades', turn === 0 ? 0.39 : 0.62, 'bell', mid + 12, 0.37, 0.019, 1.74)
  if (i === 1 && turn === 0) add('upgrades', 0.8, 'celesta', high + 12, 0.52, 0.016, 1.72)
}
