import type { Tune } from './ecology.ts'

// A bar holds the bass and three upper chord tones, then the head of
// the tune in eighth notes. A zero (or the end of the bar) is a rest.
export type Chord = [number, number, number, number]
type Bar = [Chord, ...number[]]
const harmony: Record<string, Chord> = {
  F: [41, 57, 60, 65],
  F6: [41, 57, 62, 67],
  C: [48, 55, 60, 64],
  Am: [45, 57, 60, 64],
  Am7: [45, 55, 60, 64],
  Bb: [46, 53, 58, 62],
  Bb6: [46, 55, 62, 65],
  Dm: [50, 57, 62, 65],
  Gm: [43, 58, 62, 67],
  C7: [48, 58, 60, 64],
  G: [43, 55, 59, 62],
  Em: [40, 55, 59, 64],
  G6: [43, 59, 62, 64],
  Dm7: [50, 57, 60, 65],
  Csus: [48, 55, 60, 65],
  C6: [48, 57, 60, 64],
  D: [50, 57, 62, 66],
  Fmaj: [41, 57, 60, 64]
}
const { F, F6, C, Am, Am7, Bb, Bb6, Dm, Gm, C7, G, Em, G6, Dm7, Csus, C6, D, Fmaj } = harmony

// Tide Pool Waltz. A rising pickup leads to a lilting question in F,
// an answer a little further up, then a slower bridge.
const waltz: Bar[] = [
  [F, 0, 0, 69, 0, 72, 74],
  [Am7, 76, 0, 0, 72, 0, 69],
  [Bb, 70, 0, 74, 0, 0, 72],
  [C, 67, 0, 0, 0, 65, 67],
  [Dm, 69, 0, 72, 74, 77],
  [Am, 76, 0, 72, 0, 69],
  [Gm, 70, 0, 67, 0, 65, 62],
  [C7, 64, 0, 0, 0, 67],
  [F, 65, 0, 69, 0, 72, 74],
  [Am7, 76, 0, 79, 0, 0, 76],
  [Bb6, 74, 0, 77, 0, 0, 74],
  [F, 72, 0, 0, 0, 69, 67],
  [Gm, 70, 0, 0, 67, 74],
  [Csus, 72, 0, 70, 0, 67],
  [F6, 69, 0, 67, 0, 65],
  [F],
  [Bb, 62, 0, 65, 0, 70],
  [Am, 69, 0, 0, 0, 64],
  [Dm7, 65, 0, 0, 62, 60],
  [G, 59, 0, 0, 0, 62],
  [Bb6, 67, 0, 70, 0, 74],
  [F, 72, 0, 0, 0, 69],
  [Gm, 67, 0, 65, 62, 65],
  [C7, 64, 0, 0, 0, 67, 70],
  [F, 69, 0, 72, 0, 77, 79],
  [Am, 81, 0, 0, 76, 0, 72],
  [Dm7, 74, 0, 0, 77, 0, 74],
  [Am7, 72, 0, 0, 0, 69, 67],
  [Bb, 65, 0, 70, 0, 74],
  [C7, 72, 0, 67, 0, 64],
  [F, 65, 0, 0, 0, 60],
  [F6]
]

