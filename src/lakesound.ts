// A phrase is scheduled in audio time, independent of the drawing rate. Even
// at dawn the reed beds are mostly quiet. The high overtones are deliberately
// soft so the glass harp and music can take the foreground.
type Call = { at: number; length: number; gain: number; pitch: number[] }
export function bankCall(hour: number, rain: number, habitat: number, rng = Math.random) {
  const calls: Call[] = []
  const voice = [1, 1.09, 0.95, 0.84, 1.18, 0.89][habitat] ?? 1
  const pan = (0.3 + 0.48 * rng()) * (rng() < 0.5 ? -1 : 1)
  const damp = Math.max(0, 1 - rain * 1.5)
  const call = (at: number, length: number, gain: number, pitch: number[]) => {
    if (damp <= 0) return
    const retune = voice * (0.978 + rng() * 0.044)
    calls.push({ at, length, gain: gain * damp, pitch: pitch.map((p) => p * retune) })
  }
  let gap = 25 + rng() * 26
  if (hour >= 5 && hour < 18.25) {
    const dawn = hour < 9
    if (dawn) gap *= 0.57
    if (rng() < 0.48 || habitat === 4) {
      // Short upward sweep and a slurred answer, with an occasional echo.
      call(0, 0.2, 0.009, [1350, 1480, 2000, 2170, 2150, 1850])
      call(0.23, 0.27, 0.008, [1750, 2110, 2220, 1910, 1460, 1380])
      if (dawn || rng() < 0.45) call(0.64, 0.24, 0.0055, [1450, 1850, 2070, 2020, 1860, 1200])
    } else {
      call(0, 0.3, 0.007, [1340, 1390, 1400, 1390, 1330, 1180])
      for (let i = 0; i < 3; i++) call(0.34 + i * 0.117, 0.1, 0.0065 - i * 0.0008, [1600, 1780, 1470, 1250])
    }
  } else if (hour < 5 || hour > 21.25) {
    // Alternating tree frogs in the reeds.
    const count = 2 + Math.floor(rng() * 2)
    for (let i = 0; i < count; i++) {
      const t = i * 0.65
      for (let j = 0; j < 4; j++) {
        const start = t + j * 0.047
        call(start, 0.045, 0.009 - j * 0.0008, [712, 965 - j * 21, 890, 700])
        call(start, 0.04, 0.0025, [1320, 1830 - j * 40, 1600, 1420])
      }
    }
  } else {
    // A long, distant call just as the sun drops below the horizon.
    call(0, 1.12, 0.009, [383, 395, 459, 548, 562, 565, 561, 563, 554, 521, 476])
    call(0, 1.06, 0.002, [766, 790, 918, 1096, 1124, 1130, 1122, 1126, 1108, 1042, 952])
    if (rng() < 0.6) call(1.33, 0.76, 0.006, [463, 552, 553, 554, 551, 533, 490, 442])
  }
  return { calls, pan, gap }
}

export function playBankCall(c: AudioContext, destination: AudioNode, phrase: ReturnType<typeof bankCall>) {
  if (!phrase.calls.length) return
  const start = c.currentTime + 0.035
  const panner = c.createStereoPanner()
  panner.pan.value = phrase.pan
  panner.connect(destination)
  for (const { at, length, gain, pitch } of phrase.calls) {
    const voice = c.createOscillator()
    const envelope = c.createGain()
    const when = start + at
    voice.frequency.setValueCurveAtTime(Float32Array.from(pitch), when, length)
    envelope.gain.setValueAtTime(0, when)
    envelope.gain.linearRampToValueAtTime(gain, when + length * 0.26)
    envelope.gain.linearRampToValueAtTime(0.84 * gain, when + length * 0.61)
    envelope.gain.linearRampToValueAtTime(0, when + length)
    voice.connect(envelope).connect(panner)
    voice.start(when)
    voice.stop(when + length + 0.01)
  }
}
