import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { Ecology } from '../src/ecology.ts'
import { seasonAt, calendars, mill, seasons } from '../src/seasons.ts'
import { seat, life } from '../src/sunroom.ts'
import { seascape } from '../src/seaside.ts'
import { Tile } from '../src/pixels.ts'
import { hire } from '../src/helpers.ts'
import { listing } from '../src/catalog.ts'
import { isSave } from '../src/saves.ts'

test('two days per season, calendar months in both hemispheres, and held seasons', () => {
  for (let day = 1; day < 100; day++) {
    assert.equal(seasonAt('Reef', day), [0, 0, 1, 1, 2, 2, 3, 3][(day - 1) % 8])
    for (let month = 0; month < 12; month++) {
      const north = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][month]
      assert.equal(seasonAt('North', day, month), north)
      assert.equal(seasonAt('South', day, month), (north + 2) % 4)
      for (const [i, held] of seasons.entries()) assert.equal(seasonAt(held, day, month), i)
    }
  }
})
test('a year affects the food supply, temperature and oxygen without overriding selected weather', () => {
  const [spring, summer, fall, winter] = seasons.map((season) => {
    const e = new Ecology()
    e.prefs.season = season
    e.setHour(12)
    e.setWeather('Clear')
    for (let s = 0; s < 1200; s++) e.step(0.5, 0.87, 0.38)
    return e
  })
  assert(summer.temperature > winter.temperature + 1)
  assert(summer.algae > spring.algae)
  assert(winter.oxygen > summer.oxygen)
  assert(spring.plankton > summer.plankton)
  assert(fall.plankton > winter.plankton)
  for (const weather of ['Auto', 'Clear', 'Storm']) {
    const e = new Ecology(),
      seen = []
    e.prefs.minutesPerDay = 2
    e.setWeather(weather)
    for (let i = 0; i < 4 * 8 * 120 * 2; i++) {
      e.step(0.5, 1.11, 0.39, 0.62)
      assert(e.health > 0.78 && e.oxygen > 6 && e.temperature > 22 && e.temperature < 28)
      assert.equal(e.prefs.weather, weather)
      if (i % 240 === 0) seen.push(e.season)
    }
    assert.equal(e.day, 33)
    assert.deepEqual(seen, Array(4).fill([0, 0, 1, 1, 2, 2, 3, 3]).flat())
  }
})
test('mill access counts distinct pond species. Preview, purchase, room layout, school and migration keep a single id', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.shells = 1600
  assert(k.plant())
  k.garden.pearls = 2
  assert(hire(t, 0))
  assert(k.purchase('fish15'))
  assert(k.purchase('fish15'))
  assert.equal(k.counts.pond, 1)
  const item = listing('scene9')
  assert(k.locked(item))
  assert(k.purchase('fish16'))
  assert(!k.locked(item))
  const before = k.shells,
    level = k.level
  for (const season of [1, 3, 0, 2]) {
    k.preview = mill
    k.previewSeason = season
    assert.equal(k.painting, mill + season)
    const file = t.save()
    assert.deepEqual(file.keeper.places, [0])
    assert.equal(file.keeper.place, 0)
    assert.equal(file.keeper.shells, before)
    assert.equal(file.ecology.prefs.season, 'Reef')
  }
  k.preview = null
  assert(k.purchase(item.id))
  assert.equal(k.shells, before - item.price + 25 * (k.level - level))
  assert(k.purchase('decor0'))
  k.position(0, 0.73, 0.72)
  const furniture = structuredClone(k.cabinet)
  for (const mode of calendars) {
    t.eco.prefs.season = mode
    assert.equal(k.painting, mill + seasonAt(mode, t.eco.day))
    assert.deepEqual(k.cabinet, furniture)
    assert.equal(k.purchase(item.id), null)
    assert.equal(k.purchase('scene10'), null)
    const data = t.save(),
      again = Tank.classic()
    assert(isSave(data))
    assert(again.restore(data))
    assert.equal(again.eco.prefs.season, mode)
    assert.equal(again.keeper.place, mill)
    assert.deepEqual(again.keeper.places, [0, mill])
    assert.deepEqual(again.keeper.cabinet, furniture)
  }
  const legacy = t.save()
  delete legacy.ecology.prefs.season
  assert(t.restore(legacy))
  assert.equal(t.eco.prefs.season, 'Reef')
  for (const bad of [-1, 4, 'Fall', null, {}]) {
    legacy.ecology.prefs.season = bad
    assert(!isSave(legacy))
  }
})
test('the shore changes by season in wide, square and portrait rooms', () => {
  for (const a of [0.5, 1, 16 / 9, 32 / 9]) {
    const t = Tank.classic(a),
      s = seat(a, a),
      b = new Tile(s.width, s.height)
    const scenes = seasons.map((mode) => {
      t.eco.prefs.season = mode
      const m = life(t, 0)
      seascape(b, s, m)
      return b.clone().color
    })
    for (let i = 0; i < 4; i++) {
      const next = scenes[(i + 1) % 4]
      let diff = 0
      for (let j = 0; j < next.length; j++) if (scenes[i][j] !== next[j]) diff++
      assert(diff > 400)
    }
  }
})