// Lantern Lullaby. A 6/8 rocking bass with a sparser melody in C.
// Leave a little room for the water at either end of each phrase.
const lullaby: Bar[] = [
  [C6],
  [Em, 0, 0, 67, 71, 0, 72],
  [Am, 76, 0, 0, 72],
  [Fmaj, 69],
  [C, 67, 0, 64, 0, 67],
  [G6, 62, 0, 0, 0, 64],
  [F, 65, 0, 0, 60],
  [G],
  [C, 64, 0, 0, 67, 0, 72],
  [G, 71, 0, 0, 67],
  [Am7, 69, 0, 0, 0, 72],
  [Em, 64],
  [Fmaj, 65, 0, 0, 69, 0, 72],
  [Dm7, 74, 0, 0, 69],
  [G6, 67, 0, 64, 0, 62],
  [C6, 60],
  [Am],
  [Em, 71, 0, 0, 64],
  [Fmaj, 72, 0, 0, 0, 69],
  [C, 67],
  [Dm7, 65, 0, 0, 62],
  [Am7, 64, 0, 0, 0, 60],
  [D, 62, 0, 66, 0, 69],
  [G, 67],
  [C6, 0, 0, 0, 67, 0, 72],
  [Em, 76, 0, 0, 71],
  [Am, 69, 0, 72, 0, 76],
  [Fmaj, 77, 0, 0, 0, 76],
  [C, 72, 0, 0, 67],
  [G6, 71, 0, 67, 0, 62],
  [C6, 64, 0, 0, 60],
  [C6]
]
// Under the Lily Pad. A D minor tune with little pairs of falling
// notes. The bridge lifts to F and the last chord lets the rain through.
const shower: Bar[] = [
  [Dm7, 0, 0, 0, 69, 0, 65],
  [Bb, 62, 0, 0, 65, 0, 62],
  [F, 60, 0, 0, 0, 0, 65],
  [Csus, 67, 0, 65, 64],
  [Dm7, 62, 0, 0, 69, 0, 72],
  [Am, 76, 0, 0, 72, 69],
  [Bb6, 67, 0, 0, 65, 0, 62],
  [Csus, 60],
  [Dm, 0, 0, 65, 69, 0, 65],
  [Am7, 64, 0, 0, 67, 65, 64],
  [Bb, 62, 0, 0, 0, 65],
  [Gm, 67, 0, 70, 74],
  [Fmaj, 72, 0, 69, 65],
  [C, 64, 0, 67, 72],
  [Bb6, 70, 0, 69, 67, 0, 65],
  [Dm7, 62],
  [F6, 65, 0, 69, 72],
  [C, 76, 0, 0, 72, 0, 67],
  [Gm, 70, 0, 0, 69, 0, 67],
  [Dm, 65, 0, 0, 62],
  [Fmaj, 60, 0, 64, 65, 69],
  [Bb, 70, 0, 0, 74, 0, 70],
  [Gm, 67, 0, 65, 0, 62],
  [Csus, 60],
  [Dm, 62, 0, 0, 69, 0, 65],
  [Am7, 64, 0, 0, 67, 0, 64],
  [Bb, 62, 0, 0, 65, 0, 62],
  [F6, 60, 0, 0, 57],
  [Gm, 58, 0, 62, 67],
  [Am, 69, 0, 0, 64],
  [Dm7, 62, 0, 0, 57],
  [Dm]
]

// Clouds over Cedar. A soft electric piano leans just behind the beat.
// Phrases start on an upbeat, then linger over the ninth of G.
const G9: Chord = [43, 59, 62, 69]
const C9: Chord = [48, 55, 62, 64]
const Em7: Chord = [40, 55, 59, 62]
const Bm7: Chord = [47, 54, 57, 62]
const Dsus: Chord = [50, 57, 62, 67]
const Gmaj: Chord = [43, 59, 62, 66]
const cedar: Bar[] = [
  [G9, 0, 71, 0, 74, 0, 0, 69],
  [Bm7, 66, 0, 0, 69, 0, 0, 0, 71],
  [C9, 72, 0, 0, 71, 0, 67, 0, 64],
  [Am7, 62, 0, 0, 0, 0, 0, 64, 66],
  [G6, 67, 0, 0, 71, 0, 0, 74],
  [Em7, 76, 0, 74, 0, 0, 71],
  [C9, 0, 67, 0, 64, 0, 0, 62],
  [Dsus, 0, 0, 0, 0, 69, 0, 67, 66],
  [G9, 0, 71, 0, 74, 0, 0, 79],
  [Bm7, 78, 0, 0, 74, 0, 0, 71],
  [C9, 76, 0, 0, 74, 0, 71, 0, 67],
  [D, 69, 0, 0, 0, 0, 62, 0, 66],
  [Em7, 67, 0, 0, 71, 0, 0, 69],
  [C, 0, 64, 0, 67, 0, 0, 64],
  [Am7, 62, 0, 60, 0, 0, 59, 0, 57],
  [G9, 55],
  [C9, 0, 0, 0, 64, 0, 67, 71],
  [D, 69, 0, 0, 0, 0, 66, 0, 62],
  [Bm7, 59, 0, 0, 62, 0, 0, 66],
  [Em7, 0, 67, 0, 0, 0, 64],
  [Am7, 60, 0, 0, 0, 64, 0, 0, 67],
  [Bm7, 66, 0, 0, 69, 0, 0, 71],
  [C9, 72, 0, 74, 0, 0, 76, 0, 79],
  [D, 78, 0, 0, 0, 0, 74],
  [G9, 0, 71, 0, 74, 0, 0, 69],
  [Bm7, 66, 0, 0, 69, 0, 0, 0, 71],
  [C9, 72, 0, 0, 71, 0, 67, 0, 64],
  [Em7, 62, 0, 0, 0, 0, 0, 64, 66],
  [Am7, 67, 0, 0, 64, 0, 0, 60],
  [D, 0, 62, 0, 66, 0, 0, 69],
  [Gmaj, 67, 0, 0, 0, 0, 0, 62],
  [G9]
]

