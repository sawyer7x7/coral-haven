import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { invitation } from '../src/party.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { tracks } from '../src/ecology.ts'
import { ScoreListener } from '../src/score-events.ts'
import { scales } from '../src/scores.ts'
import { MusicBox, beat, scores, notes, meter, selectTune, titles } from '../src/music.ts'
import { cueLength } from '../src/orchestration.ts'
import { songFor } from '../src/lullaby.ts'

test('the real weather front picks the music even while the rain is fading', () => {
  assert.deepEqual(tracks, ['Day', 'Cloudy', 'Rain', 'Storm', 'Night'])
  assert.deepEqual(
    tracks.map((tune) => selectTune(tune, 1, 1, 'Storm')),
    tracks
  )
  for (const [sky, daytime, nighttime] of [
    ['Clear', 'Day', 'Night'],
    ['Cloudy', 'Cloudy', 'Night'],
    ['Rain', 'Rain', 'Rain'],
    ['Storm', 'Storm', 'Storm']
  ]) {
    assert.equal(selectTune('Adaptive', 0, 1, sky), daytime)
    assert.equal(selectTune('Adaptive', 1, 0, sky), nighttime)
    assert.equal(selectTune('Off', 0, 1, sky), null)
    assert.equal(selectTune('Fish', 0, 1, sky), null)
  }
  const t = new Tank()
  assert(t.establish(0, 0, 'Cedar'))
  assert.equal(t.eco.prefs.music, 'Adaptive')
  assert.equal(t.eco.prefs.sound, false)
  for (const music of [...tracks, 'Adaptive', 'Off']) {
    t.eco.prefs.music = music
    assert(t.restore(t.save()))
    assert.equal(t.eco.prefs.music, music)
  }
})

test('all five scores generate new phrases without relying on playback order or frame timing', () => {
  assert.equal(new Set(Object.values(titles)).size, 5)
  assert.equal(new Set(Object.values(beat)).size, 5)
  const hooks = new Set()
  const pass = (tune, seed, n) => {
    const count = meter[tune] * scores[tune].length
    return Array.from(
      { length: count },
      (_, i) => notes(tune, count * n + i, { seed }).find((note) => note.part === 'lead')?.pitch ?? 0
    )
  }
  for (const tune of tracks) {
    assert(scores[tune].every((bar) => bar.length <= 1 + meter[tune]))
    const original = pass(tune, 230, 0)
    hooks.add(original.slice(0, 12).join(','))
    const changes = new Set([original.join(',')])
    let previous
    for (let i = 1; i <= 24; i++) {
      const line = pass(tune, 230, i)
      changes.add(line.join(','))
      for (const pitch of line.filter(Boolean)) {
        if (previous) assert(Math.abs(pitch - previous) <= 12, tune + ' exceeded an octave between phrases')
        previous = pitch
      }
    }
    assert.equal(changes.size, 25, tune)
    assert.notDeepEqual(pass(tune, 555, 0), original)
    assert.deepEqual(pass(tune, 230, 0), original)
    for (let i = 0; i < 1080; i++) {
      const scene = {
        seed: i % 9,
        layers: 3,
        dusk: 0.8,
        bloom: 0.9,
        cloud: 0.7,
        night: 0.6,
        rain: 0.8,
        duet: [1, 8],
        egg: i % 2 > 0
      }
      const voices = notes(tune, i, scene)
      assert(voices.length <= 4)
      assert.deepEqual(voices, notes(tune, i, scene))
      for (const sound of voices) {
        assert(sound.pitch >= 33 && sound.pitch <= 89 && Number.isInteger(sound.pitch))
        assert(sound.volume > 0 && sound.volume < 0.08)
        assert(sound.delay >= 0 && sound.delay < 0.1)
        assert(sound.duration > 0 && sound.duration < 3)
      }
    }
  }
  assert.equal(hooks.size, 5)
})

