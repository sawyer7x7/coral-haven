import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { toys, players, available, tried, purchaseToy, favoriteToy } from '../src/toybox.ts'
import { toyTiles, firstToy, paintToy, toyFrame, toysAt } from '../src/toyart.ts'
import { useToy } from '../src/toywater.ts'
import { atlasRows, atlasWidth, cellX, cellY } from '../src/spritegrid.ts'
import { trinkets } from '../src/trinkets.ts'
import { isSave } from '../src/saves.ts'
import { viewHeight } from '../src/math.ts'
import { catalog } from '../src/catalog.ts'

test('every personality has a favorite, each toy remembers first turns and unowned toys cannot be placed', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.deepEqual(
    toys.map((r) => favoriteToy({ nature: [r.nature, 0] })),
    [0, 1, 2, 3, 4, 5]
  )
  assert.equal(k.toys.selected, -1)
  assert(!useToy(t, 1))
  assert(useToy(t, 0))
  assert(!purchaseToy(k, 0))
  assert(!purchaseToy(k, 2))
  const f = t.roster[1]
  assert.equal(favoriteToy(f.profile.genes), 0)
  const before = k.xp,
    bond = f.profile.bond
  k.bop(f, 0)
  assert.equal(k.xp, before + 4)
  assert.equal(f.profile.bond, bond + 3)
  k.bop(f, 0)
  assert.equal(k.xp, before + 4)
  assert(!available(k, 2))
  k.bop(t.roster[0], 0)
  assert.equal(players(k.toys, 0), 2)
  assert(available(k, 2))
  assert.equal(k.level, 1)
  const currency = k.shells
  assert(purchaseToy(k, 2))
  assert(!purchaseToy(k, 2))
  assert.equal(k.shells, currency - 55)
  assert.equal(k.counts.purchases, 1)
  assert(!purchaseToy(k, 1.5))
  assert(useToy(t, 2))
  assert(!tried(k.toys, f, 2))
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.equal(copy.toy.id, 2)
  assert.deepEqual(copy.keeper.toys, k.toys)
  assert(useToy(copy, -1))
  assert(!copy.toy)
  assert.deepEqual(copy.keeper.toys.owned, [0, 2])
  const older = copy.save()
  delete older.keeper.toys
  assert(copy.restore(older))
  assert(!copy.toy)
  assert.deepEqual(copy.keeper.toys, { owned: [0], selected: -1, turns: [] })
})
test('bad inventory, turn masks, locked purchases and unavailable toys cannot be loaded', () => {
  const t = Tank.classic()
  const bad = (patch) => {
    const saved = t.save()
    saved.keeper.toys = { owned: [0], selected: -1, turns: [], ...patch }
    return saved
  }
  for (const o of [
    { owned: [-1] },
    { selected: 1 },
    { turns: [2] },
    { turns: [-2] },
    { turns: [0, 1, 0.5] },
    { owned: [0, 0] },
    { owned: [0, 2] },
    { owned: [1] },
    { owned: [0, 1], selected: 1 },
    { turns: Array(25).fill(1) }
  ]) {
    assert(!isSave(bad(o)), JSON.stringify(o))
  }
  const locked = bad({ owned: [0, 5], selected: 0 })
  locked.keeper.counts.purchases = 1
  assert(!isSave(locked))
  t.keeper.shells = 30
  assert(!purchaseToy(t.keeper, 1))
  assert.equal(t.keeper.shells, 30)
})
test('64 rolling, floating and spinning frames fill the second bank without aliasing earlier badges', () => {
  const grid = trinkets()
  assert.equal(grid.w, atlasWidth)
  assert.equal(grid.h, 32 * atlasRows)
  assert.equal(toyTiles.length, 64)
  assert.equal(firstToy, 261)
  assert.equal(toysAt.length, toys.length)
  const seen = new Set()
  for (const [idx, t] of toyTiles.entries()) {
    const n = idx + firstToy - 5
    const x = cellX(n),
      y = cellY(n)
    assert(x >= 128 && x + 32 <= grid.w && y >= 0 && y + 32 <= grid.h)
    const name = x + ':' + y
    assert(!seen.has(name))
    seen.add(name)
    for (let j = 0; j < t.h; j++)
      for (let i = 0; i < t.w; i++) {
        assert.equal(grid.get(x + i + 1, y + j + 1), t.get(i, j))
      }
  }
  for (const id of toys.keys()) {
    const { start, count } = toysAt[id]
    for (let j = -200; j <= 200; j++) {
      const frame = toyFrame(id, j * 0.007)
      assert(frame >= firstToy + start && frame < firstToy + start + count)
    }
  }
})
test('a tossed toy moves with the water, stays accessible at the edges and yields to pellets and games', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(1000, 6800)
  t.eco.setWeather('Storm')
  for (const id of toys.keys()) {
    if (id) assert(purchaseToy(k, id))
    assert(useToy(t, id))
    const u = t.toy
    const impulses = t.water.height.reduce((n, h) => n + Math.abs(h), 0)
    const where = { x: u.x, y: u.y, z: u.z }
    assert(u.grab(t, where, 10))
    assert(!u.tap(t))
    u.move(t, { x: 20, y: -10, z: u.z }, 40)
    u.release(t, 42, true)
    assert.equal(u.serial, 1)
    assert(u.vx > 0)
    assert(t.water.height.reduce((n, h) => n + Math.abs(h), 0) > impulses)
    for (const a of [0.38, 4, 1.72]) {
      t.resize(a)
      for (let j = 0; j < 24; j++) {
        t.advance(0.062)
        const h = viewHeight(u.z)
        assert(Math.abs(u.x) + u.radius < h * a * 0.5)
        assert(u.y < h * 0.39 && u.y > -0.32 * h)
        const marks = []
        paintToy(t, u, (...v) => marks.push(v))
        assert(
          marks.every(
            ([x, y, z, w, opacity, id]) =>
              [x, y, z].every(Number.isFinite) && w > 0 && opacity >= 0 && opacity <= 1 && id > 0
          )
        )
        assert(marks.some((m) => m[5] >= firstToy))
      }
    }
  }
  t.toy.tap(t)
  assert(t.toy.invite(t, t.fish[0]))
  assert(t.feed())
  t.advance(0.05)
  assert(!t.toy.player)
  assert(!t.toy.invite(t, t.fish[0]))
  assert(t.playWith(t.roster[5]))
  t.advance(0.2)
  assert(t.toy.hidden(t))
  assert(!t.toy.grab(t, t.toy, 130))
  assert(isSave(t.save()))
})
test('all nineteen species can play in portrait and widescreen with a physical nose contact', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(16000, 30000)
  for (let kind = 8; kind < 19; kind++) {
    const offer = catalog.find((it) => it.fish?.kind === kind)
    const f = k.purchase(offer.id).adopted
    if (!f.swimming)
      t.move(
        f,
        t.fish.find((f) => f.kind === 6 || f.kind === 7)
      )
  }
  for (let i = 1; i < toys.length; i++) assert(purchaseToy(k, i))
  t.nextOuting = t.nextPartners = t.nextDuo = t.nextHabit = t.nextReunion = 1e10
  for (const aspect of [0.41, 2.37]) {
    t.resize(aspect)
    if (t.toy) assert(useToy(t, -1))
    for (let i = 0; i < 19; i++) {
      const f = t.fish.find((f) => f.kind === i)
      const id = i % toys.length
      assert(useToy(t, id))
      const p = t.toy
      assert(p.invite(t, f))
      for (let j = 0; j < 50 && p.player; j++) t.advance(0.3)
      assert.equal(p.previous, f.id)
      assert(tried(k.toys, f, id))
      assert(!p.player)
      assert(f.happy > 0)
      assert(Math.hypot(f.x - p.hit.x, f.y - p.hit.y, f.z - p.hit.z) < p.radius + 0.52 * f.length + 1.4)
    }
  }
  assert.equal(players(k.toys), 19)
  assert(isSave(t.save()))
})
