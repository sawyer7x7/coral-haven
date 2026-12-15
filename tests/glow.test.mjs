import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { genes, hatchGenes, options, outcomes, freshGlows, wishPrice, nurserySeconds } from '../src/genetics.ts'
import { previews, suggest, firstWish } from '../src/planner.ts'
import { glowArt, descriptions, trail } from '../src/auras.ts'
import { trinkets } from '../src/trinkets.ts'
import { random } from '../src/math.ts'
import { isSave } from '../src/saves.ts'

test('a wish changes only the expressed glow and matches the planner and samples', () => {
  const t = new Tank(),
    [a, b] = t.roster
  const left = a.profile.genes,
    right = b.profile.genes
  for (const glow of freshGlows(left, right)) {
    const wish = { ...firstWish, pinned: true, extra: { key: 'glow', choice: glow } }
    const best = suggest(t, wish, a, true, glow)
    assert.equal(best[0].chance, 0.25)
    assert.deepEqual(outcomes('glow', left, right, true, glow), [[glow, 1]])
    for (const k of genes.slice(0, -1))
      assert.deepEqual(outcomes(k, left, right, true, glow), outcomes(k, left, right, false))
    for (let i = 0; i < 100; i++) {
      const child = hatchGenes(left, right, random(i), true, glow)
      const control = hatchGenes(left, right, random(i), true)
      assert(child.mutation)
      control.genes.glow[0] = glow
      assert.deepEqual(child, control)
      assert(previews(a, b, true, i, glow).every((g) => g.glow[0] === glow))
    }
    b.profile.genes.glow[1] = glow
    assert.deepEqual(suggest(t, wish, a, true, glow), [])
    assert(!freshGlows(left, right).includes(glow))
    assert(!outcomes('glow', left, right, true, glow).some(([id]) => id === glow))
    b.profile.genes.glow[1] = 0
  }
})
test('no payment, rest or egg seed for impossible wishes', () => {
  const t = new Tank(),
    k = t.keeper,
    [a, b] = t.roster
  a.profile.genes.glow = [2, 4]
  b.profile.genes.glow = [3, 1]
  assert.deepEqual(freshGlows(a.profile.genes, b.profile.genes), [5, 6])
  for (const amount of [0, wishPrice - 1, wishPrice]) {
    k.garden.pearls = amount
    const before = structuredClone(t.save())
    for (const bad of [1, 2, 3, 4, 7, -1, NaN, null, '5', 5.2, Infinity]) {
      assert(!k.start(a, b, true, bad))
    }
    assert(!k.start(a, b, false, 5))
    if (amount < wishPrice) assert(!k.start(a, b, true, 5))
    assert.deepEqual(t.save(), before)
  }
  assert(k.start(a, b, true, 6))
  assert.equal(k.garden.pearls, 0)
  assert.equal(k.stock.charm, 0)
  assert.equal(k.egg.genes.glow[0], 6)
  assert([1, 2, 3, 4].includes(k.egg.genes.glow[1]))
})
test('wishes survive reload and remain optional in previous saves', () => {
  const t = new Tank(),
    k = t.keeper,
    [a, b] = t.roster
  k.garden.pearls = 11
  assert(k.start(a, b, true, 3))
  const save = structuredClone(t.save())
  assert(isSave(save))
  const copy = new Tank()
  assert(copy.restore(save))
  assert.equal(copy.keeper.garden.pearls, 11 - wishPrice)
  assert.equal(copy.keeper.egg.wish, 3)
  for (const patch of [{ wish: 0 }, { wish: 4 }, { charm: false }, { mutation: false }]) {
    const bad = structuredClone(save)
    Object.assign(bad.keeper.egg, patch)
    assert(!isSave(bad))
  }
  delete save.keeper.egg.wish
  assert(isSave(save))
  copy.advance(nurserySeconds + 0.1)
  const baby = copy.roster.at(-1)
  assert(baby.profile.mutation)
  assert.equal(baby.profile.genes.glow[0], 3)
  assert.deepEqual(copy.keeper.glowList, [3])
  assert(isSave(copy.save()))
})
test('every glow has a distinct badge, atlas slot, and animated trail in bounds', () => {
  const atlas = trinkets()
  assert.equal(glowArt.length, options.glow.length - 1)
  assert.equal(new Set(glowArt.map((tile) => tile.color.join())).size, glowArt.length)
  for (let i = 0; i < glowArt.length; i++) {
    const g = glowArt[i]
    assert(descriptions[i].length)
    const n = 125 + i - 5
    for (let x = 0; x < g.w; x++)
      for (let y = 0; y < g.h; y++)
        assert.equal(atlas.get((n % 4) * 32 + 1 + x * 2, (n >> 2) * 32 + 1 + y * 2), g.get(x, y))
    const poses = new Set()
    for (let s = 0; s < 100; s++) {
      trail(
        (x, y, width, alpha, stamp) => {
          assert(Math.abs(x) < 1.1 && Math.abs(y) < 0.6)
          assert(width > 0 && width < 0.4 && alpha >= 0 && alpha <= 1)
          assert((stamp >= 37 && stamp <= 42) || stamp === 125 + i)
          poses.add([x, y].join())
        },
        1 + i,
        s % 2 ? 1 : -1,
        s * 0.2,
        0.7,
        s % 2
      )
    }
    assert(poses.size > 60)
  }
})
