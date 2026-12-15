import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { beBuddies, separate } from '../src/buddies.ts'
import { favoriteDish } from '../src/tea.ts'
import {
  patchShells,
  patchXp,
  stockNotes,
  stitch,
  swapNote,
  completeNote,
  readyPatches,
  quiltNumber,
  oldestQuilt,
  keptQuilts,
  patchesPerQuilt,
  pagePatches
} from '../src/patchwork.ts'

test('requests are opt-in and cannot spend shells or reroll an egg', () => {
  const a = Tank.classic(),
    b = Tank.classic()
  const k = a.keeper,
    q = k.patchwork
  assert.equal(q.notes.length, 0)
  assert(k.start(a.fish[0], a.fish[1]))
  assert(b.keeper.start(b.fish[0], b.fish[1]))
  stockNotes(a)
  assert.deepEqual(
    q.notes.map((note) => note.kind),
    ['pat', 'play', 'visit']
  )
  const before = q.notes.slice()
  stockNotes(a)
  assert.deepEqual(q.notes, before)
  for (let i = 0; i < 35; i++) {
    const old = q.notes[1]
    assert(swapNote(a, 1))
    assert.notDeepEqual(q.notes[1], old)
    assert.equal(new Set(q.notes.map((n) => n.fish)).size, 3)
  }
  assert.deepEqual(k.egg, b.keeper.egg)
  assert.equal(k.shells, b.keeper.shells)
  assert.equal(k.xp, 0)
  const copy = Tank.classic()
  assert(copy.restore(a.save()))
  stockNotes(copy)
  assert.deepEqual(copy.keeper.patchwork, q)
  const legacy = a.save()
  delete legacy.keeper.patchwork
  assert(copy.restore(legacy))
  assert.equal(copy.keeper.patchwork.notes.length, 0)
})
test('a stitch captures the original name and outfit, survives changes of school and pays once', () => {
  const t = Tank.classic(),
    k = t.keeper,
    q = k.patchwork
  stockNotes(t)
  const n = q.notes[0],
    f = t.roster[n.fish]
  assert(!stitch(t, 0))
  assert(k.purchase('hat1'))
  assert(k.wear(f, 1))
  const name = f.profile.name
  assert(k.pat(f))
  assert.equal(readyPatches(q), 1)
  assert(!completeNote(t, f, 'pat'))
  assert(k.wear(f, -1))
  assert(k.rename(f, 'New fish'))
  const single = t.fish.find((s) => !q.notes.some((r) => s.id === r.fish))
  assert(t.showSchool({ members: [single.id], place: null }))
  stockNotes(t)
  assert.equal(q.notes.length, 2)
  assert(!swapNote(t, 0))
  assert.equal(q.notes[1].fish, single.id)
  assert(!completeNote(t, f, 'play'))
  const saved = t.save()
  const a = Tank.classic()
  assert(a.restore(saved))
  const r = a.keeper,
    b = r.patchwork
  assert(stitch(a, 0))
  assert(!stitch(a, 0))
  assert.equal(b.patches[0].name, name)
  assert.equal(b.patches[0].hat, 1)
  assert.equal(r.shells, k.shells + patchShells)
  assert.equal(r.xp, k.xp + patchXp)
  assert.equal(b.notes.length, 1)
  assert(isSave(a.save()))
})

test('outings and buddy requests require a watched arrival and only ask for available activities', () => {
  const t = Tank.classic(),
    k = t.keeper,
    b = k.patchwork
  const [a, g, h] = t.fish
  assert(beBuddies(t, a, g))
  const ask = (f, kind, target) => ({ fish: f.id, kind, target })
  b.turn = 3
  b.notes = [ask(a, 'swim', g.id), ask(h, 'visit', 2), ask(g, 'taste', favoriteDish(g.profile.genes))]
  stockNotes(t)
  assert.deepEqual(
    b.notes.map((n) => n.kind),
    ['swim', 'visit', 'taste']
  )
  assert(t.watchBuddies(a, false))
  t.advance(21)
  assert(!b.notes[0].done)
  assert(t.watchBuddies(g))
  t.advance(21)
  assert(b.notes[0].done)
  assert(separate(t, a))
  stockNotes(t)
  assert.equal(readyPatches(b), 1)
  assert(t.visitSpot(h, 2, false))
  t.advance(21)
  assert(!b.notes[1].done)
  assert(t.visitSpot(h, 2))
  t.advance(21)
  assert(b.notes[1].done)
  const favorite = b.notes[2].target
  assert(k.serve(g, (favorite + 1) % 6))
  assert(!b.notes[2].done)
  assert(k.serve(g, favorite))
  assert.equal(readyPatches(b), 3)
  assert(isSave(t.save()))
  b.notes = [ask(a, 'swim', g.id), ask(h, 'hat', 1), ask(g, 'taste', favorite)]
  k.stock.bites = 0
  stockNotes(t)
  assert(b.notes.every((n) => !['taste', 'swim', 'hat'].includes(n.kind)))
  assert(k.purchase('hat1'))
  b.notes = [ask(a, 'hat', 1), ask(h, 'play', 0)]
  assert(k.wear(a, 1))
  assert(b.notes[0].done)
  k.played(h)
  assert(b.notes[1].done)
})

test('twelve patches earn a charm, the last 24 completed quilts and the working quilt persist', () => {
  const t = Tank.classic(),
    q = t.keeper.patchwork,
    start = t.keeper.stock.charm
  stockNotes(t)
  const n = (keptQuilts + 3) * patchesPerQuilt + 7
  for (let i = 1; i <= n; i++) {
    const job = q.notes[0]
    assert(completeNote(t, t.roster[job.fish], job.kind, job.target))
    assert(stitch(t, 0))
    assert.equal(t.keeper.stock.charm, start + Math.floor(i / patchesPerQuilt))
    assert.equal(quiltNumber(q), Math.ceil(i / patchesPerQuilt))
    assert.equal(pagePatches(q, quiltNumber(q)).length, 1 + ((i - 1) % patchesPerQuilt))
    assert.equal(oldestQuilt(q), 1 + Math.max(0, Math.floor(i / patchesPerQuilt) - keptQuilts))
  }
  assert(isSave(t.save()))
  assert.equal(pagePatches(q, oldestQuilt(q)).length, 12)
  assert.equal(pagePatches(q, quiltNumber(q)).length, 7)
  const a = Tank.classic()
  assert(a.restore(t.save()))
  assert.deepEqual(q, a.keeper.patchwork)
  const safe = a.save()
  for (const damage of [
    (b) => b.turn--,
    (b) => b.patches.pop(),
    (b) => (b.notes[0].fish = -1),
    (b) => (b.notes[1].kind = 'post'),
    (b) => (b.patches[0].hat = 1),
    (b) => (b.patches[4].day = 8),
    (b) => (b.patches[0].name = ''),
    (b) => (b.notes[2].target = 1e6),
    (b) => (b.notes[1] = null),
    (b) => (b.notes[1].done = { name: 42 })
  ]) {
    const bad = a.save()
    damage(bad.keeper.patchwork)
    assert(!a.restore(bad), String(damage))
    assert.deepEqual(a.save(), safe)
  }
})
