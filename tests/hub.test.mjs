import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { Tile } from '../src/pixels.ts'
import { reefIdeas } from '../src/ideas.ts'
import { pierW, pierH, paintPier } from '../src/pier.ts'
import { places } from '../src/scenery.ts'
import { stamp } from '../src/passport.ts'
import { nurserySeconds } from '../src/genetics.ts'

test('ideas reflect the actual nursery, from a possible pairing to a waiting hatchling', () => {
  const t = Tank.classic(),
    k = t.keeper
  const cold = reefIdeas(t)
  assert.equal(cold.ideas[0].act, 'water-toy')
  assert.equal(cold.ideas[0].id, '0')
  assert(cold.ideas.some((a) => a.id === 'nursery'))
  assert(!cold.dots.has('nursery'))
  assert(k.start(t.roster[0], t.roster[1]))
  assert.equal(reefIdeas(t).ideas[0].label, 'Visit egg')
  assert(reefIdeas(t).dots.has('nursery'))
  t.advance(nurserySeconds + 1)
  assert.equal(reefIdeas(t).ideas[0].label, 'Meet baby')
  assert(reefIdeas(t).ideas[0].text.includes(t.roster[k.newborn].profile.name))
})
test('suggestions never claim a stamp, open a gift or spend shells', () => {
  const t = Tank.classic(),
    k = t.keeper
  t.advance(2)
  t.feed()
  k.pat(t.roster[0])
  const snapshot = t.save()
  const a = reefIdeas(t)
  assert(a.dots.has('atlas'))
  assert(a.ideas.some((x) => x.id === 'atlas' && x.text.includes(places[0].name)))
  assert.deepEqual(t.save(), snapshot)
  assert(stamp(t, 0, t.fish[0]))
  assert(!reefIdeas(t).dots.has('atlas'))
})
test('all thirty island and lighting combinations fully cover their pixel canvas and have distinct artwork', () => {
  const out = new Set()
  for (let id = 0; id < places.length; id++) {
    for (let i = 0; i < 3; i++) {
      const t = new Tile(pierW, pierH)
      paintPier(t, id, i, 1.23)
      assert(t.color.every((p) => p > 0 && p <= 0xffffff))
      out.add(t.color.reduce((n, v) => Math.imul(n ^ v, 16777619), 2166136261))
    }
  }
  assert.equal(out.size, places.length * 3)
})
