import { duration, playNotes } from './lullaby.ts'
import type { Lullaby } from './lullaby.ts'
import type { Music } from './ecology.ts'

// Original six-eighth-note measures. Each has a bass note, a three-note
// voicing and up to six melody attacks. Empty beats let the bells decay.
type Chord = [number, number, number, number]
type Bar = [Chord, ...number[]]
export type Tune = 'Day' | 'Night' | 'Rain'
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
export const scores: Record<Tune, Bar[]> = { Day: waltz, Night: lullaby, Rain: shower }
export const beat: Record<Tune, number> = { Day: 60 / 148, Night: 60 / 127, Rain: 60 / 139 }
export function selectTune(mode: Music, night: number, rain: number): Tune | null {
  if (mode === 'Off' || mode === 'Fish') return null
  if (mode !== 'Adaptive') return mode
  return rain > 0.26 ? 'Rain' : night > 0.49 ? 'Night' : 'Day'
}
// A pentatonic scale shares notes with each piece. It also works
// unaccompanied if the music box is off.
const scales: Record<Tune, number[]> = {
  Rain: [57, 60, 62, 65, 67, 69, 72, 74],
  Day: [60, 62, 65, 67, 69, 72, 74, 77],
  Night: [55, 57, 60, 62, 64, 67, 69, 72]
}
export function glassKey(x: number, tune: Tune) {
  const key = Math.min(7, Math.max(0, Math.floor(x * 8)))
  return { pitch: scales[tune][key], pan: (key - 3.5) * 0.16 }
}
type Voice = 'flute' | 'bass' | 'harp' | 'bell'
export type Note = { pitch: number; voice: Voice; volume: number; pan: number; duration: number }
export function notes(tune: Tune, step: number) {
  const score = scores[tune]
  const cycle = Math.floor(step / (6 * score.length))
  const bar = Math.floor(step / 6) % score.length
  const i = step % 6
  const [chord, ...song] = score[bar]
  const day = tune === 'Day',
    rain = tune === 'Rain'
  const notes: Note[] = []
  const pluck = (pitch: number, v: number, p: number) =>
    notes.push({ pitch, voice: 'harp', volume: v, pan: p, duration: day ? 1.09 : 1.87 })
  if (i === 0)
    notes.push({
      pitch: chord[0],
      voice: 'bass',
      volume: day ? 0.052 : 0.042,
      pan: -0.08,
      duration: day ? 1.65 : 2.17
    })
  if (day) {
    // Invert the chord every other pass.
    if (i === 2 || i === 4) {
      pluck(chord[i === 2 ? 1 : 2], i === 2 ? 0.027 : 0.022, i === 2 ? -0.32 : 0.28)
      if ((bar + cycle) % 3 !== 1) pluck(chord[3] - (cycle % 2 ? 12 : 0), 0.018, i === 2 ? 0.31 : -0.32)
    }
  } else if (rain) {
    if (i === 0 || i === 2 || i === 5) {
      const offset = i === 0 ? 1 : i === 2 ? 2 : 3
      if (i !== 5 || !song[i]) pluck(chord[offset], i === 5 ? 0.012 : 0.021, (offset - 2) * 0.29)
    }
  } else if (i === 1 || i === 3 || (i === 4 && (bar + cycle) % 3)) {
    pluck(chord[i === 3 ? 3 : i === 4 ? 2 : 1], i === 3 ? 0.026 : 0.021, (i - 2) * 0.22)
  }
  const melody = song[i]
  if (melody)
    notes.push({
      pitch: melody,
      voice: 'bell',
      volume: day ? 0.051 : rain ? 0.042 : 0.039,
      pan: 0.14 * Math.sin(bar * 0.77),
      duration: day ? 1.3 : rain ? 1.84 : 2.3
    })
  // A quiet answering figure leaves space for the melody on alternate loops.
  if (cycle % 2 === 1 && bar % 4 === 3 && i === 4 && !melody) pluck(chord[2] + 12, 0.018, 0.43)
  return notes
}

