import { cueLength, notes, priority, type Accent, type Note, type Voice } from './orchestration.ts'
import type { Music, Tune, Weather } from './ecology.ts'
import { duration, playNotes, type Lullaby } from './lullaby.ts'
import { beat, meter, scales, scores } from './scores.ts'
import type { Cue, ScoreScene } from './score-events.ts'

export { notes, type Note } from './orchestration.ts'
export { beat, meter, scores, titles } from './scores.ts'
export type { Tune } from './ecology.ts'

export function selectTune(mode: Music, night: number, rain: number, sky?: Weather): Tune | null {
  if (mode === 'Off' || mode === 'Fish') return null
  if (mode !== 'Adaptive') return mode
  // Use the actual front even as the visual rain eases in or out.
  if (sky === 'Storm' || sky === 'Rain') return sky
  if (!sky && rain > 0.26) return 'Rain'
  if (night > 0.49) return 'Night'
  return sky === 'Cloudy' ? 'Cloudy' : 'Day'
}
export function glassKey(x: number, tune: Tune) {
  const key = Math.min(7, Math.max(0, Math.floor(x * 8)))
  return { pitch: scales[tune][key], pan: (key - 3.5) * 0.16 }
}

// Short, rounded spectra leave room for the shore sounds. Long notes
// breathe and fall away slowly. Keys have a separate, brief tine strike.
const spectra: Record<Voice, number[]> = {
  bell: [0, 1, 0.14, 0.16, 0.035, 0.057, 0, 0.033],
  keys: [0, 1, 0.25, 0.08, 0.01, 0.036],
  bass: [0, 1, 0.12, 0.055],
  harp: [0, 1, 0.047, -0.12, 0, 0.041, 0, -0.021],
  pad: [0, 1, 0.18, 0.08, 0.035, 0.02],
  flute: [0, 1, 0.088, 0.028, 0.01],
  reed: [0, 1, 0.062, 0.249, 0.034, 0.085, 0, 0.025]
}
const attack: Record<Voice, number> = {
  bell: 0.015,
  keys: 0.009,
  bass: 0.045,
  harp: 0.008,
  pad: 0.38,
  flute: 0.105,
  reed: 0.123
}
const gain: Record<Tune, number> = { Day: 2.04, Cloudy: 2.18, Rain: 2.35, Storm: 1.54, Night: 2.41 }

export class MusicBox {
  private ctx: BaseAudioContext
  private waves: Record<Voice, PeriodicWave>
  private mix: GainNode
  private tone: BiquadFilterNode
  private section?: GainNode
  private next = 0
  private step = 0
  private tune: Tune | null = null
  private outgoing?: { tune: Tune; until: number; pulse: number; pass: number }
  private positions = new Map<Tune, number>()
  private singer = -1
  private marks: { beat: number; at: number }[] = []
  private choice: Music = 'Off'
  private accent?: Accent
  private notice?: { cue: Cue; from: number; until: number }
  private pulse = 0
  private seed = 0

