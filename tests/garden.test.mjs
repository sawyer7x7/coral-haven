import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { waitForCare, pearlLimit, projects, shopDecorCount, grown, yieldRate } from '../src/garden.ts'
import { crafts } from '../src/workshop.ts'
import { catalog, decorations } from '../src/catalog.ts'
import { decorSprites } from '../src/keepsakes.ts'
import { trinkets } from '../src/trinkets.ts'

test('coral garden actions are atomic and persist their color, timer and pearl fractions', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(!k.recolor(2, 3))
  assert(!k.tend(0))
  assert.equal(k.gather(), 0)
  assert.equal(k.garden.pearls, 0)
  for (let i = 0; i < 3; i++) {
    assert(k.plant())
    const c = grown(t.eco, i)
    const before = c.growth
    assert(k.tend(i))
    assert(c.growth > before)
    assert(!k.tend(i))
    assert(k.recolor(i, 5 - i))
    assert(!k.recolor(i, 9))
  }
  assert(!k.plant())
  assert.equal(k.harvest, 3)
  assert.equal(k.gather(1), 1)
  assert.equal(k.gather(1), 0)
  assert.equal(k.gather(), 2)
  assert.equal(k.gather(), 0)
  assert.equal(k.garden.pearls, 3)
  const round = t.save(),
    restored = Tank.classic()
  assert(restored.restore(round))
  assert.deepEqual(k.garden, restored.keeper.garden)
  assert(!restored.keeper.tend(1))
  restored.advance(waitForCare + 0.1)
  assert(restored.keeper.tend(1))
  for (const field of ['charge', 'shade', 'tended']) {
    const invalid = structuredClone(round)
    invalid.keeper.garden.plots[1][field] = 999
    assert(!isSave(invalid))
  }
  const old = t.save()
  delete old.keeper.garden
  delete old.keeper.counts.pearls
  delete old.keeper.counts.crafts
  assert(restored.restore(old))
  assert.equal(restored.keeper.harvest, 0)
  assert.equal(restored.keeper.counts.pearls, 0)
  assert.equal(restored.keeper.garden.plots.length, 3)
})
test('all colors of coral grow by day or night, prefer different weather, and hold three pearls', () => {
  const t = Tank.classic(),
    e = t.eco,
    k = t.keeper
  for (let i = 0; i < 3; i++) k.plant()
  e.setHour(12)
  e.updateLight(60)
  const sunny = [0, 1, 2].map((i) => yieldRate(e, i))
  e.setHour(22)
  e.setWeather('Rain')
  e.updateLight(60)
  const rainyNight = [0, 1, 2].map((i) => yieldRate(e, i))
  assert(sunny[0] > rainyNight[0] && sunny[1] < rainyNight[1] && sunny[2] < rainyNight[2])
  assert(Math.min(...sunny, ...rainyNight) > 0)
  t.advance(540)
  assert.equal(k.harvest, 3 * pearlLimit)
  assert(!k.tend(1))
  assert(k.garden.plots.every((p) => p.charge === pearlLimit))
  assert.equal(k.gather(), 3 * pearlLimit)
  assert(k.garden.plots.every((p) => p.charge === 0))
})
test('workshop uses only pearls. All craftable sprites have distinct day and night art', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(projects.length, crafts.length)
  assert.equal(decorations.length, decorSprites.length)
  assert(!k.craft(0))
  k.garden.pearls = projects.reduce((a, b) => a + b.pearls, 0)
  const atlas = trinkets()
  for (let i = 0; i < projects.length; i++) {
    const old = k.garden.pearls,
      price = projects[i].pearls
    const index = i + shopDecorCount
    assert(!catalog.some((p) => p.category === 'Decor' && p.art === index))
    assert(k.craft(i))
    assert(!k.craft(i))
    assert.equal(k.garden.pearls, old - price)
    assert(k.position(index, 0.22, 0.58))
    const [a, b] = decorSprites[index]
    assert.notDeepEqual(a.color, b.color)
    for (let j = 0; j < 2; j++) {
      const slot = 111 + i * 2 + j - 5
      let colored = 0
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++)
          if (atlas.get(x + (slot % 4) * 32, y + Math.floor(slot / 4) * 32)) colored++
      assert(colored > 95)
    }
  }
  assert.equal(k.garden.pearls, 0)
  assert.equal(k.counts.crafts, projects.length)
  assert.equal(k.counts.decor, projects.length)
  assert.equal(k.shells, 225) // six craft XP rewards cross a single level
  assert.equal(k.ready.filter((q) => q.key === 'crafts').length, 2)
  assert(isSave(t.save()))
})