export class MusicBox {
  private ctx: BaseAudioContext
  private bell: PeriodicWave
  private mix: GainNode
  private tone: BiquadFilterNode
  private next = 0
  private step = 0
  private tune: Tune | null = null
  private singer = -1
  private marks: { beat: number; at: number }[] = []
  private choice: Music = 'Off'
  constructor(ctx: BaseAudioContext, bus: AudioNode) {
    this.ctx = ctx
    // A rounded chip lead. Preserve the odd harmonics without piercing
    // square-wave edges when the aquarium is left on for hours.
    this.bell = ctx.createPeriodicWave(
      new Float32Array(8),
      new Float32Array([0, 1, 0.14, 0.16, 0.035, 0.057, 0, 0.033])
    )
    this.mix = ctx.createGain()
    this.mix.gain.value = 0
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.frequency.value = 3360
    this.tone.Q.value = 0.11
    this.mix.connect(this.tone).connect(bus)
    const echo = ctx.createDelay(1),
      tap = ctx.createGain(),
      pan = ctx.createStereoPanner()
    pan.pan.value = -0.2
    echo.delayTime.value = 0.302
    tap.gain.value = 0.12
    this.tone.connect(echo).connect(tap).connect(pan).connect(bus)
  }
  private voice(start: number, note: Note, night: boolean) {
    const ctx = this.ctx
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      pan = ctx.createStereoPanner()
    if (note.voice === 'bell') osc.setPeriodicWave(this.bell)
    else osc.type = note.voice === 'harp' && !night ? 'triangle' : 'sine'
    osc.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12)
    pan.pan.value = note.pan
    const hit =
      note.voice === 'flute' ? 0.094 : note.voice === 'bass' ? 0.043 : note.voice === 'bell' ? 0.016 : 0.009
    const decay = note.duration
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(note.volume, start + hit)
    amp.gain.exponentialRampToValueAtTime(
      note.volume * (note.voice === 'flute' ? 0.68 : 0.32),
      start + decay * 0.36
    )
    amp.gain.exponentialRampToValueAtTime(0.00001, start + decay)
    osc.connect(amp).connect(pan).connect(this.mix)
    osc.start(start)
    osc.stop(start + decay + 0.02)
  }
  // Schedule a fraction of a second ahead on the audio clock. Never play
  // through a backlog if the browser was backgrounded or frames were lost.
  get playing() {
    return this.tune
  }
  // The cursor follows the bridge to the audio clock, independent of
  // both the animation frame rate and the music scheduler's lead time.
  get cursor() {
    const now = this.ctx.currentTime
    while (this.marks.length > 1 && this.marks[1].at <= now) this.marks.shift()
    return this.marks[0]?.at <= now ? this.marks[0].beat : -1
  }
  update(
    mode: Music,
    night: number,
    rain: number,
    lookAhead = 0.57,
    volume = 0.7,
    custom?: Lullaby,
    singer = 0
  ) {
    const now = this.ctx.currentTime
    if (mode === 'Fish' && custom) {
      if (this.choice !== 'Fish' || this.singer !== singer) {
        this.tune = null
        this.singer = singer
        this.step = 0
        this.marks = []
        this.next = Math.max(this.next, now + 0.03)
      }
      this.choice = 'Fish'
      this.mix.gain.setTargetAtTime((2.05 * volume) / 0.7, now, 0.21)
      this.tone.frequency.setTargetAtTime(3000 - 800 * night, now, 0.53)
      // Also discard expired marks when the song editor is closed.
      void this.cursor
      if (this.next < now) this.next = now + 0.02
      while (this.next < now + lookAhead) {
        const start = this.next
        for (const note of playNotes(custom, this.step)) this.voice(start, note, false)
        this.marks.push({ at: start, beat: this.step % 32 })
        this.next += duration(custom)
        this.step++
      }
      return
    }
    if (this.choice === 'Fish') this.marks = []
    const song = selectTune(mode, night, rain)
    if (!song) {
      if (this.choice !== 'Off') this.mix.gain.setTargetAtTime(0, now, 0.085)
      this.choice = 'Off'
      this.tune = null
      return
    }
    if (!this.tune || (mode !== this.choice && this.tune !== song)) {
      this.tune = song
      this.step = 0
      this.next = Math.max(this.next, now + 0.04)
    }
    this.choice = mode
    this.mix.gain.setTargetAtTime(
      (((this.tune === 'Night' ? 2.48 : this.tune === 'Rain' ? 2.33 : 2.0) + rain * 0.19) * volume) / 0.7,
      now,
      0.22
    )
    this.tone.frequency.setTargetAtTime(3340 - 1340 * night - 480 * rain, now, 0.71)
    if (this.next < now) this.next = now + 0.02
    while (this.next < now + lookAhead) {
      if (this.tune !== song && this.step % 6 === 0) {
        this.tune = song
        this.step = 0
      }
      const part = this.tune
      const events = notes(part, this.step)
      for (const note of events) this.voice(this.next, note, part === 'Night')
      this.step++
      this.next += beat[part]
    }
  }
}