test('a pin keeps its melody while weather, twilight, a full moon and the size of the school alter its parts', () => {
  for (const tune of tracks) {
    const base = { dusk: 0, bloom: 0, cloud: 0, rain: 0, night: 0, seed: 50, layers: 0 }
    const render = (options) =>
      Array.from({ length: meter[tune] * 32 }, (_, step) => notes(tune, step, { ...base, ...options })).flat()
    const lead = (seq) => seq.filter((note) => note.part === 'lead').map((note) => note.pitch)
    const plain = render({})
    for (const change of [
      { rain: 1 },
      { cloud: 0.7 },
      { night: 1 },
      { dusk: 0.85 },
      { bloom: 0.8 },
      { layers: 3 }
    ]) {
      const performance = render(change)
      assert.notDeepEqual(plain, performance, tune + JSON.stringify(change))
      assert.deepEqual(lead(plain), lead(performance))
    }
  }
})

test('a natural pair trades phrases, lays an egg in rain and passes its melody to its hatchling', () => {
  const t = new Tank(),
    listener = new ScoreListener(),
    k = () => t.keeper
  assert(t.establish(14, 0, 'Dew'))
  assert.equal(listener.read(t).layers, 0)
  growWhileAway(t, 3600)
  assert.equal(listener.read(t).cue, undefined)
  assert(k().purchase('fish15'))
  const welcome = listener.read(t)
  assert.equal(welcome.cue.kind, 'adopt')
  assert.deepEqual(welcome.cue.song, songFor(t.roster[1]))
  assert(welcome.layers > 0)
  let duet, nest, child
  for (let i = 0; i < 5500 && !child; i++) {
    if (k().egg && k().egg.due - k().time < 3) t.advance(1)
    else growWhileAway(t, 1)
    const scene = listener.read(t)
    if (scene.duet && !duet) duet = scene
    if (scene.cue?.kind === 'nest') {
      assert.equal(nest, undefined)
      assert(k().egg.nestStory.natural)
      assert.equal(scene.sky, 'Rain')
      nest = scene
    }
    if (scene.cue?.kind === 'hatch') child = scene
  }
  assert(duet && nest && child)
  assert(!duet.egg && nest.egg && !nest.duet && !child.egg)
  assert.equal(k().newborn, 2)
  assert.equal(listener.read(t).cue, undefined)
  const born = songFor(t.roster[2])
  assert.deepEqual(child.cue.song, born)
  assert.equal(child.cue.name, t.roster[2].profile.name)
  assert.equal(k().lastEvent.fish, 2, 'the notification still belongs to the UI')
  for (const tune of tracks) {
    const bar = meter[tune]
    const voices = (room, from) => Array.from({ length: bar }, (_, i) => notes(tune, from + i, room)).flat()
    const players = voices(duet, bar).filter((n) => n.part === 'duet')
    assert.equal(players.length, 2)
    assert(players[0].pan < 0 && players[1].pan > 0)
    assert.equal(voices(nest, 0).filter((n) => n.part === 'egg').length, 2)
    const phrase = Array.from({ length: cueLength(child.cue) }, (_, step) => {
      const sound = notes(tune, step, child, { cue: child.cue, step })
      assert(!sound.some((n) => n.part === 'lead'))
      return sound.find((n) => n.part === 'cue')?.pitch ?? 0
    })
    assert.deepEqual(
      phrase,
      [...born.line].map((d) => scales[tune][+d - 1] ?? 0)
    )
  }
})

test('a meal is heard once, with no replay on unmute, restore or a long absence', () => {
  const t = new Tank(),
    listener = new ScoreListener()
  t.establish(0, 0, 'Wren')
  listener.read(t)
  const save = t.save()
  assert(t.feed(0))
  assert.equal(listener.read(t).cue.kind, 'feed')
  assert.equal(listener.read(t).cue, undefined)
  t.advance(2)
  assert(t.feed(0))
  assert.equal(listener.read(t).cue, undefined)
  listener.reset()
  assert.equal(listener.read(t).cue, undefined)
  assert(t.restore(save))
  assert.equal(listener.read(t).cue, undefined)
  const before = t.save()
  for (let i = 0; i < 20; i++) listener.read(t)
  assert.deepEqual(t.save(), before)
  growWhileAway(t, 3600)
  assert(t.keeper.purchase('fish1'))
  assert.equal(listener.read(t).cue, undefined)
})

