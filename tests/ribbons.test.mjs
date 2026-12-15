import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { random } from '../src/math.ts'
import { founder, profile, hatchGenes, recordParents, freshGlows } from '../src/genetics.ts'
import { themes, entrants, qualifies, ribbonChance, ribbonCount, showPairs } from '../src/ribbons.ts'
import { rosettes, firstPin } from '../src/rosettes.ts'
import { trinkets } from '../src/trinkets.ts'
import { isSave } from '../src/saves.ts'

test('the same cards predict the show and the egg, including hidden glows', () => {
  const [a, b] = [profile(0, 0, 1), profile(1, 0, 1)]
  assert.equal(ribbonChance(themes[0], a, b), 1)
  assert.equal(ribbonChance(themes[1], a, b), 0.25)
  assert.equal(ribbonChance(themes[2], a, b), 0.25)
  assert.equal(ribbonChance(themes[3], a, b), 0.125)
  assert.equal(ribbonChance(themes[3], a, b, true), 1)
  assert.equal(ribbonChance(themes[5], a, b), 0)
  assert.equal(ribbonChance(themes[8], a, b), 0)
  a.genes.pattern[0] = 2
  assert.equal(ribbonChance(themes[1], a, b), 0)
  a.genes.color[0] = 6
  assert.equal(ribbonChance(themes[5], a, b), 0.25)
  a.genes.glow[0] = 4
  a.generation = 3
  assert.equal(ribbonChance(themes[7], a, b), 0.25 * 0.875)
  assert.equal(ribbonChance(themes[8], a, b), 0.25 * 0.875)
  assert.equal(ribbonChance(themes[7], a, b, true), 0)
  assert.equal(ribbonChance(themes[8], a, b, true), 0)
  assert.equal(ribbonChance(themes[3], a, b, true, 4), 0)
})

test('forecast and actual hatches agree across 12 shows, three breeding modes and four generations', () => {
  const rng = random(87216)
  const expected = themes.map(() => 0),
    won = themes.map(() => 0)
  for (let i = 0; i < 24000; i++) {
    const a = { id: 0, kind: 0, profile: profile(0, 0, 1) },
      b = { id: 1, kind: 0, profile: profile(1, 0, 1) }
    a.profile.genes = founder(i, 0)
    b.profile.genes = founder(i + 3, 0)
    a.profile.generation = (i % 4) + 1
    const x = a.profile.genes,
      y = b.profile.genes
    if (i % 2 === 0) x.glow[1] = 3
    if (i % 5 === 0) y.glow[0] = 2
    const charm = i % 3 !== 0,
      wish = i % 3 === 2 ? 5 : 0
    assert(freshGlows(x, y).includes(5))
    const child = hatchGenes(x, y, rng, charm, wish)
    const kid = profile(2, 0, 1, 'Hatched', child.genes)
    recordParents(kid, a, b, child.mutation)
    for (const [j, theme] of themes.entries()) {
      const p = ribbonChance(theme, a.profile, b.profile, charm, wish)
      assert(p >= 0 && p <= 1)
      const win = qualifies(theme, [a, b], kid)
      expected[j] += p
      if (win) won[j]++
      if (p === 0) assert(!win)
      if (p === 1) assert(win)
    }
  }
  for (let j = 0; j < themes.length; j++) {
    assert(expected[j] > 10, themes[j].name)
    assert(Math.abs(won[j] - expected[j]) <= 5 * Math.sqrt(expected[j]), themes[j].name)
  }
})

test('all ribbons can be earned with real shop fish, the starter reef and the suggested pairs', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(20000, 2600)
  assert.equal(ribbonCount(t), 0)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) assert(k.purchase('fish' + i))
  for (let i = 0; i < 8; i++) assert(k.purchase('charm'))
  k.garden.pearls = 100
  let tries = 0
  for (const [i, theme] of themes.entries()) {
    const charm = [3, 10, 11].includes(i),
      wish = i === 10 ? 5 : 0
    let n = 0
    while (!entrants(t, i).length) {
      assert(n++ < 110, theme.name)
      const pair = showPairs(t, i, charm, wish)[0]
      assert(pair, theme.name)
      const { a, b, chance } = pair
      assert.equal(k.restriction(a, b), '')
      assert.equal(chance, ribbonChance(theme, a.profile, b.profile, charm, wish))
      if (charm && !k.stock.charm) assert(k.purchase('charm'))
      if (wish && k.garden.pearls < 8) k.garden.pearls += 16
      assert(k.start(a, b, charm, wish))
      t.eco.elapsed += 80
      k.tick()
      k.newborn = null
      t.roster.at(-1).age = 180
      tries++
    }
    const winner = entrants(t, i)[0],
      prev = k.shells
    assert(k.enterShow(i, winner))
    assert.equal(k.shells, prev + theme.pay)
    assert(!k.enterShow(i, winner))
    assert.equal(k.shells, prev + theme.pay)
    assert(k.wearRibbon(i))
    if (winner.profile.ribbon === undefined) assert(k.wearRibbon(i))
    assert.equal(winner.profile.ribbon, i)
    assert(isSave(t.save()), theme.name)
  }
  assert(tries < 200)
  assert.equal(k.awards.length, themes.length)
  assert.equal(ribbonCount(t), 0)
  const saved = t.save(),
    other = Tank.classic()
  assert(other.restore(saved))
  assert.deepEqual(other.keeper.awards, k.awards)
})

test('pins fill distinct atlas cells with room for both the ribbon tails', () => {
  const atlas = trinkets(),
    unique = new Set()
  assert.equal(rosettes.length, themes.length)
  for (const [i, pic] of rosettes.entries()) {
    const n = firstPin + i - 5,
      x0 = 32 * (n % 4) + Math.floor((32 - pic.w) / 2),
      y0 = 32 * (n >> 2) + 1
    assert(y0 + pic.h <= atlas.h)
    assert(new Set(pic.color).size >= 8)
    unique.add(pic.color.join())
    for (let x = 0; x < pic.w; x++)
      for (let y = 0; y < pic.h; y++) assert.equal(pic.get(x, y), atlas.get(x + x0, y + y0))
  }
  assert.equal(unique.size, themes.length)
})

test('winner IDs, earned pins and day records are validated and old albums still load', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(!k.enterShow(0, t.roster[0]))
  assert(!k.wearRibbon(3))
  const older = t.save()
  delete older.keeper.awards
  assert(isSave(older))
  k.start(t.roster[0], t.roster[1], true)
  k.egg.due = k.time
  k.tick()
  assert(k.enterShow(0, t.roster.at(-1)))
  assert(k.enterShow(3, t.roster.at(-1)))
  assert(k.wearRibbon(3))
  for (const change of [
    (s) => (s.keeper.awards[0].fish = 0),
    (s) => (s.keeper.awards[0].show = 100),
    (s) => (s.keeper.awards[0].day = 99),
    (s) => (s.keeper.awards[0].day = 0),
    (s) => s.keeper.awards.push(s.keeper.awards[0]),
    (s) => (s.residents.at(-1).profile.ribbon = 2),
    (s) => (s.residents[0].profile.ribbon = 3),
    (s) => (s.keeper.awards = null),
    (s) => (s.keeper.awards = [])
  ]) {
    const data = structuredClone(t.save())
    change(data)
    assert(!isSave(data))
  }
  const other = Tank.classic()
  assert(other.restore(t.save()))
  assert.equal(other.keeper.awards.length, 2)
  assert(other.restore(older))
  assert.equal(other.keeper.awards.length, 0)
})
