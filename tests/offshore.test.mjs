import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { species, form, isTiny } from '../src/species.ts'
import { catalog } from '../src/catalog.ts'
import { classicMarks, founder, growingTime, typeColor } from '../src/genetics.ts'
import { personalSprite } from '../src/anatomy.ts'
import { isSave } from '../src/saves.ts'

test('all nineteen species can find an unrelated partner in the shop', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(new Set(species.map((s) => s.latin)).size, 19)
  assert.equal(new Set(species.map((s) => s.name)).size, 19)
  for (const data of [form, classicMarks, typeColor]) assert.equal(data.length, species.length)
  k.reward(9999, 7100)
  for (const [kind, spec] of species.entries()) {
    assert.equal(isTiny(kind), kind === 6 || kind === 7)
    const id = catalog.find((p) => p.fish?.kind === kind)?.id
    assert(id, spec.name)
    const a = k.purchase(id).adopted,
      b = k.purchase(id).adopted
    assert.equal(k.restriction(a, b), '')
    assert(k.start(a, b))
    k.egg.due = k.time
    k.tick()
    const c = t.roster.at(-1)
    assert.equal(c.kind, kind)
    assert.deepEqual(c.profile.parents, [a.id, b.id])
    assert(isSave(t.save()), spec.name)
    c.age = growingTime
  }
  assert.equal(k.counts.offshore, 6)
  assert(k.claim('voyage'))
  assert(k.claim('passport'))
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.equal(copy.keeper.counts.offshore, 6)
  assert(!copy.keeper.claim('voyage'))
  const invalid = copy.save()
  invalid.keeper.counts.offshore = 7
  assert(!isSave(invalid))
  const older = Tank.classic().save()
  delete older.keeper.counts.offshore
  assert(copy.restore(older))
  assert.equal(copy.keeper.counts.offshore, 0)
})

test('six offshore behaviors take turns with food, attention and normal schooling', () => {
  const t = Tank.classic()
  t.keeper.reward(4000, 2100)
  const swimmers = Array.from({ length: 6 }, (_, i) => t.keeper.purchase('fish' + (9 + i)).adopted)
  assert.equal(t.fish.length, 30)
  assert.equal(t.keeper.counts.offshore, 6)
  const outcomes = swimmers.map(() => new Set())
  for (let frame = 0; frame < 60 * 30; frame++) {
    t.advance(1 / 30)
    for (const [i, f] of swimmers.entries()) {
      outcomes[i].add(f.behaviour)
      assert([f.x, f.y, f.z, f.pitch, f.yaw, f.speed].every(Number.isFinite))
    }
  }
  for (const [i, motion] of [
    'Bobbing',
    'Under the ledge',
    'Hovering',
    'Exploring coral',
    'Searching the sand',
    'Gliding'
  ].entries()) {
    assert(outcomes[i].has(motion), motion)
  }
  assert(t.showSchool({ name: 'Offshore', place: 0, members: swimmers.map((f) => f.id) }))
  t.feed()
  t.advance(19)
  assert(t.eaten > 2)
  assert(isSave(t.save()))
})

test('every inherited marking and tail stays attached to the body, even while blinking', () => {
  for (let kind = 0; kind < species.length; kind++) {
    for (let m = 0; m < 5; m++)
      for (let fin = 0; fin < 4; fin++)
        for (let glow = 0; glow < 2; glow++) {
          const g = founder(34, kind)
          g.tail[0] = fin
          g.pattern[0] = m
          g.glow[0] = glow
          const { normal, closed, depth } = personalSprite(kind, g)
          const { w } = normal
          const stack = [normal.color.findIndex(Boolean)],
            seen = new Set()
          while (stack.length) {
            const i = stack.pop()
            if (seen.has(i)) continue
            seen.add(i)
            const x = i % w,
              y = Math.floor(i / w)
            for (const dx of [-1, 0, 1])
              for (const dy of [-1, 0, 1]) {
                if (normal.get(x + dx, y + dy)) stack.push(i + dx + w * dy)
              }
          }
          assert.equal(seen.size, normal.color.filter(Boolean).length, [kind, m, fin, glow].join('/'))
          assert(normal.color.every((c, i) => !!c === !!closed.color[i] && !!c === !!depth[i]))
        }
  }
})
