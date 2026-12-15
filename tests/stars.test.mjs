import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Scene, Texture } from 'three'
import { Tank } from '../src/tank.ts'
import { Particles } from '../src/particles.ts'
import { trinkets } from '../src/trinkets.ts'
import { stardust, firstStar } from '../src/starart.ts'
import { figures, harbor, tide, connect } from '../src/skyart.ts'
import { atlasRows } from '../src/rosettes.ts'
import {
  constellation,
  constellations,
  firstLights,
  firstLine,
  nightOdds,
  starOdds,
  starPlan,
  readyIn,
  starReward
} from '../src/constellations.ts'
import {
  maxResidents,
  growingTime,
  genes,
  hatchGenes,
  freshGlows,
  naturalChance,
  wishPrice
} from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'
import { searchFish } from '../src/album.ts'
import willow from '../assets/pond.json' with { type: 'json' }

test('all 15 unequal glow hands have unique star charts, atlas cells and names', () => {
  const ids = new Set(),
    map = trinkets()
  const background = harbor(360, 128, 104)
  assert.equal(firstStar - 5 + stardust.length, atlasRows * 4)
  tide(background, 104, 0.3)
  assert.equal(constellations.length, 15)
  assert.equal(figures.length, 15)
  for (let a = 0; a <= 6; a++)
    for (let b = 0; b <= a; b++) {
      const i = constellation([a, b])
      assert.equal(i, constellation([b, a]))
      if (!b || a === b) {
        assert.equal(i, -1)
        continue
      }
      assert(i >= 0 && i < constellations.length)
      const [, x, y] = constellations[i]
      assert.deepEqual([x, y], [b, a])
      const pic = background.clone()
      connect(pic, i, 122, 50, 1.2, 0.3)
      assert(pic.color.some((c, i) => c !== background.color[i]))
      ids.add(i)
      const u = ((firstStar + i - 5) % 4) * 32 + 1,
        v = Math.floor((firstStar + i - 5) / 4) * 32 + 1
      for (let r = 0; r < 15; r++)
        for (let c = 0; c < 15; c++) {
          assert.equal(stardust[i].get(c, r), map.get(u + c * 2, v + r * 2))
        }
    }
  assert.equal(ids.size, 15)
  assert.equal(new Set(stardust.map((t) => Array.from(t.color).join(','))).size, 15)
  assert.equal(new Set(constellations.map((r) => r[0])).size, 15)
})

test('predictions match the actual egg roll across all 2,401 hands, random mutations and chosen wishes', () => {
  const cards = Array.from({ length: 49 }, (_, i) => [Math.floor(i / 7), i % 7])
  const sample = Tank.classic().roster[0].profile.genes
  let cases = 0
  for (const a of cards)
    for (const b of cards) {
      const A = { ...sample, glow: a },
        B = { ...sample, glow: b }
      const pool = freshGlows(A, B)
      for (let choice = -1; choice < 7; choice++) {
        const charm = choice !== -1,
          wish = Math.max(0, choice)
        const chances = new Float64Array(15)
        for (let roll = 0; roll < 8; roll++) {
          const run = (mutation, slot, weight) => {
            let part = 0
            const rng = () => {
              const now = part++ - 3 * genes.indexOf('glow')
              if (now < 0) return 0.25
              if (now < 3) return (roll >> now) & 1 ? 0.75 : 0.25
              if (!charm && now === 3) return mutation ? 0.001 : 0.999
              return (slot + 0.5) / pool.length
            }
            const result = hatchGenes(A, B, rng, charm, wish)
            const id = constellation(result.genes.glow)
            if (id >= 0) chances[id] += weight / 8
          }
          if (!charm) run(false, 0, 1 - naturalChance)
          for (let s = 0; s < pool.length; s++) run(true, s, (charm ? 1 : naturalChance) / pool.length)
        }
        for (let id = 0; id < 15; id++) {
          const p = starOdds(id, a, b, charm, wish)
          if (Math.abs(chances[id] - p) > 1e-10)
            assert.fail(JSON.stringify({ id, a, b, charm, wish, p, actual: chances[id] }))
        }
        cases++
      }
    }
  assert.equal(cases, 19208)
  assert.equal(starOdds(7, [2, 2], [5, 5]), 0.875)
  assert.equal(starOdds(7, [2, 2], [5, 5], true), 0)
  assert.equal(starOdds(7, [2, 2], [0, 0], true, 5), 0.5)
  assert.equal(nightOdds([0, 0], [0, 0], false, 0).length, 0)
})