  constructor(ctx: BaseAudioContext, bus: AudioNode, take?: { tune: Tune; pass: number }) {
    this.ctx = ctx
    if (take) this.positions.set(take.tune, take.pass * scores[take.tune].length * meter[take.tune])
    this.waves = Object.fromEntries(
      Object.entries(spectra).map(([name, v]) => [
        name,
        ctx.createPeriodicWave(new Float32Array(v.length), new Float32Array(v))
      ])
    ) as Record<Voice, PeriodicWave>
    this.mix = ctx.createGain()
    this.mix.gain.value = 0
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.frequency.value = 3360
    this.tone.Q.value = 0.11
    this.mix.connect(this.tone).connect(bus)
    for (const [time, level, side] of [
      [0.302, 0.112, -0.35],
      [0.472, 0.062, 0.42]
    ]) {
      const echo = ctx.createDelay(1),
        tap = ctx.createGain(),
        pan = ctx.createStereoPanner()
      pan.pan.value = side
      echo.delayTime.value = time
      tap.gain.value = level
      this.tone.connect(echo).connect(tap).connect(pan).connect(bus)
    }
  }
  private voice(when: number, note: Note) {
    const ctx = this.ctx,
      start = when + (note.delay ?? 0)
    const { duration: life, volume, voice } = note
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      pan = ctx.createStereoPanner()
    osc.setPeriodicWave(this.waves[voice])
    const freq = 440 * 2 ** ((note.pitch - 69) / 12)
    osc.frequency.value = freq
    pan.pan.value = note.pan
    const held = voice === 'flute' || voice === 'pad' || voice === 'reed'
    if (held) {
      // Slow pitch drift of a few cents, with no extra long-lived LFO.
      const cents = voice === 'pad' ? 4 : 7
      for (let i = 0; i * 0.19 < life; i++)
        osc.detune.linearRampToValueAtTime(cents * Math.sin(i * 2.36 + note.pitch), start + i * 0.19)
    }
    const hit = Math.min(attack[voice], life * 0.24)
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(volume, start + hit)
    amp.gain.exponentialRampToValueAtTime(volume * (held ? 0.69 : 0.29), start + life * (held ? 0.55 : 0.34))
    amp.gain.exponentialRampToValueAtTime(0.00001, start + life)
    osc.connect(amp).connect(pan).connect(this.section!)
    osc.start(start)
    osc.stop(start + life + 0.02)
    if (voice === 'keys') {
      const tine = ctx.createOscillator(),
        damp = ctx.createGain()
      tine.frequency.value = freq * 3.015
      damp.gain.setValueAtTime(0, start)
      damp.gain.linearRampToValueAtTime(volume * 0.17, start + 0.006)
      damp.gain.exponentialRampToValueAtTime(0.00001, start + 0.31)
      tine.connect(damp).connect(pan)
      tine.start(start)
      tine.stop(start + 0.32)
    }
  }
  private change(tune: Tune | null, at: number, onBar = false) {
    // Keep the glass harp, sleeve and beat indicator on the audible
    // downbeat. The new voices can already be queued half a second ahead.
    this.outgoing =
      onBar && this.tune ? { tune: this.tune, until: at, pulse: this.pulse, pass: this.pass } : undefined
    // Give the outgoing voices their own release, including any notes
    // scheduled ahead. The next visit picks up at a fresh four-bar phrase.
    if (this.tune) {
      const phrase = meter[this.tune] * 4
      this.positions.set(this.tune, Math.ceil(this.step / phrase) * phrase)
    }
    if (this.section) {
      this.section.gain.cancelScheduledValues(at)
      this.section.gain.setTargetAtTime(0, at, 0.19)
    }
    this.section = this.ctx.createGain()
    this.section.connect(this.mix)
    const level = tune ? gain[tune] : 2.05
    this.section.gain.value = level * 0.33
    this.section.gain.setTargetAtTime(level, at, 0.12)
    this.tune = tune
    this.step = tune ? (this.positions.get(tune) ?? 0) : 0
    this.next = at
    this.marks = []
    this.pulse = at
  }
  private get tail() {
    if (this.outgoing && this.ctx.currentTime < this.outgoing.until) return this.outgoing
  }
  get playing() {
    return this.tail?.tune ?? this.tune
  }
  get event() {
    const now = this.ctx.currentTime
    if (this.notice && this.notice.from <= now && now < this.notice.until) return this.notice.cue
  }
  get pass() {
    const tail = this.tail
    if (tail) return tail.pass
    return this.tune
      ? Math.floor(Math.max(0, this.step - 1) / (scores[this.tune].length * meter[this.tune]))
      : 0
  }
  get phase() {
    const tune = this.playing
    return tune ? Math.max(0, (this.ctx.currentTime - (this.tail?.pulse ?? this.pulse)) / beat[tune]) : 0
  }
  get cursor() {
    const now = this.ctx.currentTime
    while (this.marks.length > 1 && this.marks[1].at <= now) this.marks.shift()
    return this.marks[0]?.at <= now ? this.marks[0].beat : -1
  }
  stop() {
    if (this.choice === 'Off') return
    this.mix.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06)
    this.outgoing = undefined
    this.choice = 'Off'
    this.tune = null
    this.singer = -1
    this.marks = []
    this.accent = this.notice = undefined
  }
  // Schedule only a short window on the audio clock. Late frames skip
  // overdue notes instead of playing a burst on return to the aquarium.
  update(
    mode: Music,
    night: number,
    rain: number,
    lookAhead = 0.57,
    volume = 0.7,
    custom?: Lullaby,
    singer = 0,
    scene: ScoreScene = {}
  ) {
    const now = this.ctx.currentTime
    if (mode === 'Fish' && custom) {
      if (this.choice !== 'Fish' || this.singer !== singer) {
        this.change(null, now + 0.03)
        this.singer = singer
        this.accent = this.notice = undefined
      }
      this.choice = 'Fish'
      this.mix.gain.setTargetAtTime(volume / 0.7, now, 0.21)
      this.tone.frequency.setTargetAtTime(3000 - 800 * night, now, 0.53)
      void this.cursor
      if (this.next < now) this.next = now + 0.02
      while (this.next < now + lookAhead) {
        if (volume > 0) for (const note of playNotes(custom, this.step)) this.voice(this.next, note)
        this.marks.push({ at: this.next, beat: this.step % 32 })
        this.next += duration(custom)
        this.step++
      }
      return
    }
    const song = selectTune(mode, night, rain, scene.sky)
    if (!song) {
      this.stop()
      return
    }
    if (!this.tune || (mode !== this.choice && this.tune !== song)) {
      this.change(song, now + 0.04)
      this.singer = -1
      this.accent = this.notice = undefined
    }
    this.choice = mode
    if (this.next < now) {
      if (now - this.next > 1) this.accent = this.notice = undefined
      this.next = now + 0.02
      this.pulse = this.next
    }
    if (!volume) this.accent = this.notice = undefined
    else if (scene.cue && (!this.accent || priority[scene.cue.kind] > priority[this.accent.cue.kind])) {
      this.accent = { cue: scene.cue, step: 0 }
      this.notice = {
        cue: scene.cue,
        from: this.next,
        until: this.next + 5
      }
    }
    this.tone.frequency.setTargetAtTime(3520 - 1190 * night - 440 * rain - 480 * (scene.cloud ?? 0), now, 0.71)
    while (this.next < now + lookAhead) {
      let part: Tune = this.tune ?? song
      if (part !== song && this.step % meter[part] === 0) {
        this.change(song, this.next, true)
        part = song
      }
      if (this.step % meter[part] === 0) this.seed = scene.seed ?? 0
      if (volume > 0) {
        const room = { ...scene, rain, night, seed: this.seed }
        for (const note of notes(part, this.step, room, this.accent)) this.voice(this.next, note)
      }
      if (this.accent && this.notice) {
        this.notice.until = Math.max(this.notice.until, this.next + beat[part])
        if (++this.accent.step >= cueLength(this.accent.cue)) this.accent = undefined
      }
      this.step++
      this.next += beat[part]
    }
    this.mix.gain.setTargetAtTime(((1 + rain * 0.074) * volume) / 0.7, now, 0.22)
  }
}
