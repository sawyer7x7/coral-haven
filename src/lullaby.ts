import type { Genome, Profile } from './genetics.ts'
import type { Note } from './music.ts'

// Two bars for each side of the five inherited cards. All variations
// stay on one pentatonic scale so a handmade melody can share the backing.
export type Lullaby = { line: string; tempo: number; voice: number }
export const rowNames = ['Rest', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5']
export const pitches = [0, 60, 62, 64, 67, 69, 72, 74, 76]
export const tempos = [60, 72, 84] as const
export const voices = ['Bell', 'Harp', 'Flute'] as const
export function validSong(value: Lullaby) {
  return (
    !!value &&
    typeof value.line === 'string' &&
    value.line.length === 32 &&
    /^[0-8]+$/.test(value.line) &&
    tempos.some((v) => v === value.tempo) &&
    Number.isInteger(value.voice) &&
    value.voice >= 0 &&
    value.voice < voices.length
  )
}
// Each color picks three fixed notes. Natural colors differ by species,
// while inherited pigments sound familiar across the whole album.
const colors = ['', '354', '634', '245', '573', '435', '463', '687']
const natural = [
  '345',
  '465',
  '543',
  '134',
  '658',
  '456',
  '346',
  '678',
  '423',
  '321',
  '757',
  '553',
  '835',
  '332',
  '365',
  '224',
  '468',
  '873',
  '532'
]
const rhythms = ['0100', '1010', '1001', '0001', '0101']
const cadences = ['34321', '56543', '24203', '35204']
const accents = ['23', '01', '45', '03', '34', '54']
const chiming = '0456738'
export function phrase(kind: number, g: Genome, side: 0 | 1) {
  const motif = colors[g.color[side]] || natural[kind],
    mask = rhythms[g.pattern[side]]
  const pickup = accents[g.nature[side]]
  const extra = (i: number, key: number) => (mask[i] === '1' ? motif[key] : '0')
  // The four gaps between color notes spell out the rhythm. The tail
  // gives a cadence and a glow adds a high chime just before the close.
  return (
    motif[0] +
    extra(0, 1) +
    extra(1, 2) +
    motif[1] +
    extra(2, 2) +
    extra(3, 0) +
    motif[2] +
    pickup[0] +
    cadences[g.tail[side]] +
    chiming[g.glow[side]] +
    pickup[1] +
    '0'
  )
}
export function bornSong(kind: number, g: Genome): Lullaby {
  const nature = g.nature[0]
  return {
    line: phrase(kind, g, 0) + phrase(kind, g, 1),
    tempo: [72, 60, 84, 60, 72, 84][nature],
    voice: [0, 2, 1, 1, 2, 0][nature]
  }
}
export function songFor(f: { kind: number; profile: Profile }) {
  return f.profile.song ?? bornSong(f.kind, f.profile.genes)
}
export const duration = (song: Lullaby) => 30 / song.tempo
const chords = [
  [48, 55, 64, 67],
  [45, 52, 60, 64],
  [41, 48, 57, 60],
  [43, 50, 62, 67]
]
export function playNotes(song: Lullaby, step: number): Note[] {
  const beat = duration(song),
    at = step % 32,
    quarter = at % 8
  const pitch = pitches[+song.line[at]],
    chord = chords[Math.floor(at / 8)]
  const output: Note[] = []
  if (pitch) {
    const gap = song.line[(at + 1) % 32] === '0'
    const soft = song.voice === 2
    output.push({
      pitch,
      voice: song.voice === 0 ? 'bell' : soft ? 'flute' : 'harp',
      volume: (soft ? 0.052 : song.voice === 1 ? 0.06 : 0.042) * (quarter % 2 ? 0.84 : 1),
      pan: 0.13 * Math.sin(step * 0.31),
      duration: beat * (gap ? 4.5 : 2.85)
    })
  }
  if (quarter === 0)
    output.push({ pitch: chord[0], voice: 'bass', volume: 0.044, pan: -0.06, duration: beat * 6.3 })
  if (quarter === 2 || quarter === 4 || quarter === 7) {
    const j = quarter === 2 ? 1 : quarter === 4 ? 2 : 3
    output.push({
      pitch: chord[j],
      voice: 'harp',
      volume: j === 3 ? 0.0105 : 0.018,
      pan: j === 2 ? 0.24 : -0.32,
      duration: beat * 3.15
    })
  }
  if (step % 64 >= 32 && quarter === 5 && !pitch) {
    output.push({ pitch: chord[2] + 12, voice: 'bell', volume: 0.012, pan: 0.41, duration: beat * 4 })
  }
  return output
}