test('Willow Pond unlocks one gift, with an independent save and a real night sprite', () => {
  const t = Tank.classic()
  const old = structuredClone(willow)
  delete old.keeper.starGifts
  assert(isSave(old))
  assert(t.restore(old))
  const k = t.keeper
  const actor = firstLights(t)[7]
  assert.equal(actor.profile.name, 'Blossom')
  assert(searchFish('bunny')(actor))
  assert.equal(firstLights(t).filter(Boolean).length, 1)
  const sky = new Particles(new Scene(), {}, new Texture())
  function sprites() {
    sky.update(t)
    return Array.from({ length: sky.geometry.drawRange.count }, (_, i) => sky.detail.getZ(i))
  }
  t.eco.night = 0
  assert(!sprites().includes(firstStar + 7))
  t.eco.night = 1
  assert(sprites().includes(firstStar + 7))
  assert(!starReward(t, 3))
  const before = [k.stock.charm, k.garden.pearls, k.xp]
  assert(starReward(t, 7))
  assert(!starReward(t, 7))
  assert.deepEqual(
    [k.stock.charm, k.garden.pearls, k.xp],
    [before[0] + 1, before[1] + wishPrice, before[2] + 15]
  )
  const copy = Tank.classic(),
    saved = t.save()
  assert(isSave(saved))
  assert(copy.restore(saved))
  assert(!starReward(copy, 7))
  for (const list of [[7, 7], [8], ['7'], [7, 15], null, [], [-1], [7.4]]) {
    const bad = structuredClone(saved)
    bad.keeper.starGifts = list
    assert.equal(isSave(bad), Array.isArray(list) && list.length === 0)
  }
  assert(t.restore(old))
  assert.deepEqual(t.keeper.starGifts, [])
})

test('the first glowing baby can grow up and pair with the suggested unrelated founder', () => {
  for (let i = 0; i < 15; i++) {
    const t = Tank.classic(),
      k = t.keeper
    for (const mode of ['Natural', 'Charm', 'Wish']) assert.deepEqual(starPlan(t, i, mode), [])
    const { a, b, wish, partner } = firstLine(t, i)
    assert(!k.restriction(a, b))
    assert(partner && partner.kind === a.kind)
    k.garden.pearls += wishPrice
    assert(k.start(a, b, true, wish))
    k.egg.due = k.time
    k.tick()
    const f = t.roster[k.newborn]
    assert.equal(f.profile.genes.glow[0], wish)
    assert(readyIn(t, f) > 0)
    const preview = starPlan(t, i, 'Wish', true)
    assert(preview.length)
    assert(!starPlan(t, i, 'Wish').length)
    f.age = growingTime
    assert(!k.restriction(f, partner))
    assert(k.restriction(f, a))
    const m = starPlan(t, i, 'Wish')
    assert(m.length > 0)
    assert.equal(m[0].chance, 0.25)
    for (const q of m) {
      assert((q.a === f || q.b === f) && !k.restriction(q.a, q.b))
      assert(q.wish === constellations[i][2])
    }
  }
})
test('family-safe planning can scan a thousand residents without breeding or altering the stream', () => {
  const t = Tank.classic(),
    k = t.keeper
  const sample = t.fish[0]
  t.roster = Array.from({ length: maxResidents }, (_, id) => ({
    id,
    kind: 0,
    age: 1000,
    profile: {
      ...sample.profile,
      parents: null,
      bond: 1,
      genes: { ...sample.profile.genes, glow: id < 998 ? [0, 0] : id === 998 ? [4, 4] : [5, 5] }
    }
  }))
  const rolls = k.rolls
  const match = starPlan(t, 12, 'Natural')[0]
  assert.equal(match.chance, 0.875)
  assert.equal(match.a.id, 998)
  assert.equal(match.b.id, 999)
  t.roster[999].profile.parents = [0, 998]
  assert(starPlan(t, 12, 'Natural').every((m) => m.a.id !== 998 || m.b.id !== 999))
  assert.equal(k.rolls, rolls)
  assert.equal(k.egg, null)
})
