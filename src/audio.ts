import { bankCall, playBankCall } from './lakesound.ts'
import { songFor, pitches } from './lullaby.ts'
import { MusicBox, glassKey } from './music.ts'
import { ScoreListener, type ScoreScene } from './score-events.ts'
import type { Fish, Tank } from './tank.ts'
import { clamp } from './math.ts'

// All ambience is synthesised locally. Separate low-pass noise beds let rain,
// distant surf and individual bubbles fade in and out without restarting.
export class ReefAudio {
  private ctx?: AudioContext
  private master?: GainNode
  private music?: MusicBox
  private listener = new ScoreListener()
  private performance?: ScoreScene
  private water?: GainNode
  private surf?: GainNode
  private rain?: GainNode
  private swell?: BiquadFilterNode
  private rumble?: GainNode
  private lastThunder = 0
  private lastBubble = 0
  private nextCall = 3.5
  private lastNote = -1
  private lastFeed = -10
  private noise(ctx: AudioContext, hz: number, volume: number) {
    const length = ctx.sampleRate * 8
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let i = 0; i < 2; i++) {
      const data = buffer.getChannelData(i)
      for (let j = 0; j < data.length; j++) data[j] = 2 * Math.random() - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = hz
    filter.Q.value = 0.28
    const low = ctx.createBiquadFilter()
    low.type = 'highpass'
    low.frequency.value = 38
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(filter).connect(low).connect(gain).connect(this.water!)
    source.start()
    return { gain, filter }
  }
  private bubble(start: number, freq: number, gain: number) {
    const ctx = this.ctx!
    const tone = ctx.createOscillator(),
      env = ctx.createGain(),
      pan = ctx.createStereoPanner()
    pan.pan.value = Math.random() * 1.64 - 0.82
    tone.frequency.setValueAtTime(freq, start)
    tone.frequency.exponentialRampToValueAtTime(freq * 1.63, start + 0.052)
    tone.frequency.exponentialRampToValueAtTime(freq * 1.8, start + 0.127)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(gain, start + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.164)
    tone.connect(env).connect(pan).connect(this.water!)
    tone.start(start)
    tone.stop(start + 0.18)
  }
  async enable(volume: number, ambience = 0.47) {
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.master = ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(ctx.destination)
      this.water = ctx.createGain()
      this.water.gain.value = clamp(ambience)
      this.water.connect(this.master)
      this.music = new MusicBox(ctx, this.master)
      const ocean = this.noise(ctx, 460, 0.54)
      this.surf = ocean.gain
      this.swell = ocean.filter
      this.rain = this.noise(ctx, 2700, 0).gain
      this.rumble = this.noise(ctx, 110, 0).gain
    }
    await this.ctx.resume()
    this.master!.gain.setTargetAtTime(clamp(volume), this.ctx.currentTime, 0.23)
  }
  get active() {
    return this.ctx?.state === 'running'
  }
  get cursor() {
    return this.active ? (this.music?.cursor ?? -1) : -1
  }
  get soundtrack() {
    if (!this.active || !this.music?.playing) return
    return {
      tune: this.music.playing,
      ensemble: this.music.ensemble,
      phase: this.music.phase,
      event: this.music.event,
      pass: this.music.pass,
      duet: !!this.performance?.duet,
      egg: !!this.performance?.egg
    }
  }
  pluck(u: number, night: number, pitch?: number) {
    const ctx = this.ctx
    if (!ctx || !this.master || ctx.currentTime - this.lastNote < 0.028) return false
    const note = glassKey(u, this.music?.playing ?? (night > 0.49 ? 'Night' : 'Day'))
    const key = this.cursor >= 0 ? pitches[1 + Math.floor(clamp(u, 0, 0.999) * 8)] : note.pitch
    const f = 440 * 2 ** (((pitch ?? key) - 69) / 12)
    const start = ctx.currentTime + 0.004
    this.lastNote = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = note.pan
    pan.connect(this.master)
    // Damped overtones at non-integral frequencies give the quick,
    // bright attack of a struck glass. The fundamental rings longer.
    for (const [partial, gain, life] of [
      [1, 0.076, 1.6],
      [2.02, 0.023, 0.68],
      [3.97, 0.007, 0.18]
    ]) {
      const note = ctx.createOscillator(),
        env = ctx.createGain()
      note.frequency.value = f * partial
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(gain, start + 0.01)
      env.gain.exponentialRampToValueAtTime(gain * 0.31, start + 0.13)
      env.gain.exponentialRampToValueAtTime(0.00001, start + life)
      note.connect(env).connect(pan)
      note.start(start)
      note.stop(start + life + 0.016)
    }
    return true
  }
  // The little desk music box borrows four notes from the framed fish.
  windUp(f: Fish) {
    if (!this.active) return
    const ctx = this.ctx!
    const song = songFor(f)
    const line = song.line.replaceAll('0', '').slice(0, 4)
    for (let i = 0; i < line.length; i++) {
      const start = ctx.currentTime + (15 / song.tempo) * i
      const tone = ctx.createOscillator(),
        env = ctx.createGain()
      tone.frequency.value = 440 * 2 ** ((pitches[+line[i]] + 12 - 69) / 12)
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(0.045, start + 0.008)
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.8)
      tone.connect(env).connect(this.master!)
      tone.start(start)
      tone.stop(start + 0.82)
    }
  }
  chirp() {
    if (!this.active) return
    const ctx = this.ctx!
    const notes = [659.25, 880, 1108.73]
    for (const [i, freq] of notes.entries()) {
      const start = ctx.currentTime + 0.061 * i
      const note = ctx.createOscillator(),
        env = ctx.createGain()
      note.type = 'triangle'
      note.frequency.value = freq
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(0.03, start + 0.004)
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.13)
      note.connect(env).connect(this.master!)
      note.start(start)
      note.stop(start + 0.14)
    }
  }
  menu() {
    if (!this.active) return
    const ctx = this.ctx!,
      start = ctx.currentTime
    const note = ctx.createOscillator(),
      env = ctx.createGain()
    note.type = 'triangle'
    note.frequency.setValueAtTime(587, start)
    note.frequency.setValueAtTime(880, start + 0.039)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(0.032, start + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.15)
    note.connect(env).connect(this.master!)
    note.start(start)
    note.stop(start + 0.16)
  }
  dispose() {
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close()
  }
  quiet() {
    this.listener.reset()
    this.music?.stop()
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.038)
  }
  suspend() {
    this.quiet()
    if (this.active) void this.ctx?.suspend()
  }
  update(tank: Tank, activeElsewhere = false, fade = 1, subject?: Fish, home?: number) {
    const { eco } = tank,
      ctx = this.ctx
    if (!ctx || !this.active) return
    const now = ctx.currentTime
    if (!eco.prefs.sound || (document.hidden && !activeElsewhere)) {
      this.listener.reset()
      if (this.master!.gain.value < 0.0001) void ctx.suspend()
      return
    }
    const { melody, tourSongs } = eco.prefs
    const visiting = tourSongs && subject
    const music = visiting ? 'Fish' : eco.prefs.music,
      singer = visiting ? visiting.id : eco.prefs.singer
    const f = tank.roster[singer]
    if (music !== 'Off' && music !== 'Fish') {
      this.performance = this.listener.read(tank, home)
      // A zero slider keeps the home and beat but never queues missed events.
      if (!melody || !fade) {
        this.performance.cue = undefined
        this.listener.reset()
      }
    } else {
      this.performance = undefined
      this.listener.reset()
    }
    this.music?.update(
      music,
      eco.night,
      eco.rain,
      0.57,
      melody,
      music === 'Fish' && f ? songFor(f) : undefined,
      singer,
      this.performance ?? { sky: eco.sky }
    )
    this.master!.gain.setTargetAtTime(eco.prefs.volume * fade, now, 0.1)
    this.surf!.gain.setTargetAtTime(0.49 + 0.18 * eco.wind + 0.065 * Math.sin(now * 0.77), now, 0.32)
    this.swell!.frequency.setTargetAtTime(
      315 + eco.wind * 270 + 74 * Math.sin(now * 0.62) + 50 * Math.sin(now * 0.41),
      now,
      0.53
    )
    this.water!.gain.setTargetAtTime(eco.prefs.ambience, now, 0.17)
    this.rain!.gain.setTargetAtTime(0.138 * eco.rain, now, 0.33)
    if (tank.keeper.natural && now > this.nextCall && eco.prefs.ambience > 0) {
      const phrase = bankCall(eco.hour, eco.rain, home ?? tank.keeper.journey!.current)
      this.nextCall = now + phrase.gap
      playBankCall(ctx, this.water!, phrase)
    }
    if (tank.lastFeed !== this.lastFeed) {
      this.lastFeed = tank.lastFeed
      if (tank.time - tank.lastFeed < 0.62)
        for (let i = 0; i < 6; i++) this.bubble(now + Math.random() * 0.34, 335 + 470 * Math.random(), 0.027)
    }
    if (eco.lightning !== this.lastThunder) {
      this.lastThunder = eco.lightning
      const thunder = this.rumble!.gain
      thunder.setValueAtTime(0, now + 0.72)
      thunder.linearRampToValueAtTime(1.23, now + 1.4)
      thunder.exponentialRampToValueAtTime(0.0001, now + 6.1)
    }
    if (now > this.lastBubble) {
      this.lastBubble = now + 0.7 + Math.random() * 3.4
      for (let i = 0; i < 3; i++)
        this.bubble(now + i * 0.23 * Math.random(), 213 + Math.random() * 493, 0.011 + Math.random() * 0.009)
    }
  }
}
