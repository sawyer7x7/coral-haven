import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Tank } from '../src/tank.ts'
import { landscape, paintFrame } from '../src/landscape.ts'
import { places, animation, motionStep } from '../src/scenery.ts'
import { composition, makeLookup } from '../src/frustum.ts'
import { listing } from '../src/catalog.ts'
import { hire } from '../src/helpers.ts'
import { isSave } from '../src/saves.ts'

test('moving landmarks preserve every nearby rock and plant and replay from the saved clock', () => {
  assert.equal(places.length, 10)
  for (const i of [0, 1, 2, 3, 4, 5]) {
    assert.equal(animation(i), undefined)
    assert.equal(motionStep(i, 200), -1)
  }
  for (const i of [6, 7, 8, 9, 10, 11, 12]) {
    let stage
    const card = landscape(i, (s) => (stage = s))
    const map = card.clone()
    assert(stage.cover.length > 26000)
    assert.equal(motionStep(i, 0.12), 0)
    assert.equal(motionStep(i, 0.13), 1)
    const bitmap = new Uint8ClampedArray(480 * 270 * 4)
    for (const sec of [1.3, 12, 26.61, 86400]) {
      paintFrame(map, stage, motionStep(i, sec))
      let diffs = 0
      for (let p = 0; p < map.color.length; p++) if (map.color[p] !== card.color[p]) diffs++
      assert(diffs > 80, places[Math.min(i, 9)].name + ' should be animated')
      for (const p of stage.cover) assert.equal(map.color[p], card.color[p])
      assert(!map.color.includes(0))
      assert.equal(map.rgba(bitmap), bitmap)
      assert.deepEqual(bitmap, map.rgba())
    }
    paintFrame(map, stage, 0)
    assert.deepEqual(map.color, card.color)
  }
})
test('new destinations support early access, single charges and independent layouts', () => {
  const t = new Tank(),
    k = t.keeper
  k.shells = 3000
  k.garden.pearls = 40
  assert(k.purchase('decor0'))
  for (const i of [6, 7, 8, 9]) {
    const before = k.shells
    assert.match(k.unavailable(listing('scene' + i)), /Unlocks/)
    assert.equal(k.purchase('scene' + i), null)
    assert.equal(k.shells, before)
  }
  for (const i of [0, 1]) assert(hire(t, i))
  assert(k.level < 4)
  assert(k.purchase('scene6'))
  for (const n of [0, 1, 2]) assert(k.craft(n))
  assert(k.level < 7)
  assert(k.purchase('scene7'))
  assert(k.locked(listing('scene8')))
  k.reward(3000, 4000)
  for (const i of [1, 2, 3, 4, 5, 8, 9]) {
    const offer = listing('scene' + i),
      before = k.shells
    assert(k.purchase(offer.id))
    assert.equal(k.place, i)
    assert.equal(k.purchase(offer.id), null)
    assert.equal(k.shells, before - offer.price)
    k.position(0, 0.25 + i * 0.052, 0.747)
  }
  assert(k.rotateEvery(120))
  assert(isSave(t.save()))
  const next = new Tank()
  assert(next.restore(t.save()))
  assert.deepEqual(
    next.keeper.route,
    places.map((_, i) => i)
  )
  next.keeper.travel(1)
  const a = next.keeper.cabinet[0].u
  next.keeper.travel(8)
  assert.notEqual(next.keeper.cabinet[0].u, a)
})
test('a furnished aquarium can visit all ten scenes and tour its three winners', () => {
  const t = new Tank()
  const data = JSON.parse(readFileSync(new URL('../assets/lantern.json', import.meta.url)))
  assert(t.restore(data))
  const k = t.keeper
  assert.equal(k.route.length, places.length)
  assert.equal(k.awards.length, 3)
  assert.equal(new Set(k.awards.map((w) => w.fish)).size, 3)
  const p = listing('scene8')
  k.xp = 0
  assert(!k.locked(p))
  k.awards.pop()
  assert(k.locked(p))
})

test('portrait and panoramic views hold the central landmark in proportion with a monotone crop', () => {
  for (const place of places.keys()) {
    let painting
    const original = landscape(place, (s) => (painting = s))
    const tile = original.clone()
    for (const a of [9 / 20, 9 / 16, 0.75, 1, 1.33, 16 / 9, 21 / 9, 32 / 9]) {
      const { horizontal, vertical, shelfX, shelfY } = composition(place, a)
      for (const f of [horizontal, shelfX, vertical, shelfY]) {
        const n = f === horizontal || f === shelfX ? 480 : 270
        assert(f(0) >= 0 && f(n - 1) < n)
        for (let x = 0; x < n - 1; x++) assert(f(x + 1) >= f(x))
      }
      const ratio = (horizontal(280) - horizontal(200)) / (((vertical(147) - vertical(67)) * a * 9) / 16)
      assert(Math.abs(ratio - 1) < 0.042)
      const lut = makeLookup(place, a, painting.cover)
      paintFrame(tile, painting, 0, lut)
      assert(!tile.color.includes(0))
      if (a === 16 / 9) assert.deepEqual(tile.color, original.color)
    }
  }
})