// Shelter in the Reeds. Slow five-beat measures, grouped three plus two.
// An E minor reed call over a low drone. The middle opens out into G.
const Em9: Chord = [40, 55, 59, 66]
const Bsus: Chord = [47, 54, 59, 64]
const Cmaj: Chord = [48, 55, 59, 64]
const Asus: Chord = [45, 55, 59, 64]
const reeds: Bar[] = [
  [Em9, 64, 0, 0, 0, 67, 0, 71, 0, 0, 69],
  [Cmaj, 67, 0, 0, 0, 0, 0, 64],
  [Am7, 0, 0, 60, 0, 62, 0, 64, 0, 0, 67],
  [Bsus, 66, 0, 0, 0, 0, 0, 59],
  [Em7, 64, 0, 0, 0, 67, 0, 71, 0, 74],
  [D, 0, 0, 69, 0, 66, 0, 62],
  [Cmaj, 60, 0, 0, 0, 0, 62, 64],
  [Em, 59],
  [Em9, 0, 0, 64, 0, 67, 0, 71, 0, 0, 69],
  [Gmaj, 67, 0, 0, 0, 0, 0, 74, 0, 0, 71],
  [Am7, 72, 0, 0, 0, 69, 0, 67, 0, 64],
  [Cmaj, 0, 0, 0, 0, 0, 0, 60],
  [Asus, 59, 0, 0, 0, 60, 0, 64],
  [D, 66, 0, 0, 0, 69, 0, 62],
  [Em7, 64, 0, 0, 0, 0, 0, 59, 0, 55],
  [Em],
  [G, 59, 0, 0, 0, 62, 0, 67, 0, 69],
  [D, 66, 0, 0, 0, 0, 0, 62],
  [Em7, 64, 0, 0, 0, 0, 67, 71, 0, 74],
  [Cmaj, 76, 0, 0, 0, 0, 0, 72],
  [G9, 71, 0, 0, 0, 69, 0, 67],
  [Am7, 64, 0, 0, 0, 0, 0, 60, 0, 64],
  [Bsus, 66, 0, 0, 0, 64, 0, 59],
  [Bm7],
  [Em9, 64, 0, 0, 0, 67, 0, 71, 0, 0, 69],
  [Cmaj, 67, 0, 0, 0, 0, 0, 64],
  [Am7, 0, 0, 60, 0, 62, 0, 64, 0, 0, 67],
  [Dsus, 62, 0, 0, 0, 0, 0, 57],
  [Cmaj, 55, 0, 0, 0, 59, 0, 60, 0, 62],
  [Bm7, 59, 0, 0, 0, 62, 0, 66],
  [Em, 64, 0, 0, 0, 0, 0, 59],
  [Em9]
]

export const titles: Record<Tune, string> = {
  Day: 'Tide Pool Waltz',
  Cloudy: 'Clouds over Cedar',
  Rain: 'Under the Lily Pad',
  Storm: 'Shelter in the Reeds',
  Night: 'Lantern Lullaby'
}
export const scores: Record<Tune, Bar[]> = {
  Day: waltz,
  Cloudy: cedar,
  Rain: shower,
  Storm: reeds,
  Night: lullaby
}
export const beat: Record<Tune, number> = {
  Day: 60 / 148,
  Cloudy: 60 / 136,
  Rain: 60 / 139,
  Storm: 60 / 156,
  Night: 60 / 127
}
export const meter: Record<Tune, number> = { Day: 6, Cloudy: 8, Rain: 6, Storm: 10, Night: 6 }
// Fish songs and the glass harp both use the same eight resonant pitches.
export const scales: Record<Tune, number[]> = {
  Day: [60, 62, 65, 67, 69, 72, 74, 77],
  Cloudy: [59, 62, 64, 67, 69, 71, 74, 76],
  Rain: [57, 60, 62, 65, 67, 69, 72, 74],
  Storm: [55, 57, 59, 62, 64, 67, 69, 71],
  Night: [55, 57, 60, 62, 64, 67, 69, 72]
}