test('parties, discoveries, visitors, thunder and tank openings play only when they happen', () => {
  const t = Tank.classic(),
    k = t.keeper,
    listener = new ScoreListener()
  const hear = (kind) => {
    const { cue } = listener.read(t)
    assert.equal(cue?.kind, kind)
    assert.equal(listener.read(t).cue, undefined)
    const phrase = Array.from({ length: cueLength(cue) }, (_, step) =>
      notes('Storm', step, {}, { cue, step })
    ).flat()
    assert(phrase.some((n) => n.part === 'cue'))
  }
  listener.read(t)
  assert(k.plant())
  hear('garden')
  const f = t.roster[0]
  assert(k.celebrate(f, invitation(t, f)))
  hear('party')
  k.nextVisit = k.time
  k.tick()
  hear('guest')
  t.eco.setWeather('Storm')
  t.eco.lightning++
  hear('thunder')

  for (const sameBeat of [false, true]) {
    const tank = new Tank(),
      j = tank.keeper
    listener.read(tank)
    assert(j.purchase('fish0')?.adopted)
    assert(tank.feed(0, 1.4))
    assert(j.pat(tank.roster[0]))
    for (const q of j.ready) assert(j.claim(q.id))
    if (!sameBeat) listener.read(tank)
    assert(j.openTank(1, true))
    // On the same beat the new fish has priority over the new home.
    assert.equal(listener.read(tank).cue.kind, sameBeat ? 'adopt' : 'home')
    assert.equal(listener.read(tank).cue, undefined)
    assert(j.openTank(0))
    const first = listener.read(tank)
    const next = listener.read(tank, 1)
    assert.notEqual(first.seed, next.seed)
    assert.equal(j.journey.current, 0)
    assert.equal(listener.read(tank).seed, first.seed)
  }
})

test('automatic light and real weather reach every piece over an uninterrupted morning at the lake', () => {
  const t = new Tank()
  t.establish(14, 0, 'Clover')
  const listener = new ScoreListener(),
    heard = new Set()
  for (let i = 0; i < 1080; i++) {
    growWhileAway(t, 10)
    const scene = listener.read(t)
    heard.add(selectTune(t.eco.prefs.music, scene.night, scene.rain, scene.sky))
  }
  assert.deepEqual(heard, new Set(tracks))
})

// Run the production scheduler against a virtual clock. Real waveforms,
// tails and gains are rendered separately in tests/score.mjs.
test('a second-screen day stays bounded and a stalled frame never plays a backlog', () => {
  const param = { setTargetAtTime() {}, cancelScheduledValues() {} }
  const node = () => ({
    gain: param,
    pan: {},
    Q: {},
    frequency: param,
    delayTime: {},
    connect: (other) => other
  })
  const clock = {
    currentTime: 0,
    createGain: node,
    createBiquadFilter: node,
    createDelay: node,
    createStereoPanner: node,
    createPeriodicWave() {}
  }
  const t = new Tank(),
    e = t.eco
  t.establish(0, 0, 'Fennel')
  const box = new MusicBox(clock, node()),
    listener = new ScoreListener()
  const lastPass = new Map()
  let previous = 0,
    count = 0,
    maxGap = 0,
    maximum = 0,
    tails = []
  box.voice = (at, note) => {
    assert(at >= clock.currentTime && at < clock.currentTime + 0.58)
    assert(Number.isFinite(note.volume) && note.volume > 0)
    maxGap = Math.max(maxGap, at - previous)
    previous = at
    tails = tails.filter((end) => end > at)
    tails.push(at + note.duration + 0.02 + (note.delay ?? 0))
    maximum = Math.max(maximum, tails.length)
    count++
  }
  const tick = () => {
    box.update('Adaptive', e.night, e.rain, 0.57, 0.7, undefined, 0, listener.read(t))
    lastPass.set(box.playing, box.pass)
  }
  for (let i = 0; i < (24 * 60 * 60) / 0.16; i++) {
    clock.currentTime = i * 0.16
    e.step(0.16, 1, 0.3)
    tick()
  }
  assert.deepEqual(new Set(lastPass.keys()), new Set(tracks))
  assert([...lastPass.values()].every((n) => n >= 1))
  assert(count > 100000 && maxGap < 2.5 && maximum <= 24)
  assert.equal(box.cursor, -1)
  assert(box.positions.size <= tracks.length)
  const before = count
  clock.currentTime += 3600
  tick()
  assert(count - before <= 8)
})
