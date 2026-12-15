import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { species } from '../src/species.ts'
import { options, genes } from '../src/genetics.ts'
import { bornSong, songFor, phrase, playNotes, validSong, duration } from '../src/lullaby.ts'
import { selectTune } from '../src/music.ts'

test('every distinct set of five cards gives a distinct phrase within its species', () => {
  const size = genes.reduce((a, k) => a * options[k].length, 1)
  for (let kind = 0; kind < species.length; kind++) {
    const phrases = new Set()
    for (let n = 0; n < size; n++) {
      let left = n
      const g = {}
      for (const key of genes) {
        const value = left % options[key].length
        g[key] = [value, 0]
        left = Math.floor(left / options[key].length)
      }
      const sample = phrase(kind, g, 0)
      assert.match(sample, /^[0-8]{16}$/)
      phrases.add(sample)
      if (n % 64 === 0) assert(validSong(bornSong(kind, g)))
    }
    assert.equal(phrases.size, size, species[kind].name)
  }
})

test('a child inherits music through cards even when both parents have personal arrangements', () => {
  const t = Tank.classic(),
    k = t.keeper,
    [a, b] = t.roster
  a.profile.song = b.profile.song = { tempo: 72, voice: 2, line: '8'.repeat(32) }
  assert(k.start(a, b, true))
  const prediction = bornSong(k.egg.kind, k.egg.genes)
  k.egg.due = k.time
  k.tick()
  const child = t.roster.at(-1)
  assert.deepEqual(songFor(child), prediction)
  assert.notDeepEqual(prediction, songFor(a))
  assert(!child.profile.song)
  const g = structuredClone(child.profile.genes)
  for (const key of genes) g[key].reverse()
  const flip = bornSong(child.kind, g).line
  assert.equal(flip, prediction.line.slice(16) + prediction.line.slice(0, 16))
})

test('every tempo and instrument render finite, bounded notes over two loops', () => {
  assert.equal(selectTune('Fish', 1, 0), null)
  for (const voice of [0, 1, 2]) {
    for (const tempo of [60, 72, 84]) {
      const song = { line: '0012345601234587'.repeat(2), tempo, voice }
      assert.equal(Math.round(30 / duration(song)), tempo)
      const score = Array.from({ length: 64 }, (_, i) => playNotes(song, i)).flat()
      assert(score.length >= 70)
      assert(score.some((e) => e.voice === ['bell', 'harp', 'flute'][voice]))
      for (const note of score) {
        assert(note.pitch >= 36 && note.pitch <= 84)
        assert(Math.abs(note.pan) <= 0.5)
        assert(note.volume > 0 && note.volume <= 0.07)
        assert(note.duration > 0 && note.duration < 3.3)
      }
    }
  }
})

test('singer and melody round-trip, older saves work and damaged music is rejected', () => {
  const t = Tank.classic()
  t.eco.prefs.singer = 4
  t.eco.prefs.music = 'Fish'
  const song = { voice: 2, tempo: 72, line: '4'.repeat(32) }
  t.roster[4].profile.song = song
  const save = t.save(),
    copy = Tank.classic()
  assert(copy.restore(save))
  assert.equal(copy.eco.prefs.singer, 4)
  assert.equal(copy.eco.prefs.music, 'Fish')
  assert.deepEqual(songFor(copy.roster[4]), song)
  for (const edit of [
    { tempo: 0 },
    { tempo: '60' },
    { voice: 3 },
    { voice: 1.5 },
    { line: '0' },
    { line: '9'.repeat(32) },
    { line: true },
    { line: null }
  ]) {
    const data = structuredClone(save)
    data.residents[4].profile.song = { ...song, ...edit }
    assert(!isSave(data))
  }
  save.ecology.prefs.singer = save.residents.length
  assert(!isSave(save))
  delete save.ecology.prefs.singer
  delete save.residents[4].profile.song
  save.ecology.prefs.music = 'Night'
  assert(copy.restore(save))
  assert.equal(copy.eco.prefs.singer, 0)
  assert.equal(copy.eco.prefs.music, 'Night')
  assert(!copy.roster[4].profile.song)
})
