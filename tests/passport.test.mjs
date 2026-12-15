import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { islandHat, shopHats, souvenirs } from '../src/genetics.ts'
import { listing, catalog } from '../src/catalog.ts'
import { stamp, tasks, waitingAt, upcoming } from '../src/passport.ts'
import { invitation } from '../src/party.ts'
import { places } from '../src/scenery.ts'
import { Tile } from '../src/pixels.ts'
import { coordinates, paintMap, chartW, chartH } from '../src/atlasart.ts'
import { fieldArt, firstField } from '../src/fieldart.ts'
import { trinkets } from '../src/trinkets.ts'
import { souvenirArt } from '../src/bonnets.ts'
import { atlasRows } from '../src/rosettes.ts'

test('each island pays only once, travel hats are separate from paid hats, and a veteran reef gets full credit', () => {
  const t = Tank.classic()
  assert(t.restore(JSON.parse(readFileSync(new URL('../assets/lantern.json', import.meta.url)))))
  const k = t.keeper
  assert.equal(upcoming(k), 0)
  assert.deepEqual(k.passport, [])
  assert(!waitingAt(k, 2))
  assert(!waitingAt(k, 9))
  assert(k.celebrate(t.roster[3], invitation(t, t.roster[3])))
  k.reward(500, 0)
  assert(k.purchase(catalog.find((p) => p.fish?.kind === 14).id))
  for (const f of t.roster) k.observeHabit(f, true)
  assert.equal(places.length, souvenirs.length)
  const balance = k.shells,
    xp = k.xp
  for (let i = 0; i < places.length; i++) {
    const hat = islandHat(i)
    const f = t.roster[i],
      before = f.profile.hat
    assert.equal(tasks(k, i).length, 2)
    assert.equal(listing('hat' + hat), undefined)
    assert(!k.wear(f, hat))
    assert.equal(upcoming(k), i)
    assert(waitingAt(k, i))
    assert(stamp(t, i, f))
    assert(!stamp(t, i, t.roster[i + 1]))
    assert.equal(f.profile.hat, before)
    assert(!waitingAt(k, i))
    assert(k.wear(f, hat))
    assert(k.wear(t.roster[12], hat))
    assert.equal(f.profile.hat, hat)
    assert.equal(t.roster[12].profile.hat, hat)
  }
  assert.equal(upcoming(k), -1)
  assert.equal(k.shells, balance)
  assert.equal(k.xp, xp + 12 * places.length)
  const restored = Tank.classic()
  assert(restored.restore(t.save()))
  assert.deepEqual(restored.keeper.passport, k.passport)
  assert.deepEqual(restored.keeper.hats, k.hats)
  assert.equal(restored.roster[9].profile.hat, shopHats.length + 9)
})
test('a free stamp unlocks the matching shop offer early, without spending shells or switching the current scene', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.start(t.roster[0], t.roster[1]))
  const p = listing('scene2')
  assert(k.locked(p))
  assert(!stamp(t, 2, t.roster[1]))
  t.advance(33)
  const baby = t.roster[k.newborn]
  assert(!stamp(t, 2, baby))
  assert(k.celebrate(baby, invitation(t, baby)))
  const original = k.shells,
    level = k.level
  assert(!stamp(t, 2, Tank.classic().roster[0]))
  assert(!stamp(t, 20, baby))
  assert(!stamp(t, 2.6, baby))
  assert(stamp(t, 2, baby))
  assert(k.level < p.level)
  assert.equal(k.shells, original + 25 * (k.level - level))
  assert.equal(k.place, 0)
  assert(!k.has(p))
  assert(!k.locked(p))
  assert(k.purchase(p.id))
  assert.equal(k.shells, original + 25 * (k.level - level) - p.price)
  assert.equal(k.place, p.art)
  assert(isSave(t.save()))
})
test('an incomplete, duplicated or forged stamp never replaces a healthy aquarium', () => {
  const t = Tank.classic()
  assert(t.feed(0, 1))
  assert(t.keeper.pat(t.roster[0]))
  assert(stamp(t, 0, t.roster[0]))
  const data = t.save()
  for (const change of [
    (k) => (k.passport = null),
    (k) => k.passport.push(k.passport[0]),
    (k) => (k.passport[0].island = 1),
    (k) => (k.passport[0].day = 2),
    (k) => (k.passport[0].day = 0),
    (k) => (k.passport[0].season = 4),
    (k) => (k.passport[0].fish = 928),
    (k) => k.hats.pop(),
    (k) => k.hats.push(islandHat(3)),
    (k) => delete k.passport,
    (k) => (k.counts.feeds = 0),
    (k) => (k.counts.pats = 0)
  ]) {
    const copy = structuredClone(data)
    change(copy.keeper)
    assert(!t.restore(copy), String(change))
  }
  assert.equal(t.keeper.passport.length, 1)
  const early = Tank.classic().save()
  delete early.keeper.passport
  assert(t.restore(early))
  assert.deepEqual(t.keeper.passport, [])
})
test('map art is deterministic and all ten hats fit their own atlas cells after the field sprites', () => {
  const sheet = new Tile(chartW, chartH),
    state = places.map((_, i) => ['open', 'ready', 'done'][i % 3])
  paintMap(sheet, 4, state, 0.7)
  const a = sheet.color.slice()
  paintMap(sheet, 4, state, 0.7)
  assert.deepEqual(a, sheet.color)
  paintMap(sheet, 4, state, 1.33)
  assert(a.reduce((n, c, i) => n + Number(c !== sheet.color[i]), 0) > 100)
  assert.equal(coordinates.length, places.length)
  assert.equal(souvenirArt.length, places.length)
  const atlas = trinkets(),
    start = firstField + fieldArt.length - 5
  assert(start + souvenirs.length <= atlasRows * 4)
  for (const [i, tile] of souvenirArt.entries()) {
    const n = start + i,
      dx = 32 * (n % 4) + 4,
      dy = 32 * Math.floor(n / 4) + 4
    let visible = 0
    for (let y = 0; y < tile.h; y++)
      for (let x = 0; x < tile.w; x++) {
        assert.equal(tile.get(x, y), atlas.get(dx + x, dy + y))
        visible += Number(!!tile.get(x, y))
      }
    assert(visible > 50)
  }
})
