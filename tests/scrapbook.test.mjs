import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { beBuddies, separate } from '../src/buddies.ts'
import { memories, moments, noteText, writeNote } from '../src/milestones.ts'
import { favoriteDish } from '../src/tea.ts'

const pond = () => JSON.parse(readFileSync(new URL('../assets/pond.json', import.meta.url)))
const record = (t, f, event) => memories(t, f).find((s) => s.event === event)
test('a fish remembers the place and time of firsts, including a buddy who moves away', () => {
  const t = Tank.classic(),
    k = t.keeper,
    a = t.roster[0],
    b = t.roster[3]
  assert.equal(memories(t, a)[0].event, 'welcome')
  k.reward(1000, 3000)
  assert(k.purchase('scene9'))
  t.eco.prefs.season = 'Autumn'
  t.eco.setHour(17.25)
  t.eco.setWeather('Rain')
  assert(k.purchase('hat1'))
  assert(k.wear(a, 1))
  assert(k.pat(a))
  assert(k.serve(a, favoriteDish(a.profile.genes)))
  assert(beBuddies(t, a, b))
  k.played(a)
  assert(k.wear(a, -1))
  t.eco.prefs.season = 'Winter'
  t.advance(17)
  t.eco.setWeather('Clear')
  assert(k.pat(a))
  k.played(a)
  assert.equal(a.profile.bond, 20)
  assert.equal(record(t, a, 'friend').season, 3)
  assert.equal(record(t, a, 'pat').minute, 17 * 60 + 15)
  assert.equal(record(t, a, 'pat').sky, 2)
  assert.equal(record(t, a, 'pat').place, 9)
  assert.equal(record(t, a, 'pat').season, 2)
  assert.equal(record(t, a, 'pat').hat, 1)
  assert.equal(record(t, b, 'buddy').detail, 0)
  assert.equal(record(t, a, 'buddy').detail, 3)
  assert(separate(t, a))
  assert(beBuddies(t, a, t.roster[1]))
  assert.equal(record(t, a, 'buddy').detail, 3)
  assert.equal(memories(t, a).filter((m) => m.event === 'pat').length, 1)
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.deepEqual(memories(copy, copy.roster[0]), memories(t, a))
})

test('hatching and growth record both sides of the family. A pre-scrapbook save uses recorded dates only', () => {
  const t = Tank.classic(),
    k = t.keeper
  const a = t.roster[0],
    b = t.roster[1]
  assert(k.start(a, b, true))
  t.advance(33)
  const f = t.roster[k.newborn]
  assert.equal(record(t, a, 'child').detail, f.id)
  assert.equal(record(t, b, 'child').detail, f.id)
  assert.equal(record(t, f, 'welcome').day, f.profile.born)
  assert(k.enterShow(0, f))
  assert.equal(record(t, f, 'ribbon').detail, 0)
  assert(k.treat(f, 'cocoa'))
  assert.equal(record(t, f, 'grown').day, 1)
  const data = t.save()
  assert(isSave(data))
  for (const s of data.residents) delete s.profile.keepsakes
  assert(t.restore(data))
  const old = record(t, t.roster[f.id], 'ribbon')
  assert.equal(old.minute, undefined)
  assert.equal(old.day, 1)
  assert.equal(record(t, t.roster[0], 'child').detail, f.id)
  assert.equal(record(t, t.roster[f.id], 'grown'), undefined)
  assert.equal(record(t, t.roster[f.id], 'welcome').place, undefined)
})
test('notes are short, editable separately from names, and travel with their fish', () => {
  const t = Tank.classic(),
    f = t.roster[1],
    name = f.profile.name
  assert(writeNote(t, f, '  I  remember\nyour little\t smile!   '))
  assert.equal(f.profile.note, 'I remember your little smile!')
  assert.equal(noteText('🐚'.repeat(160)), '🐚'.repeat(108))
  assert(!writeNote(t, Tank.classic().roster[1], 'wrong fish'))
  assert(!writeNote(t, f, null))
  const next = Tank.classic()
  assert(next.restore(t.save()))
  assert.equal(next.roster[1].profile.note, f.profile.note)
  assert.equal(next.roster[1].profile.name, name)
  assert(writeNote(next, next.roster[1], '  '))
  assert.equal(next.roster[1].profile.note, undefined)
})
test('reject malformed stories without replacing the current aquarium', () => {
  const t = Tank.classic()
  assert(t.restore(pond()))
  const profile = t.roster[26].profile
  assert(profile.keepsakes.length <= moments.length)
  for (const alter of [
    (p) => (p.note = 2),
    (p) => (p.note = 'x'.repeat(109)),
    (p) => (p.note = 'text\nline'),
    (p) => (p.keepsakes = [{}]),
    (p) => (p.keepsakes = [null]),
    (p) => p.keepsakes.push(p.keepsakes[0]),
    (p) => (p.keepsakes[0][0] = 'lost'),
    (p) => (p.keepsakes[0][1] = 1e20),
    (p) => (p.keepsakes[0][2] = 1440),
    (p) => (p.keepsakes[0][3] = 6),
    (p) => (p.keepsakes[0][4] = 4),
    (p) => (p.keepsakes[0][5] = -1),
    (p) => (p.keepsakes[0][6] = 3),
    (p) => (p.keepsakes.find((m) => m[0] === 'child')[7] = 0),
    (p) => (p.keepsakes.find((m) => m[0] === 'buddy')[7] = 26),
    (p) => (p.keepsakes.find((m) => m[0] === 'ribbon')[7] = 3)
  ]) {
    const s = t.save()
    alter(s.residents[26].profile)
    assert.equal(t.restore(s), false, String(alter))
    assert.equal(t.roster[26].profile, profile)
  }
})
