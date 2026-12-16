import { MusicBox, beat, meter, scores, type Tune } from './music.ts'
import type { ScoreScene } from './score-events.ts'
import { duration } from './lullaby.ts'
import type { Lullaby } from './lullaby.ts'

// Stereo PCM. The export has no dependency on the user's speakers or
// microphone, the ambient mix, or whether the live aquarium is muted.
export function wave(sound: AudioBuffer) {
  const a = sound.getChannelData(0),
    b = sound.getChannelData(1)
  const size = sound.length * 4
  const data = new ArrayBuffer(44 + size),
    out = new DataView(data)
  function ascii(at: number, key: string) {
    for (let i = 0; i < key.length; i++) out.setUint8(at + i, key.charCodeAt(i))
  }
  const long = (at: number, value: number) => out.setUint32(at, value, true)
  const short = (at: number, value: number) => out.setUint16(at, value, true)
  ascii(0, 'RIFF')
  long(4, size + 36)
  ascii(8, 'WAVEfmt ')
  long(16, 16)
  short(20, 1)
  short(22, 2)
  long(24, sound.sampleRate)
  long(28, sound.sampleRate * 4)
  short(32, 4)
  short(34, 16)
  ascii(36, 'data')
  long(40, size)
  let peak = 0.001
  for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
  const gain = (0.74 * 32767) / peak
  for (let i = 0; i < a.length; i++) {
    out.setInt16(44 + i * 4, Math.round(a[i] * gain), true)
    out.setInt16(46 + i * 4, Math.round(b[i] * gain), true)
  }
  return new Blob([data], { type: 'audio/wav' })
}
export async function renderLullaby(song: Lullaby) {
  const length = duration(song) * 64,
    rate = 32000
  const context = new OfflineAudioContext(2, Math.ceil((length + 2.7) * rate), rate)
  new MusicBox(context, context.destination).update('Fish', 0, 0, length, 0.7, song)
  return wave(await context.startRendering())
}

// A complete 32-bar take with the aquarium's current orchestration.
// Render into a separate clock so saving never interrupts the live music.
export async function renderTheme(tune: Tune, room: ScoreScene, pass = 0) {
  const length = beat[tune] * meter[tune] * scores[tune].length
  const rate = 44100
  const context = new OfflineAudioContext(2, Math.ceil((length + 2.85) * rate), rate)
  const box = new MusicBox(context, context.destination, { tune, pass, home: room.ensemble?.home })
  box.update(tune, room.night ?? 0, room.rain ?? 0, length, 0.7, undefined, 0, room)
  return wave(await context.startRendering())
}
