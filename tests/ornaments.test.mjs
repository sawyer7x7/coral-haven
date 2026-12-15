import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { Tile } from '../src/pixels.ts'
import { treasures, owned, displayTreasure, picture, purchaseTreasure, dresser } from '../src/ornaments.ts'
import { deskArt } from '../src/deskart.ts'
import { sites, hitTest, decorateDesk } from '../src/treasurestand.ts'
import { clockSize } from '../src/tableclock.ts'
import { seat, life, cupX } from '../src/sunroom.ts'
import { shoals } from '../src/passage.ts'

test('framing a lagoon resident, swapping positions, storing a treasure and reloading', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.deepEqual(k.ornaments, dresser())
  assert(owned(k, 0))
  assert(!owned(k, 1))
  assert(!displayTreasure(t, 1, 'left'))
  assert(!displayTreasure(t, 0, 'center'))
  assert(!picture(t, -1))
  assert(!picture(t, t.roster.length))
  assert(t.move(t.roster[2]))
  assert(!t.roster[2].swimming)
  assert(picture(t, 2))
  assert(displayTreasure(t, 0, 'right'))
  assert(t.eco.prefs.sunroom)
  for (let i = 0; i < 3; i++) assert(k.plant())
  assert(owned(k, 1))
  assert(displayTreasure(t, 1, 'left'))
  assert(displayTreasure(t, 1, 'right'))
  assert.deepEqual(k.ornaments, { photo: 2, left: 0, right: 1, bought: [] })
  assert(displayTreasure(t, -1, 'right'))
  assert(owned(k, 1))
  assert.deepEqual(k.ornaments, { photo: 2, left: 0, right: -1, bought: [] })
  assert(displayTreasure(t, 1, 'left'))
  assert(displayTreasure(t, 0, 'right'))
  const other = Tank.classic()
  assert(other.restore(t.save()))
  assert.deepEqual(other.keeper.ornaments, k.ornaments)
  assert.equal(other.roster[2].swimming, false)
  const old = t.save()
  delete old.keeper.ornaments
  assert(isSave(old))
  assert(other.restore(old))
  assert.deepEqual(other.keeper.ornaments, dresser())
  assert(owned(other.keeper, 1))
})
test('one price per collectible, locked items and missing shells never charged', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(!purchaseTreasure(k, 0))
  assert(!purchaseTreasure(k, 3))
  assert(!purchaseTreasure(k, 10))
  assert(!purchaseTreasure(k, 11))
  assert(!purchaseTreasure(k, -2))
  assert(!purchaseTreasure(k, '9'))
  assert.equal(k.shells, 200)
  assert(purchaseTreasure(k, 9))
  assert(!purchaseTreasure(k, 9))
  assert.equal(k.shells, 150)
  assert.equal(k.counts.purchases, 1)
  assert.equal(k.xp, 5)
  k.reward(0, 595)
  assert(purchaseTreasure(k, 10))
  k.shells = 149
  assert(!purchaseTreasure(k, 11))
  assert.equal(k.shells, 149)
  k.reward(1, 0)
  assert(purchaseTreasure(k, 11))
  assert.equal(k.shells, 0)
  assert(displayTreasure(t, 10, 'left'))
  assert(displayTreasure(t, 11, 'right'))
  assert.deepEqual(k.ornaments, { photo: 0, left: 10, right: 11, bought: [9, 10, 11] })
  assert(isSave(t.save()))
})
test('each of eight milestones unlocks the right shelf item retroactively', () => {
  const k = Tank.classic().keeper
  const goals = treasures.filter((a) => a.goal)
  assert.equal(goals.length, 8)
  k.counts.plants = 2
  k.counts.plays = 2
  k.recipes = [0, 1]
  k.ocean.seen = shoals.slice(1)
  k.patchwork.made = 11
  k.awards = Array(2)
  k.meadow.pollen[9] = 0.99
  k.glowList = [1, 2, 3, 4, 5]
  const acts = [
    () => k.counts.plants++,
    () => k.counts.plays++,
    () => k.recipes.push(4),
    () => k.ocean.seen.push(shoals[0]),
    () => k.patchwork.made++,
    () => k.awards.push({}),
    () => (k.meadow.pollen[9] = 1),
    () => k.glowList.push(6)
  ]
  for (const [i, act] of acts.entries()) {
    assert(!owned(k, i + 1))
    act()
    assert(owned(k, i + 1))
  }
})
test('invalid imported purchases, locks, duplicate items and missing sitters are rejected', () => {
  const t = Tank.classic()
  for (const update of [
    null,
    {},
    ...[
      { left: -2 },
      { right: 0, left: 0 },
      { left: 1 },
      { left: 2 },
      { left: 10 },
      { bought: [11] },
      { bought: [1] },
      { bought: [9, 9] },
      { bought: [-1] },
      { bought: '9' },
      { bought: null },
      { photo: -2 },
      { photo: 5.5 },
      { photo: t.roster.length },
      { right: 40 },
      { left: '0' }
    ].map((p) => ({ ...dresser(), ...p }))
  ]) {
    const save = t.save()
    save.keeper.ornaments = update
    assert.doesNotThrow(() => isSave(save))
    assert(!isSave(save))
    assert(!t.restore(save))
  }
})
test('treasures never overlap the clock, the water, each other or the cat', () => {
  for (const aspect of [
    0.3,
    0.4,
    0.48,
    0.5625,
    0.67,
    0.75,
    0.91,
    1,
    1.2,
    1.35,
    1.47,
    1.5,
    1.6,
    16 / 9,
    21 / 9,
    32 / 9,
    5
  ]) {
    for (const source of [0.3, 0.52, 1, 1.4, 16 / 9, 21 / 9, 32 / 9, 5])
      for (const crop of [true, false])
        for (const clock of [true, false]) {
          const s = seat(aspect, source, crop)
          const { left: a, right: b } = sites(s, clock),
            c = clockSize(s)
          assert(a.x + a.w <= b.x)
          for (const box of [a, b]) {
            const { x, y, w, h } = box
            const info = JSON.stringify({ aspect, source, crop, clock, s, box })
            assert(w > 10 && h > 9 && x >= 0 && y >= 0 && x + w <= s.width && y + h <= s.height, info)
            assert(y + h <= s.water.y || y >= s.desk, info)
            if (y >= s.desk) {
              assert(x + w <= s.cat.x - 45, info)
              assert(x >= cupX(s) + 45, info)
              if (clock) assert(x + w <= c.x - 1 || x >= c.x + c.width + 1, info)
            }
          }
        }
  }
})
test('all twelve drawings are unique, animated pieces respond, and the fish print matches the sitter', () => {
  const t = Tank.classic(),
    s = seat(16 / 9, 16 / 9)
  const art = new Set()
  for (let i = 0; i < treasures.length; i++) {
    const a = deskArt(i, t.roster[0])
    assert(a.color.filter(Boolean).length > 140)
    art.add(a.color.join(','))
    if ([1, 2, 4, 6, 7, 8, 10, 11].includes(i))
      assert.notDeepEqual(a.color, deskArt(i, t.roster[0], 1.25).color)
  }
  assert.equal(art.size, 12)
  assert.notDeepEqual(deskArt(0, t.roster[1]).color, deskArt(0, t.roster[2]).color)
  const b = new Tile(s.width, s.height)
  assert.deepEqual(decorateDesk(b, s, t, life(t, 0), false), [])
  assert(displayTreasure(t, 0, 'left'))
  const placed = decorateDesk(b, s, t, life(t, 0), true)
  const { box } = placed[0]
  assert.equal(hitTest(placed, box.x + 8, box.y + 10), 0)
  assert.equal(hitTest(placed, s.cat.x, s.cat.y), undefined)
  const before = b.color.slice()
  t.chime = { id: 0, at: -0.21 }
  b.color.fill(0)
  decorateDesk(b, s, t, life(t, 0), true)
  assert.notDeepEqual(b.color, before)
})
